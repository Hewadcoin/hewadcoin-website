import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.1";
import { HDKey } from "npm:@scure/bip32@1.6.2";
import { keccak_256 } from "npm:@noble/hashes@1.8.0/sha3";
import { secp256k1 } from "npm:@noble/curves@1.9.7/secp256k1";
import { Contract, JsonRpcProvider, Wallet, formatUnits, parseUnits } from "npm:ethers@6.13.5";

const TOKEN = "0x55d398326f99059ff775485246999027b3197955";
const TREASURY = "0x8e635320b39f939e26d9e559ebf024e5d40d4888";
const ABI = [
  "function balanceOf(address) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function transfer(address to,uint256 amount) returns (bool)",
];
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function addressFromPublicKey(publicKey: Uint8Array): string {
  const uncompressed = secp256k1.ProjectivePoint.fromHex(publicKey).toRawBytes(false);
  const hash = keccak_256(uncompressed.slice(1));
  return "0x" + Array.from(hash.slice(-20)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const gate = Deno.env.get("BSC_SWEEP_WORKER_SECRET");
  if (!gate || req.headers.get("x-sweep-worker-secret") !== gate) {
    return json({ error: "Unauthorized." }, 401);
  }

  let admin: any = null;
  let job: any = null;
  let root: HDKey | null = null;
  let child: HDKey | null = null;
  try {
    const enabled = Deno.env.get("BSC_SWEEP_ENABLED") === "true";
    if (!enabled) return json({ ok: true, mode: "DISABLED", message: "Sweep worker is safely disabled; no job claimed and no transaction sent." });

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const rpcUrl = Deno.env.get("BSC_RPC_URL");
    const xpubText = Deno.env.get("BSC_DEPOSIT_XPUB");
    const xprvText = Deno.env.get("BSC_DEPOSIT_XPRV");
    const maxGasPriceGwei = Deno.env.get("BSC_SWEEP_MAX_GAS_PRICE_GWEI");
    const maxGasLimitText = Deno.env.get("BSC_SWEEP_MAX_GAS_LIMIT");
    const minReserveBnb = Deno.env.get("BSC_SWEEP_MIN_BNB_RESERVE");
    if (!supabaseUrl || !serviceKey || !rpcUrl || !xpubText || !xprvText ||
        !maxGasPriceGwei || !maxGasLimitText || !minReserveBnb) {
      return json({ ok: false, stage: "configuration", message: "Missing signer, RPC, or gas guard configuration. No transaction sent." }, 503);
    }

    const maxGasPrice = parseUnits(maxGasPriceGwei, "gwei");
    const maxGasLimit = BigInt(maxGasLimitText);
    const reserveWei = parseUnits(minReserveBnb, 18);
    if (maxGasPrice <= 0n || maxGasLimit <= 0n || reserveWei < 0n) {
      return json({ ok: false, stage: "configuration", message: "Gas guard values are invalid. No transaction sent." }, 503);
    }

    const xpub = HDKey.fromExtendedKey(xpubText);
    root = HDKey.fromExtendedKey(xprvText);
    const signerMatches = root.privateKey !== undefined && root.privateKey !== null &&
      root.publicExtendedKey === xpub.publicExtendedKey;
    xpub.wipePrivateData();
    if (!signerMatches) {
      root.wipePrivateData();
      return json({ ok: false, stage: "key_mismatch", message: "Signer does not match the deposit XPUB. No job claimed." }, 409);
    }

    admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: claimed, error: claimError } = await admin.rpc("hwc_claim_bsc_usdt_sweep_job", { p_lease_seconds: 180 });
    if (claimError) throw claimError;
    job = Array.isArray(claimed) ? claimed[0] : claimed;
    if (!job) {
      root.wipePrivateData();
      return json({ ok: true, message: "No ready sweep jobs.", transactions_sent: 0 });
    }

    const provider = new JsonRpcProvider(rpcUrl, 56, { staticNetwork: true });
    const network = await provider.getNetwork();
    if (network.chainId !== 56n) throw new Error("RPC is not BSC mainnet.");

    const { data: event, error: eventError } = await admin
      .from("bsc_deposit_events")
      .select("chain_id,tx_hash,log_index,token_contract,amount,confirmations,status,user_id,to_address")
      .eq("id", job.deposit_event_id)
      .maybeSingle();
    if (eventError || !event || event.status !== "credited" || Number(event.chain_id) !== 56 ||
        Number(event.confirmations) < 15 ||
        String(event.token_contract).toLowerCase() !== TOKEN.toLowerCase() ||
        String(event.to_address).toLowerCase() !== String(job.deposit_address).toLowerCase() ||
        String(event.user_id) !== String(job.user_id) ||
        String(event.amount) !== String(job.amount)) {
      throw new Error("Queued job does not match a confirmed, credited BSC USDT deposit event.");
    }

    const { data: deposit, error: depositError } = await admin
      .from("bsc_deposit_addresses")
      .select("derivation_index,address")
      .eq("address", job.deposit_address)
      .maybeSingle();
    if (depositError || !deposit) throw new Error("Could not verify the assigned deposit address.");
    child = root.deriveChild(Number(deposit.derivation_index));
    root.wipePrivateData();
    root = null;
    if (!child.privateKey) throw new Error("Derived child has no private key.");
    const derivedAddress = addressFromPublicKey(child.publicKey!).toLowerCase();
    const signer = new Wallet("0x" + Array.from(child.privateKey).map((b) => b.toString(16).padStart(2, "0")).join(""), provider);
    child.wipePrivateData();
    child = null;
    if (derivedAddress !== String(deposit.address).toLowerCase() ||
        signer.address.toLowerCase() !== String(deposit.address).toLowerCase()) {
      throw new Error("Derived signer does not match the saved deposit address.");
    }

    const token = new Contract(TOKEN, ABI, signer);
    const decimals = Number(await token.decimals());
    if (decimals !== 18) throw new Error("Unexpected USDT decimals.");
    const amount = parseUnits(String(job.amount), decimals);
    const tokenBalance: bigint = await token.balanceOf(signer.address);
    if (tokenBalance < amount) throw new Error("Deposit token balance is below the queued amount.");
    const gasPrice = await provider.getFeeData().then((fee) => fee.gasPrice);
    if (!gasPrice || gasPrice > maxGasPrice) throw new Error("Current BSC gas price exceeds the configured safety cap.");

    const estimatedGas: bigint = await token.transfer.estimateGas(TREASURY, amount);
    const gasLimit = estimatedGas + estimatedGas / 5n;
    if (gasLimit > maxGasLimit) throw new Error("Estimated gas exceeds the configured safety cap.");
    const nativeBalance = await provider.getBalance(signer.address);
    const requiredWei = gasLimit * gasPrice + reserveWei;
    if (nativeBalance < requiredWei) {
      throw new Error("Insufficient BNB for sweep gas and reserve. Fund this deposit address through the approved manual gas process; no USDT was moved.");
    }

    const tx = await token.transfer(TREASURY, amount, { gasLimit, gasPrice });
    const { data: recorded, error: recordError } = await admin.rpc("hwc_record_bsc_usdt_sweep_submission", {
      p_job_id: job.id,
      p_lease_token: job.lease_token,
      p_tx_hash: tx.hash,
      p_nonce: tx.nonce,
      p_gas_limit: gasLimit.toString(),
      p_gas_price_wei: gasPrice.toString(),
    });
    if (recordError || recorded !== true) {
      // A transaction may already be in the mempool. Leave the lease ambiguous;
      // never release it for automatic retry after a possible broadcast.
      return json({ ok: false, stage: "submission_recording", tx_hash: tx.hash,
        message: "Transaction broadcast may have occurred but its ledger record failed. Job is held for manual reconciliation; no retry will be attempted." }, 500);
    }

    // Wait for the full confirmation threshold. If this invocation times out,
    // the job remains submitted and must be reconciled rather than re-sent.
    const receipt = await tx.wait(15);
    if (!receipt || receipt.status !== 1) {
      return json({ ok: false, stage: "receipt", tx_hash: tx.hash,
        message: "Transaction has not reached a successful 15-confirmation receipt. It remains submitted for reconciliation." }, 202);
    }

    // Do not mark a sweep complete merely because a transaction succeeded.
    // Verify the actual BEP20 Transfer log, exact sender, treasury, and amount.
    const transferTopic = "0x" + Array.from(keccak_256(new TextEncoder().encode("Transfer(address,address,uint256)")))
      .map((b) => b.toString(16).padStart(2, "0")).join("");
    const topicAddress = (address: string) => "0x" + "0".repeat(24) + address.slice(2).toLowerCase();
    const matchingTransfers = receipt.logs.filter((log) =>
      log.address.toLowerCase() === TOKEN.toLowerCase() &&
      log.topics[0]?.toLowerCase() === transferTopic.toLowerCase() &&
      log.topics[1]?.toLowerCase() === topicAddress(signer.address).toLowerCase() &&
      log.topics[2]?.toLowerCase() === topicAddress(TREASURY).toLowerCase() &&
      BigInt(log.data) === amount
    );
    const latestBlock = await provider.getBlockNumber();
    const confirmations = latestBlock - receipt.blockNumber + 1;
    if (matchingTransfers.length !== 1 || confirmations < 15) {
      return json({ ok: false, stage: "receipt_verification", tx_hash: tx.hash,
        receipt_block: receipt.blockNumber, confirmations,
        matching_transfer_logs: matchingTransfers.length,
        message: "Receipt did not prove exactly one matching USDT transfer to treasury with 15 confirmations. Job remains submitted for manual reconciliation." }, 202);
    }

    const { data: finished, error: finishError } = await admin.rpc("hwc_finish_bsc_usdt_sweep_job", {
      p_job_id: job.id, p_tx_hash: tx.hash, p_status: "confirmed",
      p_receipt_block: receipt.blockNumber, p_retry_seconds: 300,
    });
    if (finishError || finished !== true) {
      return json({ ok: false, stage: "finalization", tx_hash: tx.hash,
        message: "On-chain transfer succeeded but ledger finalization needs reconciliation." }, 500);
    }

    return json({ ok: true, status: "confirmed", tx_hash: tx.hash,
      amount_usdt: formatUnits(amount, 18), from: signer.address, to: TREASURY,
      confirmations_required: 15, gas_used: receipt.gasUsed.toString(),
      gas_price_wei: gasPrice.toString(), bnb_balance_before_wei: nativeBalance.toString() });
  } catch (error) {
    root?.wipePrivateData();
    child?.wipePrivateData();
    if (admin && job?.id && job?.lease_token) {
      // Only pre-broadcast failures should be retried. If a tx was submitted,
      // record_submission clears lease_token and the catch path cannot retry it.
      await admin.rpc("hwc_finish_bsc_usdt_sweep_job", {
        p_job_id: job.id, p_tx_hash: null, p_status: "manual_review",
        p_error_code: "SWEEP_PREFLIGHT_FAILED",
        p_error_message: error instanceof Error ? error.message : "Sweep preflight failed.",
        p_retry_seconds: 3600,
      });
    }
    console.error("BSC sweep worker error:", error);
    return json({ ok: false, error: error instanceof Error ? error.message : "Sweep failed.", transactions_sent: 0 }, 500);
  }
});
