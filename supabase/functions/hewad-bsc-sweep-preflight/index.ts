import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.1";
import { HDKey } from "npm:@scure/bip32@1.6.2";
import { keccak_256 } from "npm:@noble/hashes@1.8.0/sha3";
import { secp256k1 } from "npm:@noble/curves@1.9.7/secp256k1";

const TOKEN = "0x55d398326f99059ff775485246999027b3197955";
const TREASURY = "0x8e635320b39f939e26d9e559ebf024e5d40d4888";
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function addressFromPublicKey(publicKey: Uint8Array): string {
  const uncompressed = secp256k1.ProjectivePoint.fromHex(publicKey).toRawBytes(false);
  const hash = keccak_256(uncompressed.slice(1));
  return "0x" + Array.from(hash.slice(-20)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function rpc(url: string, method: string, params: unknown[]) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (!response.ok) throw new Error(`BSC RPC HTTP ${response.status}`);
  const payload = await response.json();
  if (payload.error) throw new Error(payload.error.message || "BSC RPC error");
  return payload.result as string;
}

function hexAddressTopic(address: string) {
  return "0x" + "0".repeat(24) + address.slice(2).toLowerCase();
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const gate = Deno.env.get("BSC_SWEEP_PREFLIGHT_SECRET");
    if (!gate || req.headers.get("x-sweep-preflight-secret") !== gate) {
      return json({ error: "Unauthorized." }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const rpcUrl = Deno.env.get("BSC_RPC_URL");
    const xpubText = Deno.env.get("BSC_DEPOSIT_XPUB");
    const xprvText = Deno.env.get("BSC_DEPOSIT_XPRV");
    if (!supabaseUrl || !serviceKey || !rpcUrl || !xpubText || !xprvText) {
      return json({
        ready: false,
        stage: "configuration",
        missing: [
          ...(!xpubText ? ["BSC_DEPOSIT_XPUB"] : []),
          ...(!xprvText ? ["BSC_DEPOSIT_XPRV"] : []),
          ...(!rpcUrl ? ["BSC_RPC_URL"] : []),
        ],
        message: "No funds moved. Configure secrets only after securely verifying the wallet backup.",
      }, 503);
    }

    const xpub = HDKey.fromExtendedKey(xpubText);
    const signerRoot = HDKey.fromExtendedKey(xprvText);
    const signerHasPrivateKey = signerRoot.privateKey !== undefined && signerRoot.privateKey !== null;
    const signerMatchesXpub = signerHasPrivateKey && signerRoot.publicExtendedKey === xpub.publicExtendedKey;
    xpub.wipePrivateData();
    if (!signerMatchesXpub) {
      signerRoot.wipePrivateData();
      return json({ ready: false, stage: "key_mismatch", message: "Signer key does not match the configured deposit XPUB. No funds moved." }, 409);
    }

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: rows, error } = await admin
      .from("bsc_deposit_addresses")
      .select("derivation_index,address")
      .not("address", "is", null)
      .order("derivation_index", { ascending: true });
    if (error) {
      signerRoot.wipePrivateData();
      throw error;
    }

    const mismatches: number[] = [];
    const verified: string[] = [];
    for (const row of rows || []) {
      const index = Number(row.derivation_index);
      if (!Number.isSafeInteger(index) || index < 0 || index > 2147483647) {
        mismatches.push(index);
        continue;
      }
      const child = signerRoot.deriveChild(index);
      const derived = child.publicKey ? addressFromPublicKey(child.publicKey).toLowerCase() : "";
      child.wipePrivateData();
      if (derived !== String(row.address).toLowerCase()) mismatches.push(index);
      else verified.push(derived);
    }
    signerRoot.wipePrivateData();

    if (mismatches.length) {
      return json({
        ready: false,
        stage: "address_mismatch",
        stored_addresses_checked: (rows || []).length,
        matching_addresses: verified.length,
        mismatched_indices: mismatches,
        message: "Signer does not reproduce every saved deposit address. Do not sweep or replace the existing XPUB.",
      }, 409);
    }

    const chainId = BigInt(await rpc(rpcUrl, "eth_chainId", []));
    if (chainId !== 56n) throw new Error("RPC endpoint is not BSC mainnet (chain ID 56).");
    const decimals = BigInt(await rpc(rpcUrl, "eth_call", [{ to: TOKEN, data: "0x313ce567" }, "latest"]));
    if (decimals !== 18n) throw new Error("Unexpected USDT token decimals.");

    const treasuryBalance = BigInt(await rpc(rpcUrl, "eth_getBalance", [TREASURY, "latest"]));
    const deposits = [];
    for (const address of verified) {
      const data = "0x70a08231" + hexAddressTopic(address).slice(2);
      const tokenRaw = BigInt(await rpc(rpcUrl, "eth_call", [{ to: TOKEN, data }, "latest"]));
      const bnbRaw = BigInt(await rpc(rpcUrl, "eth_getBalance", [address, "latest"]));
      deposits.push({
        address,
        usdt_raw_units: tokenRaw.toString(),
        bnb_wei: bnbRaw.toString(),
        needs_gas_funding: tokenRaw > 0n && bnbRaw === 0n,
      });
    }

    return json({
      ready: true,
      mode: "READ_ONLY_PREFLIGHT",
      chain_id: 56,
      token_contract: TOKEN,
      token_decimals: 18,
      treasury_address: TREASURY,
      treasury_bnb_wei: treasuryBalance.toString(),
      stored_addresses_checked: deposits.length,
      signer_matches_xpub: true,
      all_saved_addresses_match: true,
      deposits,
      transfers_submitted: 0,
      message: "Read-only verification complete. This function cannot sign, fund gas, or transfer tokens.",
    });
  } catch (error) {
    console.error("BSC sweep preflight error:", error);
    return json({ ready: false, error: error instanceof Error ? error.message : "Preflight failed.", transfers_submitted: 0 }, 500);
  }
});
