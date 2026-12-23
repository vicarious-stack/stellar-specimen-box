# Specimen Box: gate ledger

A new small build, 2026-12-23, after the source of an earlier build was lost. The owner approved one Testnet-only burner key, Friendbot funding and Testnet transactions, an MIT license, and a new public repository holding only the app, proof and submission documents. Mainnet, real funds, KYC and any DoraHacks action were not approved.

| Gate | Tier | Tool | Status and evidence |
|---|---|---|---|
| Burner key (Testnet only) | A | Stellar CLI 30.0.1, OS secure store | done: alias `full-orbit-specimen`, public key `GBPIN6GVXEQQX2RS2IAH5GVUHNKGKGVESS4AFXEVFBK32QHCBJWSFXUR`. No secret in the repository. |
| Friendbot funding | A | `stellar keys fund` | done: funded on Testnet |
| Testnet transactions | A | `scripts/send-testnet-proof.ts`, signed by `stellar tx sign` | done: ledgers 6403143, 6403145, 6403146; re-checked by `npm run verify:testnet` |
| MIT license | A | file | done: `LICENSE` |
| Tests and build | A | `npm run check`, `npm run build` | done: 10 tests pass |
| Scan for secrets and personal data | A | `git log --all -p` pattern scan of the fresh history | done before publishing: no secret keys, tokens, private keys, email addresses or local paths |
| Public repository | A | `gh repo create` | approved: `vicarious-stack/stellar-specimen-box`, fresh history |
| Demo video | B | none | not made (optional) |
| DoraHacks sign-in, form, Submit | C | none | not approved; left to the entrant. Draft: [`submission-draft.md`](submission-draft.md) |
| Mainnet, real funds, KYC | C | none | not approved, not performed |
