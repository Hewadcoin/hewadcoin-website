import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.1";

const TOKEN = "0x55d398326f99059ff775485246999027b3197955";
const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const REQUIRED_CONFIRMATIONS = 15;
const MAX_BLOCK_RANGE = 500;
const ADDRESS_BATCH = 100;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

async function rpc(url: string, method: string, params: unknown[]) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (!response.ok) throw new Error(`BSC RPC HTTP ${response.status}`);
  const payload = await response.json();
  if (payload.error) throw new Error(payload.error.message || "BSC RPC returned an error.");
  return payload.result;
}
function hexBlock(n: number) { return "0x" + n.toString(16); }
function asAddressTopic(address: string) { return "0x" + "0".repeat(24) + address.toLowerCase().slice(2); }
function amountTo8Decimals(rawHex: string): string {
  const raw = BigInt(rawHex);
  const units8 = raw / 10000000000n;
  const whole = units8 / 100000000n;
  const fraction = (units8 % 100000000n).toString().padStart(8, "0");
  return whole.toString() + "." + fraction;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const rpcUrl = Deno.env.get("BSC_RPC_URL");
    const cronSecret = req.headers.get("x-cron-secret") || "";
    if (!supabaseUrl || !serviceKey || !rpcUrl || !cronSecret) {
      return json({ error: "Watcher configuration or authorization is missing." }, 401);
    }

    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: secretValid, error: secretError } = await admin.rpc("hwc_validate_bsc_watcher_secret", {
      p_candidate: cronSecret,
    });
    if (secretError || secretValid !== true) return json({ error: "Unauthorized watcher request." }, 401);

    const chainId = await rpc(rpcUrl, "eth_chainId", []);
    if (BigInt(chainId) !== 56n) throw new Error("Configured RPC endpoint is not BSC mainnet (chain ID 56).");
    const decimalsHex = await rpc(rpcUrl, "eth_call", [{ to: TOKEN, data: "0x313ce567" }, "latest"]);
    if (BigInt(decimalsHex) !== 18n) throw new Error("Unexpected USDT token decimals on BSC.");

    const latestHex = await rpc(rpcUrl, "eth_blockNumber", []);
    const latest = Number(BigInt(latestHex));
    const safeBlock = latest - REQUIRED_CONFIRMATIONS;
    if (!Number.isSafeInteger(safeBlock) || safeBlock < 1) return json({ ok: true, message: "Waiting for chain head." });

    const { data: cursor, error: cursorError } = await admin.rpc("hwc_get_bsc_scan_cursor");
    if (cursorError) throw cursorError;
    const lastScanned = Number(cursor || 0);
    const fromBlock = lastScanned === 0 ? Math.max(0, safeBlock - 2000) : lastScanned + 1;
    if (fromBlock > safeBlock) return json({ ok: true, latest_block: latest, scanned_through: lastScanned, new_logs: 0 });
    const toBlock = Math.min(safeBlock, fromBlock + MAX_BLOCK_RANGE - 1);

    const { data: addresses, error: addressError } = await admin
      .from("bsc_deposit_addresses")
      .select("address")
      .not("address", "is", null);
    if (addressError) throw addressError;

    let logsProcessed = 0;
    let credited = 0;
    let belowMinimum = 0;
    const topics = (addresses || []).map((row: { address: string }) => asAddressTopic(row.address));
    for (let offset = 0; offset < topics.length; offset += ADDRESS_BATCH) {
      const batch = topics.slice(offset, offset + ADDRESS_BATCH);
      const logs = await rpc(rpcUrl, "eth_getLogs", [{
        address: TOKEN,
        fromBlock: hexBlock(fromBlock),
        toBlock: hexBlock(toBlock),
        topics: [TRANSFER_TOPIC, null, batch],
      }]);
      for (const log of logs || []) {
        if (log.removed) continue;
        const toAddress = "0x" + String(log.topics[2]).slice(-40);
        const fromAddress = "0x" + String(log.topics[1]).slice(-40);
        const amount = amountTo8Decimals(log.data);
        if (Number(amount) <= 0) continue;
        const logIndex = Number(BigInt(log.logIndex));
        const blockNumber = Number(BigInt(log.blockNumber));
        const confirmations = latest - blockNumber + 1;
        const { data: result, error: creditError } = await admin.rpc("hwc_credit_bsc_usdt_deposit", {
          p_tx_hash: log.transactionHash,
          p_log_index: logIndex,
          p_block_number: blockNumber,
          p_from_address: fromAddress,
          p_to_address: toAddress,
          p_amount: amount,
          p_confirmations: confirmations,
          p_token_contract: TOKEN,
        });
        if (creditError) throw creditError;
        logsProcessed++;
        if (result?.credited) credited++;
        if (result?.below_minimum) belowMinimum++;
      }
    }

    const { error: updateError } = await admin.rpc("hwc_set_bsc_scan_cursor", { p_block: toBlock });
    if (updateError) throw updateError;
    return json({
      ok: true,
      chain_id: 56,
      latest_block: latest,
      scanned_from: fromBlock,
      scanned_through: toBlock,
      logs_processed: logsProcessed,
      deposits_credited: credited,
      deposits_below_minimum: belowMinimum,
      confirmations_required: REQUIRED_CONFIRMATIONS,
    });
  } catch (error) {
    console.error("BSC deposit watcher error:", error);
    return json({ error: error instanceof Error ? error.message : "BSC deposit scan failed." }, 500);
  }
});
