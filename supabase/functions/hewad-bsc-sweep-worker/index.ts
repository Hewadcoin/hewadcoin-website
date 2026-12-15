import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.1";
import { HDKey } from "npm:@scure/bip32@1.6.2";
import { Wallet, JsonRpcProvider, Contract, Interface, formatUnits, parseUnits } from "npm:ethers@6.13.5";

const TOKEN = "0x55d398326f99059ff775485246999027b3197955";
const GAS_ADDRESS = "0x6c5e5b96e6f76f5b62cf70cf1c170bf2e4b71e5d";
const TREASURY = "0x8e635320b39f939e26d9e559ebf024e5d40d4888";
const TOKEN_ABI = ["function balanceOf(address) view returns (uint256)", "function transfer(address,uint256) returns (bool)"];
const TRANSFER_IFACE = new Interface(["event Transfer(address indexed from,address indexed to,uint256 value)"]);
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const now = () => new Date().toISOString();

function deriveWallet(xprv: string, index: number, provider: JsonRpcProvider) {
  const branch = HDKey.fromExtendedKey(xprv);
  if (!branch.privateKey) throw new Error("BSC_DEPOSIT_XPRV must be a private extended key for the deposit-address branch.");
  const child = branch.deriveChild(index);
  if (!child.privateKey) throw new Error("Could not derive the deposit signing key.");
  const key = "0x" + Array.from(child.privateKey).map(b => b.toString(16).padStart(2, "0")).join("");
  const wallet = new Wallet(key, provider);
  child.wipePrivateData();
  branch.wipePrivateData();
  return wallet;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "POST required" }, 405);
  let admin: ReturnType<typeof createClient> | null = null;
  let lockHeld = false;
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const rpcUrl = Deno.env.get("BSC_RPC_URL")!;
    const xprv = Deno.env.get("BSC_DEPOSIT_XPRV")!;
    const gasKey = Deno.env.get("BSC_GAS_FUNDER_PRIVATE_KEY")!;
    const candidate = req.headers.get("x-cron-secret") || "";
    if (!supabaseUrl || !serviceKey || !rpcUrl || !xprv || !gasKey || !candidate) {
      return json({ error: "Required server configuration is missing.", transactions_sent: 0 }, 503);
    }
    admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: valid, error: authError } = await admin.rpc("hwc_validate_bsc_watcher_secret", { p_candidate: candidate });
    if (authError || valid !== true) return json({ error: "Unauthorized." }, 401);

    const provider = new JsonRpcProvider(rpcUrl, 56, { staticNetwork: true });
    if ((await provider.getNetwork()).chainId !== 56n) throw new Error("RPC is not BNB Smart Chain mainnet.");
    const gasWallet = new Wallet(gasKey, provider);
    if (gasWallet.address.toLowerCase() !== GAS_ADDRESS.toLowerCase()) {
      throw new Error("Gas-funder private key does not match the registered gas-funder address.");
    }
    const gasBalance = await provider.getBalance(GAS_ADDRESS);
    const mode = (await req.json().catch(() => ({ mode: "audit" }))).mode || "audit";

    if (mode === "audit") {
      const { data: addresses, error } = await admin.from("bsc_deposit_addresses").select("derivation_index,address").order("derivation_index").limit(5000);
      if (error) throw error;
      const branch = HDKey.fromExtendedKey(xprv);
      if (!branch.privateKey) throw new Error("Deposit XPRV is not a private extended key.");
      let matches = 0;
      const mismatches: number[] = [];
      for (const row of addresses || []) {
        const i = Number(row.derivation_index);
        if (!Number.isSafeInteger(i) || i < 0 || i > 2147483647) { mismatches.push(i); continue; }
        const child = branch.deriveChild(i);
        if (!child.privateKey) throw new Error("Could not derive child key.");
        const key = "0x" + Array.from(child.privateKey).map(b => b.toString(16).padStart(2, "0")).join("");
        const derived = new Wallet(key).address.toLowerCase();
        child.wipePrivateData();
        if (derived === String(row.address).toLowerCase()) matches++; else mismatches.push(i);
      }
      branch.wipePrivateData();
      return json({
        ok: mismatches.length === 0, mode: "read_only_audit", chain_id: 56,
        gas_wallet: gasWallet.address, gas_balance_bnb: formatUnits(gasBalance, 18),
        treasury: TREASURY, deposit_addresses_checked: (addresses || []).length,
        matching_addresses: matches, mismatched_indices: mismatches,
        signer_address_matches: true, transactions_sent: 0
      }, mismatches.length ? 409 : 200);
    }

    if (mode !== "process") return json({ error: "mode must be audit or process." }, 400);
    const { data: sweepEnabled, error: toggleError } = await admin.rpc("hwc_is_bsc_sweep_execution_enabled");
    if (toggleError) throw new Error("Could not verify the live-sweep safety switch.");
    if (sweepEnabled !== true) {
      return json({ ok: true, mode: "process_locked", message: "Live transfers are disabled by the secure database switch.", gas_wallet: gasWallet.address, transactions_sent: 0 }, 423);
    }

    // Reconcile transactions that were already broadcast. Never create a second transaction for these rows.
    const { data: recoveryRows, error: recoveryError } = await admin.from("bsc_deposit_sweep_jobs")
      .select("id,status,gas_funding_tx_hash,sweep_tx_hash")
      .in("status", ["gas_funding", "submitted", "manual_review", "confirmed"])
      .limit(20);
    if (recoveryError) throw recoveryError;
    const recovered = [];
    for (const row of recoveryRows || []) {
      if (row.status === "confirmed" && row.sweep_tx_hash) {
        const { data: finalized, error: finalizedError } = await admin.rpc("hwc_finalize_bsc_usdt_deposit", { p_sweep_job_id: row.id });
        if (finalizedError) throw finalizedError;
        const finalizedState = (finalized ?? {}) as Record<string, unknown>;
        recovered.push({ job_id: row.id, status: finalizedState.credited === true ? "confirmed_and_credited" : finalizedState.held_for_kyc === true ? "held_for_kyc" : "awaiting_finalization" });
      } else if (row.status === "manual_review" && !row.sweep_tx_hash) {
        // No saved sweep hash means this row is deliberately non-retryable; do not broadcast again.
        recovered.push({ job_id: row.id, status: "manual_review" });
      } else if (row.status === "gas_funding" && !row.gas_funding_tx_hash) {
        await admin.from("bsc_deposit_sweep_jobs").update({ status: "manual_review", last_error: "Gas funding entered an uncertain state without a saved transaction hash; automatic resend blocked.", locked_at: null, updated_at: now() }).eq("id", row.id);
        recovered.push({ job_id: row.id, status: "manual_review" });
      } else {
        const hash = row.sweep_tx_hash || row.gas_funding_tx_hash;
        const receipt = hash ? await provider.getTransactionReceipt(hash) : null;
        if (receipt?.status === 1 && row.sweep_tx_hash) {
          const head = await provider.getBlockNumber();
          const confirmations = head - receipt.blockNumber + 1;
          if (confirmations >= 15) {
            const { error: recoveredUpdateError } = await admin.from("bsc_deposit_sweep_jobs").update({ status: "confirmed", confirmed_at: now(), locked_at: null, last_error: null, updated_at: now() }).eq("id", row.id);
            if (recoveredUpdateError) throw recoveredUpdateError;
            const { data: recoveredCredit, error: recoveredCreditError } = await admin.rpc("hwc_finalize_bsc_usdt_deposit", { p_sweep_job_id: row.id });
            if (recoveredCreditError) throw recoveredCreditError;
            const recoveredCreditState = (recoveredCredit ?? {}) as Record<string, unknown>;
            recovered.push({ job_id: row.id, status: recoveredCreditState.credited === true ? "confirmed_and_credited" : recoveredCreditState.held_for_kyc === true ? "held_for_kyc" : "awaiting_finalization", sweep_tx_hash: hash, confirmations });
          } else {
            recovered.push({ job_id: row.id, status: "awaiting_confirmations", sweep_tx_hash: hash, confirmations });
          }
        } else if (receipt?.status === 0) {
          await admin.from("bsc_deposit_sweep_jobs").update({ status: "manual_review", last_error: "Previously broadcast transaction reverted; manual review required.", locked_at: null, updated_at: now() }).eq("id", row.id);
          recovered.push({ job_id: row.id, status: "manual_review", tx_hash: hash });
        } else if (receipt?.status === 1 && row.gas_funding_tx_hash) {
          await admin.from("bsc_deposit_sweep_jobs").update({ status: "pending", locked_at: null, next_attempt_at: now(), last_error: null, updated_at: now() }).eq("id", row.id);
          recovered.push({ job_id: row.id, status: "gas_funded_ready" });
        } else {
          recovered.push({ job_id: row.id, status: "awaiting_receipt", tx_hash: hash });
        }
      }
    }

    const { data: jobs, error: claimError } = await admin.rpc("hwc_claim_bsc_sweep_jobs", { p_limit: 1 });
    if (claimError) throw claimError;
    if (!jobs?.length) return json({ ok: true, mode: "process", recovered, jobs_claimed: 0, transactions_sent: 0 });

    lockHeld = true;
    const job = jobs[0];
    let irreversiblePhase = false;
    let gasFundingSent = false;
    try {
      if (String(job.from_address).toLowerCase() === GAS_ADDRESS.toLowerCase()) throw new Error("Deposit source cannot be the gas-funder wallet.");
      if (String(job.to_address).toLowerCase() !== TREASURY.toLowerCase()) throw new Error("Sweep destination does not match the fixed treasury.");
      if (String(job.token_contract).toLowerCase() !== TOKEN.toLowerCase()) throw new Error("Job token contract does not match BSC USDT.");

      const { data: event, error: eventError } = await admin.from("bsc_deposit_events").select("*").eq("id", job.deposit_event_id).single();
      if (eventError || !event) throw new Error("Source deposit event not found.");
      if (Number(event.chain_id) !== 56 || String(event.to_address).toLowerCase() !== String(job.from_address).toLowerCase() ||
          String(event.token_contract).toLowerCase() !== TOKEN.toLowerCase() || String(event.tx_hash).length !== 66 ||
          String(event.amount) !== String(job.amount)) throw new Error("Sweep job does not match its recorded deposit event.");

      const receipt = await provider.getTransactionReceipt(event.tx_hash);
      if (!receipt || receipt.status !== 1) throw new Error("Original deposit transaction is not confirmed successfully.");
      const head = await provider.getBlockNumber();
      if (head - receipt.blockNumber + 1 < 15) throw new Error("Original deposit has fewer than 15 confirmations.");
      const matchingLog = receipt.logs.some(log => {
        if (log.address.toLowerCase() !== TOKEN.toLowerCase() || log.index !== Number(event.log_index)) return false;
        try {
          const parsed = TRANSFER_IFACE.parseLog(log);
          return parsed?.name === "Transfer" &&
            String(parsed.args.from).toLowerCase() === String(event.from_address).toLowerCase() &&
            String(parsed.args.to).toLowerCase() === String(event.to_address).toLowerCase() &&
            parsed.args.value === parseUnits(String(event.amount), 18);
        } catch { return false; }
      });
      if (!matchingLog) throw new Error("On-chain USDT Transfer log does not match the credited deposit event.");

      const addressRow = await admin.from("bsc_deposit_addresses").select("derivation_index").eq("address", job.from_address).maybeSingle();
      if (addressRow.error || !addressRow.data) throw new Error("Deposit address derivation index not found.");
      const depositWallet = deriveWallet(xprv, Number(addressRow.data.derivation_index), provider);
      if (depositWallet.address.toLowerCase() !== String(job.from_address).toLowerCase()) throw new Error("Derived deposit signer does not match the source address.");

      const token = new Contract(TOKEN, TOKEN_ABI, depositWallet);
      const amount = await token.balanceOf(depositWallet.address) as bigint;
      if (amount === 0n) {
        await admin.from("bsc_deposit_sweep_jobs").update({ status: "manual_review", last_error: "Deposit address has zero USDT balance; cannot assume a successful sweep.", locked_at: null, updated_at: now() }).eq("id", job.id);
        return json({ ok: false, mode: "process", job_id: job.id, status: "manual_review", error: "Zero USDT balance requires manual reconciliation.", transactions_sent: 0 }, 409);
      }

      const feeData = await provider.getFeeData();
      const minimumGasPrice = parseUnits("0.05", "gwei");
      const gasPrice = feeData.gasPrice && feeData.gasPrice > minimumGasPrice ? feeData.gasPrice : minimumGasPrice;
      const transferData = token.interface.encodeFunctionData("transfer", [TREASURY, amount]);
      const estimate = await provider.estimateGas({ from: depositWallet.address, to: TOKEN, data: transferData });
      const gasLimit = estimate * 120n / 100n;
      const requiredBalance = gasLimit * gasPrice * 125n / 100n + parseUnits("0.00001", 18);
      let depositGas = await provider.getBalance(depositWallet.address, "pending");

      if (depositGas < requiredBalance) {
        const topUp = requiredBalance - depositGas;
        const fundFee = (await provider.estimateGas({ from: gasWallet.address, to: depositWallet.address, value: topUp })) * gasPrice;
        const gasFunderBalance = await provider.getBalance(gasWallet.address, "pending");
        if (gasFunderBalance < topUp + fundFee) throw new Error("Gas-funder wallet has insufficient BNB for the required top-up and network fee.");
        const { error: markError } = await admin.from("bsc_deposit_sweep_jobs").update({ status: "gas_funding", last_error: null, updated_at: now() }).eq("id", job.id);
        if (markError) throw markError;
        irreversiblePhase = true;
        const fundTx = await gasWallet.sendTransaction({ to: depositWallet.address, value: topUp, gasLimit: 21000n, gasPrice });
        gasFundingSent = true;
        const { error: saveGasHashError } = await admin.from("bsc_deposit_sweep_jobs").update({ gas_funding_tx_hash: fundTx.hash, updated_at: now() }).eq("id", job.id);
        if (saveGasHashError) throw new Error("Gas transaction broadcast; hash persistence failed. Automatic retry blocked.");
        const fundReceipt = await fundTx.wait(2);
        if (!fundReceipt || fundReceipt.status !== 1) throw new Error("Gas funding transaction has not confirmed.");
        depositGas = await provider.getBalance(depositWallet.address, "pending");
        if (depositGas < requiredBalance) throw new Error("Deposit address still has insufficient BNB after funding.");
      }

      // A non-retryable status is persisted before broadcast to block duplicate transfers after uncertain outcomes.
      const { error: markSweepError } = await admin.from("bsc_deposit_sweep_jobs").update({ status: "manual_review", last_error: "Sweep broadcast in progress; automatic retry blocked until hash reconciliation.", submitted_at: now(), updated_at: now() }).eq("id", job.id);
      if (markSweepError) throw markSweepError;
      irreversiblePhase = true;
      const sweepTx = await token.transfer(TREASURY, amount, { gasLimit, gasPrice });
      const { error: saveSweepHashError } = await admin.from("bsc_deposit_sweep_jobs").update({ status: "submitted", sweep_tx_hash: sweepTx.hash, submitted_at: now(), updated_at: now() }).eq("id", job.id);
      if (saveSweepHashError) throw new Error("USDT sweep broadcast; hash persistence failed. Automatic retry blocked.");
      const sweepReceipt = await sweepTx.wait(3);
      if (!sweepReceipt || sweepReceipt.status !== 1) throw new Error("USDT sweep is awaiting confirmation or has failed.");
      const headAfterSweep = await provider.getBlockNumber();
      const sweepConfirmations = headAfterSweep - sweepReceipt.blockNumber + 1;
      if (sweepConfirmations >= 15) {
        const { error: completeError } = await admin.from("bsc_deposit_sweep_jobs").update({ status: "confirmed", confirmed_at: now(), locked_at: null, last_error: null, updated_at: now() }).eq("id", job.id);
        if (completeError) throw completeError;
        const { data: creditResult, error: creditError } = await admin.rpc("hwc_finalize_bsc_usdt_deposit", { p_sweep_job_id: job.id });
        if (creditError) throw creditError;
        const creditState = (creditResult ?? {}) as Record<string, unknown>;
        return json({ ok: true, mode: "process", job_id: job.id, status: creditState.credited === true ? "confirmed_and_credited" : creditState.held_for_kyc === true ? "held_for_kyc" : "awaiting_finalization", gas_funding_tx_hash: job.gas_funding_tx_hash, sweep_tx_hash: sweepTx.hash, amount_usdt: formatUnits(amount, 18), confirmations: sweepConfirmations, transactions_sent: gasFundingSent ? 2 : 1 });
      }
      return json({ ok: true, mode: "process", job_id: job.id, status: "submitted", sweep_tx_hash: sweepTx.hash, amount_usdt: formatUnits(amount, 18), confirmations: sweepConfirmations, message: "Sweep broadcast; waiting for 15 confirmations.", transactions_sent: gasFundingSent ? 2 : 1 });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown sweep error.";
      const { data: current } = await admin.from("bsc_deposit_sweep_jobs").select("status,gas_funding_tx_hash,sweep_tx_hash").eq("id", job.id).maybeSingle();
      let safeStatus = "failed";
      if (current?.sweep_tx_hash) safeStatus = "submitted";
      else if (current?.status === "gas_funding" && current?.gas_funding_tx_hash) safeStatus = "gas_funding";
      else if (irreversiblePhase) safeStatus = "manual_review";
      await admin.from("bsc_deposit_sweep_jobs").update({
        status: safeStatus,
        last_error: message.slice(0, 900),
        locked_at: null,
        next_attempt_at: safeStatus === "failed" ? new Date(Date.now() + 5 * 60 * 1000).toISOString() : new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        updated_at: now()
      }).eq("id", job.id);
      return json({ ok: false, mode: "process", job_id: job.id, status: safeStatus, error: message, transactions_sent: 0 }, 409);
    }
  } catch (error) {
    console.error("BSC sweep worker error:", error);
    return json({ error: error instanceof Error ? error.message : "Sweep worker failed.", transactions_sent: 0 }, 500);
  } finally {
    if (admin && lockHeld) await admin.rpc("hwc_release_bsc_sweep_worker_lock");
  }
});