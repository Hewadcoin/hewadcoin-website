import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.1";
import { HDKey } from "npm:@scure/bip32@1.6.2";
import { keccak_256 } from "npm:@noble/hashes@1.8.0/sha3";
import { secp256k1 } from "npm:@noble/curves@1.9.7/secp256k1";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

function deriveAddress(branch: HDKey, index: number): string {
  const child = branch.deriveChild(index);
  if (!child.publicKey) throw new Error("Could not derive the public child key.");
  const uncompressed = secp256k1.ProjectivePoint.fromHex(child.publicKey).toRawBytes(false);
  const hash = keccak_256(uncompressed.slice(1));
  return "0x" + Array.from(hash.slice(-20)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  try {
    const secret = (req.headers.get("x-cron-secret") || "").trim();
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const xpub = Deno.env.get("BSC_DEPOSIT_XPUB");
    if (!secret || !supabaseUrl || !serviceKey || !xpub) {
      return json({ error: "Provisioner authentication or configuration is missing." }, 503);
    }

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: validSecret, error: secretError } = await admin.rpc(
      "hwc_validate_bsc_watcher_secret",
      { p_candidate: secret },
    );
    if (secretError || validSecret !== true) return json({ error: "Unauthorized." }, 401);

    const configuredKey = HDKey.fromExtendedKey(xpub);
    const publicExtendedKey = configuredKey.publicExtendedKey;
    configuredKey.wipePrivateData();
    const branch = HDKey.fromExtendedKey(publicExtendedKey);

    const { data: candidates, error: candidatesError } = await admin.rpc(
      "hwc_list_bsc_deposit_address_candidates",
      { p_limit: 50 },
    );
    if (candidatesError) throw candidatesError;

    let provisioned = 0;
    let alreadyReady = 0;
    const failures: string[] = [];

    for (const candidate of candidates || []) {
      const userId = String(candidate.user_id || "");
      if (!userId) continue;
      try {
        const { data: reservation, error: reserveError } = await admin.rpc(
          "hwc_reserve_bsc_deposit_index",
          { p_user_id: userId },
        );
        if (reserveError) throw reserveError;

        const index = Number(reservation?.derivation_index);
        if (!Number.isSafeInteger(index) || index < 0 || index > 2147483647) {
          throw new Error("Invalid BSC deposit derivation index.");
        }

        const storedAddress = String(reservation?.deposit_address || "").toLowerCase();
        const derivedAddress = deriveAddress(branch, index);

        if (storedAddress && !/^0x[a-f0-9]{40}$/.test(storedAddress)) {
          throw new Error("Stored deposit address is malformed; no overwrite was attempted.");
        }
        if (storedAddress && storedAddress !== derivedAddress) {
          throw new Error("Stored deposit address does not match the configured XPUB; no overwrite was attempted.");
        }
        if (storedAddress === derivedAddress) {
          alreadyReady++;
          continue;
        }

        const { error: saveError } = await admin.rpc("hwc_save_bsc_deposit_address", {
          p_user_id: userId,
          p_derivation_index: index,
          p_address: derivedAddress,
        });
        if (saveError) throw saveError;
        provisioned++;
      } catch (error) {
        console.error("BSC deposit address provisioning failed for one account:", userId, error);
        failures.push(userId);
      }
    }

    return json({
      ok: failures.length === 0,
      candidates: (candidates || []).length,
      provisioned,
      already_ready: alreadyReady,
      failed: failures.length,
    });
  } catch (error) {
    console.error("BSC deposit address provisioner:", error);
    return json({ error: error instanceof Error ? error.message : "Provisioning failed." }, 500);
  }
});
