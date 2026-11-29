# HEWAD COIN BSC USDT deposits

## Current implementation scope

- BNB Smart Chain mainnet only (chain ID 56).
- Accepts the configured Binance-Peg USDT BEP-20 contract only:
  `0x55d398326f99059ff775485246999027B3197955`.
- Each authenticated, active, KYC-approved member receives one unique deterministic address.
- Address derivation uses an account-level public extended key at:
  `m/44'/60'/0'/0`, then derives child index `0, 1, 2, ...`.
- The watcher scans incoming ERC-20 Transfer logs, waits for confirmations, and credits each event once using the unique key `chain_id + tx_hash + log_index`.
- The USD wallet balance is expanded to eight decimal places to match existing financial RPC rounding and transaction-ledger precision. Exact on-chain amounts remain recorded to 18 decimals; sub-8-decimal dust is recorded separately and held for review if the credit rounds to zero.
- The scheduled worker uses an HMAC signature generated from a secret stored in Supabase Vault. The raw worker secret is not placed in pg_net request headers.

## Required Edge Function secret

- `BSC_RPC_URL`: already configured in the current Supabase project.
- `BSC_DEPOSIT_XPUB`: the public extended key for the exact derivation path above.

The xpub must be public-only (starts with `xpub`) and must not be an extended private key (`xprv`). Never add a mnemonic, seed phrase, private key, or xprv to the function secrets or repository.

## Key generation

Generate a brand-new 24-word BIP39 phrase using a trusted standalone offline tool while the device is disconnected from the internet. Write the phrase on paper and keep it offline. Set the BIP32 derivation path to `m/44'/60'/0'/0`, then copy only the **BIP32 Extended Public Key** into the Supabase Edge Function secret named `BSC_DEPOSIT_XPUB`.

Do not reuse a wallet whose private key has ever been shared.

## Custody limitation

This first release derives addresses and automatically credits the internal USD ledger. It does not sign or sweep USDT from member deposit addresses into a treasury wallet. The owner must retain the offline recovery phrase and handle consolidation through a separately reviewed custody/sweeping process. Do not describe the feature as automatic treasury sweeping.

## Deployment order

1. Review and apply the SQL migration.
2. Add `BSC_DEPOSIT_XPUB` to Supabase Edge Function secrets.
3. Deploy `bsc-usdt-deposit` with JWT verification disabled at the gateway; the function validates member JWTs itself and verifies scheduled scanner calls with HMAC.
4. Confirm the Vault secret and Cron job are created by the migration.
5. Test with a small real BSC USDT transfer to a test account before enabling public deposits.
