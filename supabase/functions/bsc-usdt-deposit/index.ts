import { HDNodeWallet } from "npm:ethers@6.15.0";

const SUPABASE_URL = (Deno.env.get("SUPABASE_URL") ?? "").replace(/\/$/, "");
const SECRET_KEYS = (() => { try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"); } catch { return {}; } })();
const PUBLISHABLE_KEYS = (() => { try { return JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}"); } catch { return {}; } })();
const LEGACY_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const SERVICE_ROLE_KEY = LEGACY_SERVICE_ROLE_KEY || SECRET_KEYS.default || "";
const USES_NEW_SECRET_KEY = !LEGACY_SERVICE_ROLE_KEY && Boolean(SECRET_KEYS.default);
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? PUBLISHABLE_KEYS.default ?? "";
const RPC_URL = Deno.env.get("BSC_RPC_URL") ?? "";
const XPUB = Deno.env.get("BSC_DEPOSIT_XPUB") ?? "";
const TOKEN = "0x55d398326f99059ff775485246999027B3197955";
const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const CHAIN_ID = "0x38";
const DECIMALS = 18;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-hwc-timestamp, x-hwc-signature",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

function requireEnv() {
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) throw new Error("Supabase server configuration is incomplete.");
}

async function adminRpc(name: string, args: Record<string, unknown> = {}) {
  requireEnv();
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: {
      "apikey": SERVICE_ROLE_KEY,
      ...(USES_NEW_SECRET_KEY ? {} : { "Authorization": `Bearer ${SERVICE_ROLE_KEY}` }),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });
  const raw = await response.text();
  if (!response.ok) throw new Error(`Database operation ${name} failed (${response.status}): ${raw.slice(0, 400)}`);
  return raw ? JSON.parse(raw) : null;
}

async function adminSelect(path: string) {
  requireEnv();
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: {
      "apikey": SERVICE_ROLE_KEY,
      ...(USES_NEW_SECRET_KEY ? {} : { "Authorization": `Bearer ${SERVICE_ROLE_KEY}` }),
    },
  });
  const raw = await response.text();
  if (!response.ok) throw new Error(`Database read failed (${response.status}): ${raw.slice(0, 400)}`);
  return raw ? JSON.parse(raw) : [];
}

async function authenticateUser(req: Request) {
  requireEnv();
  const auth = req.headers.get("authorization") ?? "";
  const match = auth.match(/^Bearer\s+(.+)$/i);
  if (!match || !ANON_KEY) return null;
  const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { "apikey": ANON_KEY, "Authorization": `Bearer ${match[1]}` },
  });
  if (!response.ok) return null;
  return await response.json();
}

async function rpcBsc(method: string, params: unknown[] = []) {
  if (!RPC_URL) throw new Error("BSC_RPC_URL secret is missing.");
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(RPC_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      });
      if (!response.ok) throw new Error(`BSC RPC HTTP ${response.status}`);
      const payload = await response.json();
      if (payload.error) throw new Error(payload.error.message ?? "BSC RPC returned an error.");
      return payload.result;
    } catch (error) {
      lastError = error;
      if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
    }
  }
  throw lastError instanceof Error ? lastError : new Error("BSC RPC request failed.");
}

async function getAddressForUser(userId: string) {
  if (!XPUB) throw new Error("Deposit wallet setup is not complete: BSC_DEPOSIT_XPUB is missing.");
  if (!XPUB.startsWith("xpub")) {
    throw new Error("BSC_DEPOSIT_XPUB must contain a public extended key beginning with xpub, never an xprv or private key.");
  }
  const existing = await adminRpc("hwc_get_bsc_deposit_address", { p_user_id: userId });
  if (existing?.address) return existing;

  const node = HDNodeWallet.fromExtendedKey(XPUB);
  if (typeof (node as any).privateKey === "string") {
    throw new Error("A private extended key was supplied. Only the public xpub is allowed here.");
  }
  if (node.depth !== 4) {
    throw new Error("Invalid deposit public key. It must be the BIP44 BSC external-chain key at m/44'/60'/0'/0.");
  }

  const allocated = await adminRpc("hwc_next_bsc_deposit_index");
  const index = Number(allocated);
  if (!Number.isSafeInteger(index) || index < 0 || index >= 2147483648) {
    throw new Error("Deposit address index is invalid.");
  }

  const child = node.deriveChild(index);
  const saved = await adminRpc("hwc_store_bsc_deposit_address", {
    p_user_id: userId,
    p_derivation_index: index,
    p_address: child.address,
  });
  if (!saved?.address) throw new Error("Could not save your deposit address.");
  return saved;
}

async function handleAddress(req: Request) {
  const user = await authenticateUser(req);
  if (!user?.id) return json({ error: "Please sign in to create your deposit address." }, 401);

  const profiles = await adminSelect(
    `profiles?id=eq.${encodeURIComponent(user.id)}&select=kyc_status,account_status`,
  );
  const roles = await adminSelect(
    `user_roles?user_id=eq.${encodeURIComponent(user.id)}&role=eq.admin&select=role`,
  );
  const isAdmin = Array.isArray(roles) && roles.some((row: any) => row.role === "admin");
  const profile = Array.isArray(profiles) ? profiles[0] : null;

  if (!profile) return json({ error: "Your member profile could not be found." }, 404);
  if (!isAdmin && profile.account_status !== "active") {
    return json({ error: "Your account must be active before receiving a deposit address." }, 403);
  }
  if (!isAdmin && profile.kyc_status !== "approved") {
    return json({ error: "Approved KYC verification is required before creating a deposit address." }, 403);
  }

  const address = await getAddressForUser(user.id);
  return json({
    success: true,
    network: "BNB Smart Chain (BEP20)",
    chain_id: 56,
    asset: "USDT",
    token_contract: TOKEN,
    decimals: DECIMALS,
    address: address.address,
  });
}

function bytesToHex(bytes: Uint8Array) {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function verifyWorkerSignature(req: Request) {
  const timestamp = req.headers.get("x-hwc-timestamp") ?? "";
  const signature = (req.headers.get("x-hwc-signature") ?? "").toLowerCase();
  if (!/^\d{10,13}$/.test(timestamp) || !/^[a-f0-9]{64}$/.test(signature)) return false;

  const timestampSeconds = Number(timestamp.length === 13 ? Math.floor(Number(timestamp) / 1000) : timestamp);
  if (!Number.isFinite(timestampSeconds) || Math.abs(Date.now() / 1000 - timestampSeconds) > 180) return false;

  const secret = await adminRpc("hwc_get_bsc_worker_secret");
  if (typeof secret !== "string" || secret.length < 32) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signed = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(timestamp));
  return safeEqual(bytesToHex(new Uint8Array(signed)), signature);
}

function hexNumber(value: string) {
  return Number(BigInt(value));
}

function topicAddress(topic: string) {
  return "0x" + topic.slice(-40).toLowerCase();
}

async function verifyUsdtContract() {
  const chainId = await rpcBsc("eth_chainId");
  if (String(chainId).toLowerCase() !== CHAIN_ID) throw new Error("BSC RPC endpoint is not connected to BNB Smart Chain mainnet (chain ID 56).");

  const [symbolHex, decimalsHex] = await Promise.all([
    rpcBsc("eth_call", [{ to: TOKEN, data: "0x95d89b41" }, "latest"]),
    rpcBsc("eth_call", [{ to: TOKEN, data: "0x313ce567" }, "latest"]),
  ]);
  const encodedSymbol = String(symbolHex).replace(/^0x/, "");
  let symbol = "";
  if (encodedSymbol.length >= 128) {
    const offset = Number(BigInt("0x" + encodedSymbol.slice(0, 64)));
    const lengthStart = offset * 2;
    const length = Number(BigInt("0x" + encodedSymbol.slice(lengthStart, lengthStart + 64)));
    const valueStart = lengthStart + 64;
    const valueHex = encodedSymbol.slice(valueStart, valueStart + length * 2);
    if (Number.isSafeInteger(length) && length > 0 && valueHex.length === length * 2) {
      symbol = new TextDecoder().decode(Uint8Array.from(valueHex.match(/.{2}/g)!.map((x) => parseInt(x, 16))));
    }
  }
  const decimals = Number(BigInt(decimalsHex));
  if (symbol !== "USDT" || decimals !== DECIMALS) {
    throw new Error("The configured BSC token contract did not verify as USDT with 18 decimals.");
  }
}

async function scanDeposits() {
  if (!RPC_URL) throw new Error("BSC_RPC_URL secret is missing.");
  await verifyUsdtContract();

  const [latestHex, addressRows] = await Promise.all([
    rpcBsc("eth_blockNumber"),
    adminRpc("hwc_list_bsc_deposit_addresses"),
  ]);
  const latest = hexNumber(latestHex);
  const confirmations = Math.max(15, Number(Deno.env.get("BSC_CONFIRMATIONS") ?? "20") || 20);
  const safeBlock = Math.max(0, latest - confirmations);
  const addresses = Array.isArray(addressRows)
    ? addressRows.map((row: any) => String(row.address ?? "").toLowerCase()).filter((a: string) => /^0x[a-f0-9]{40}$/.test(a))
    : [];

  let state = await adminRpc("hwc_get_bsc_scanner_state");
  if (state === null || state === undefined) {
    const start = Math.max(0, safeBlock - 2000);
    state = await adminRpc("hwc_init_bsc_scanner_state", { p_block: start });
  }
  let lastScanned = Number(state);
  if (!Number.isSafeInteger(lastScanned) || lastScanned < 0) throw new Error("BSC scanner cursor is invalid.");
  if (safeBlock <= lastScanned) {
    return { scanned: false, latest_block: latest, safe_block: safeBlock, last_scanned_block: lastScanned, addresses: addresses.length };
  }

  const blockRange = Math.min(1000, Math.max(100, Number(Deno.env.get("BSC_SCAN_BLOCK_RANGE") ?? "500") || 500));
  const addressBatch = Math.min(100, Math.max(10, Number(Deno.env.get("BSC_SCAN_ADDRESS_BATCH") ?? "50") || 50));
  let credited = 0;
  let duplicates = 0;
  let logCount = 0;

  for (let fromBlock = lastScanned + 1; fromBlock <= safeBlock; fromBlock += blockRange) {
    const toBlock = Math.min(safeBlock, fromBlock + blockRange - 1);
    for (let offset = 0; offset < addresses.length; offset += addressBatch) {
      const batch = addresses.slice(offset, offset + addressBatch);
      const topicsTo = batch.map((address: string) => "0x" + "0".repeat(24) + address.slice(2));
      const logs = await rpcBsc("eth_getLogs", [{
        address: TOKEN,
        fromBlock: "0x" + fromBlock.toString(16),
        toBlock: "0x" + toBlock.toString(16),
        topics: [TRANSFER_TOPIC, null, topicsTo],
      }]);

      for (const log of (Array.isArray(logs) ? logs : [])) {
        if (log.removed || String(log.address ?? "").toLowerCase() !== TOKEN || !Array.isArray(log.topics) || log.topics.length < 3) continue;
        const amountRaw = BigInt(log.data);
        if (amountRaw <= 0n) continue;
        const logIndex = hexNumber(log.logIndex);
        const fromAddress = topicAddress(log.topics[1]);
        const toAddress = topicAddress(log.topics[2]);
        const result = await adminRpc("hwc_credit_bsc_usdt_deposit", {
          p_tx_hash: log.transactionHash,
          p_log_index: logIndex,
          p_block_number: hexNumber(log.blockNumber),
          p_block_hash: log.blockHash,
          p_from_address: fromAddress,
          p_to_address: toAddress,
          p_token_contract: TOKEN,
          p_amount_raw: amountRaw.toString(),
        });
        logCount++;
        if (result?.credited) credited++;
        else if (result?.reason === "duplicate_event") duplicates++;
      }
    }
    await adminRpc("hwc_set_bsc_scanner_state", { p_block: toBlock });
    lastScanned = toBlock;
  }

  return {
    scanned: true,
    latest_block: latest,
    safe_block: safeBlock,
    last_scanned_block: lastScanned,
    addresses: addresses.length,
    logs: logCount,
    credited,
    duplicates,
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const path = new URL(req.url).pathname.replace(/\/$/, "");

  try {
    if (path.endsWith("/scan")) {
      if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
      const authorized = await verifyWorkerSignature(req);
      if (!authorized) return json({ error: "Unauthorized worker request." }, 401);
      const result = await scanDeposits();
      return json({ success: true, ...result });
    }

    if (path.endsWith("/address")) {
      if (req.method !== "POST" && req.method !== "GET") return json({ error: "Method not allowed." }, 405);
      const result = await handleAddress(req);
      return result;
    }

    return json({ error: "Unknown deposit operation." }, 404);
  } catch (error) {
    console.error("BSC USDT deposit function error:", error);
    return json({ error: error instanceof Error ? error.message : "Deposit service error." }, 500);
  }
});
