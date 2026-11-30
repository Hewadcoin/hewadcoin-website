import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.1";
import { HDKey } from "npm:@scure/bip32@1.6.2";
import { keccak_256 } from "npm:@noble/hashes@1.8.0/sha3";
import { secp256k1 } from "npm:@noble/curves@1.9.7/secp256k1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
    if (!token) return json({ error: "Please sign in first." }, 401);
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const xpub = Deno.env.get("BSC_DEPOSIT_XPUB");
    if (!supabaseUrl || !serviceKey || !xpub) return json({ error: "Deposit address service is not configured." }, 503);
    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await admin.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "Your session is invalid. Please sign in again." }, 401);
    const userId = authData.user.id;
    const { data: reservation, error: reserveError } = await admin.rpc("hwc_reserve_bsc_deposit_index", { p_user_id: userId });
    if (reserveError) return json({ error: reserveError.message || "Could not reserve a deposit address." }, 403);
    const index = Number(reservation?.derivation_index);
    if (!Number.isSafeInteger(index) || index < 0 || index > 2147483647) throw new Error("Invalid BSC deposit derivation index.");
    const storedAddress = String(reservation?.deposit_address || "").toLowerCase();
    // Always derive from the configured branch XPUB. Never silently reuse or overwrite a stored address unless it matches.
    const configuredKey = HDKey.fromExtendedKey(xpub);
    const publicExtendedKey = configuredKey.publicExtendedKey;
    configuredKey.wipePrivateData();
    const branchKey = HDKey.fromExtendedKey(publicExtendedKey);
    const child = branchKey.deriveChild(index);
    if (!child.publicKey) throw new Error("Could not derive the public child key.");
    const uncompressed = secp256k1.ProjectivePoint.fromHex(child.publicKey).toRawBytes(false);
    const hash = keccak_256(uncompressed.slice(1));
    const derivedAddress = "0x" + Array.from(hash.slice(-20)).map((b) => b.toString(16).padStart(2, "0")).join("");
    if (storedAddress && /^0x[a-f0-9]{40}$/.test(storedAddress) && storedAddress !== derivedAddress) {
      return json({ error: "Stored deposit address does not match the configured XPUB. Deposits are paused for safety; contact support before using this address." }, 409);
    }
    if (storedAddress && !/^0x[a-f0-9]{40}$/.test(storedAddress)) {
      throw new Error("Stored deposit address is malformed. Deposits are paused for safety.");
    }
    const address = derivedAddress;
    if (!storedAddress) {
      const { error: saveError } = await admin.rpc("hwc_save_bsc_deposit_address", {
        p_user_id: userId, p_derivation_index: index, p_address: address,
      });
      if (saveError) throw saveError;
    }
    return json({ address, network: "BSC", chain_id: 56, asset: "USDT",
      token_contract: "0x55d398326f99059ff775485246999027b3197955",
      token_decimals: 18, wallet_precision: 8, minimum_deposit: "1", required_confirmations: 15 });
  } catch (error) {
    console.error("BSC deposit address error:", error);
    return json({ error: error instanceof Error ? error.message : "Could not create the deposit address." }, 500);
  }
});
