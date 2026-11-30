# HEWAD BSC USDT sweep implementation notes

## Current production behavior (do not change during preflight)
- `hewad-bsc-deposit-address` derives one child address per user from `BSC_DEPOSIT_XPUB`.
- The derivation path implemented by the current code is exactly `root.deriveChild(index)` (one non-hardened child level). Do not silently switch to a BIP44 path.
- `hewad-bsc-deposit-watcher` scans BSC USDT Transfer logs, waits for 15 confirmations, and credits the user's USD wallet through `hwc_credit_bsc_usdt_deposit`.
- There is currently no sweep worker. A live read-only database audit on 2026-11-30 found one saved/assigned deposit address, zero BSC deposit events, zero BSC deposit requests, zero credited event amount, scanner cursor `136492142`, and the one-minute watcher cron active. This is not proof that no tokens exist on-chain; the address balance still requires the read-only RPC preflight.

## Key custody requirements
- Keep the existing `BSC_DEPOSIT_XPUB` unchanged until every existing saved address has been matched against the proposed signer.
- `BSC_DEPOSIT_XPRV` must be the extended private key corresponding to the exact extended public key already stored in `BSC_DEPOSIT_XPUB`, at the same derivation depth and with the same serialization/version. A random new wallet or the user's MetaMask receive address is not a substitute.
- Never put mnemonic, seed, XPRV, or raw private keys in source control, SQL, browser code, logs, or chat.
- Store signer material only in a restricted server-side secret store or managed signing service. Restrict access to the sweep worker.
- The read-only `hewad-bsc-sweep-preflight` function checks that the configured signer actually contains private key material and that its public extended key exactly matches the configured XPUB; it re-derives every saved address at its stored index, confirms BSC chain ID 56 and token decimals, and reads USDT/BNB balances. It has no transaction-signing or transfer code. Its Keccak import intentionally matches the existing deposit-address function's `@noble/hashes/sha3` import.

## Required sweep worker behavior before activation
1. Authenticate scheduled invocation with a dedicated secret; never accept a user JWT as authority to sweep.
2. Re-check chain ID 56 and the exact BEP20 USDT contract `0x55d398326f99059ff775485246999027b3197955`.
3. Require 15 confirmations and re-check token balance immediately before signing.
4. Process each address under a database-backed lease/lock. Persist a unique sweep intent before broadcasting; make retries idempotent by deposit address, token, amount and transaction hash.
5. Use explicit nonce management and gas estimation; cap gas price and gas limit. Do not assume USDT can pay gas.
6. Gas policy must be chosen and funded deliberately. Preferred initial policy: manual BNB top-up from the treasury to a deposit address only when a confirmed USDT balance is present, with a strict per-address cap and an auditable funding transaction. A later gas-station/relayer can replace this only after separate review.
7. Send the confirmed USDT balance (minus any explicitly defined dust reserve; do not silently skim) to the configured treasury address. Treasury currently supplied by the owner: `0x8e635320b39f939e26d9e559ebf024e5d40d4888`.
8. Record funding tx hash, sweep tx hash, amount, gas used, gas price, nonce, block number, receipt status, retries and timestamps.
9. Mark complete only after a successful on-chain receipt. On failure, preserve the user's credited ledger entry and leave funds recoverable at the deposit address; retry safely without double-sending.
10. Alert on low treasury BNB, stuck transactions, signer mismatch, unknown deposit addresses and any token/chain mismatch.

## Release gates
- Never replace the production XPUB or alter old deposit addresses as part of this change.
- Never deploy an active sweeper before signer match, address-by-address validation, gas funding controls, and a test on a separately funded test address.
- Do not broadcast a real transfer without the owner's separate confirmation of the exact amount and destination.
- Production website deployment/merge remains a separate approval step.


## Staged sweep ledger (feature branch only)

A new migration, `20261130120000_bsc_usdt_sweep_queue.sql`, adds a durable `bsc_usdt_sweep_jobs` ledger and service-role-only claim/record/finish RPCs. Crediting a confirmed deposit and creating its sweep job happen in the same database transaction. Existing credited events are backfilled once using a unique event key. The migration is not applied to production.

Important safety behavior:
- Jobs are idempotent by unique `deposit_event_id`.
- Workers lease one ready job using `FOR UPDATE SKIP LOCKED`.
- An expired lease is intentionally not auto-reclaimed. A worker could have broadcast immediately before crashing; that ambiguous case must be reconciled on-chain before another signing attempt.
- The ledger tracks nonce, gas limit, gas price, transaction hash, receipt block, retries, and manual-review state.
- No private key, raw signed transaction, or seed material is stored in the database.
- The queue is bookkeeping only; it does not fund BNB, sign transactions, or broadcast transfers.


## Guarded worker implementation (not deployed)

The feature branch now includes `supabase/functions/hewad-bsc-sweep-worker/index.ts`. It is fail-closed:
- Requires a dedicated request secret and `BSC_SWEEP_ENABLED=true`; otherwise it returns DISABLED without claiming a job.
- Verifies the claimed queue row against its original credited event (chain 56, correct BEP20 USDT contract, 15+ confirmations, matching user/address/amount).
- Requires the signer XPRV's public extended key to match the configured XPUB, derives the exact saved child index, and checks the resulting address twice.
- Sends only to the fixed treasury address in code. It checks token decimals, on-chain USDT balance, current BNB gas price cap, estimated gas cap, and a required post-gas BNB reserve.
- Records transaction hash, nonce, gas limit, and gas price before waiting for 15 confirmations. Any ambiguous broadcast remains submitted/manual reconciliation; it is never automatically re-sent.
- If the deposit address lacks enough BNB, the job goes to manual review. This worker does not fund gas wallets.

**Important remaining operational dependency:** the treasury address has no signer configured in this system, and no treasury private key has been provided (nor should it be sent in chat). Therefore gas top-ups to deposit addresses must initially be performed manually from the treasury under an approved capped procedure. The sweep worker only spends BNB already present at each deposit address. Automated gas top-up is a separate transaction path and is not enabled.

Required Edge Function secrets (must be set securely in Supabase, never in GitHub or browser code):
- `BSC_SWEEP_WORKER_SECRET` — random request gate for the worker.
- `BSC_DEPOSIT_XPRV` — only after confirming it exactly matches the existing XPUB and securely backing it up.
- `BSC_SWEEP_ENABLED` — leave `false` until signer, gas policy, queue migration, and test transfer are validated.
- `BSC_SWEEP_MAX_GAS_PRICE_GWEI`, `BSC_SWEEP_MAX_GAS_LIMIT`, `BSC_SWEEP_MIN_BNB_RESERVE` — explicit transaction caps.
- Existing `BSC_RPC_URL`, `BSC_DEPOSIT_XPUB` are reused without replacement.

The queue migration, preflight, and worker remain on this feature branch only. None are deployed or applied to production.
