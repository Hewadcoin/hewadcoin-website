import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.1";
import { HDKey } from "npm:@scure/bip32@1.6.2";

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
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!token) return json({ error: "Please sign in first." }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const xpub = Deno.env.get("BSC_DEPOSIT_XPUB");
    if (!supabaseUrl || !serviceKey || !xpub) {
      console.error("Missing required server configuration for BSC deposit address generation.");
      return json({ error: "Deposit address service is not configured." }, 503);
    }

    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await admin.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "Your session is invalid. Please sign in again." }, 401);
    const userId = authData.user.id;

    const { data: reservation, error: reserveError } = await admin.rpc("hwc_reserve_bsc_deposit_index", {
      p_user_id: userId,
    });
    if (reserveError) {
      const message = reserveError.message || "Could not reserve a deposit address.";
      return json({ error: message }, 403);
    }

    const index = Number(reservation?.derivation_index);
    if (!Number.isSafeInteger(index) || index < 0 || index > 2147483647) {
      throw new Error("Invalid BSC deposit derivation index returned by the database.");
    }
    let address = String(reservation?.deposit_address || "").toLowerCase();

    if (!/^0x[a-f0-9]{40}$/.test(address)) {
      const branch = HDKey.fromExtendedKey(xpub);
      if (branch.privateKey) throw new Error("BSC_DEPOSIT_XPUB must contain an extended public key, not a private extended key.");
      const child = branch.deriveChild(index);
      if (!child.publicKey) throw new Error("Could not derive the public child key.");
      const { keccak_256 } = await import("npm:@noble/hashes@1.8.0/sha3");
      const { secp256k1 } = await import("npm:@noble/curves@1.9.7/secp256k1");
      const uncompressed = secp256k1.ProjectivePoint.fromHex(child.publicKey).toRawBytes(false);
      const hash = keccak_256(uncompressed.slice(1));
      address = "0x" + Array.from(hash.slice(-20)).map((b) => b.toString(16).padStart(2, "0")).join("");
      const { error: saveError } = await admin.rpc("hwc_save_bsc_deposit_address", {
        p_user_id: userId,
        p_derivation_index: index,
        p_address: address,
      });
      if (saveError) throw saveError;
    }

    return json({
      address,
      network: "BSC",
      chain_id: 56,
      asset: "USDT",
      token_contract: "0x55d398326f99059ff775485246999027b3197955",
      token_decimals: 18,
      wallet_precision: 8,
      minimum_deposit: "1",
      required_confirmations: 15,
    });
  } catch (error) {
    console.error("BSC deposit address error:", error);
    return json({ error: error instanceof Error ? error.message : "Could not create the deposit address." }, 500);
  }
});
