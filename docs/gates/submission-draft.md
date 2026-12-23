# Specimen Box: submission draft

Ready to paste into DoraHacks. **Not filed.** Signing in, filling the form and pressing Submit are left to the entrant.

**Name**
Specimen Box

**One-liner**
Find the Stellar record shapes your importer has never seen: one witness per observed operation layout, not just one per type.

**Repository**
https://github.com/vicarious-stack/stellar-specimen-box

**Track**
Open pool (developer tooling)

**Description**
Developers who parse Horizon operations often test with one record per operation type. Records of the same type can carry different fields: a native payment has no asset code, and a muxed recipient adds two fields. Specimen Box groups saved Testnet operations by type and by which fields are present, and gives a source-linked record for every group, as a web page, a command line tool and JSON test fixtures.

On a pinned page of 200 public Testnet operations it finds 13 operation types and 18 field layouts, so one record per type would miss 5. Payments alone have 4 layouts. The project's own Testnet transactions reproduce all four payment layouts.

**Who it is for**
Maintainers of Stellar indexers, accounting exports and importers.

**Tech stack**
Strict TypeScript, Vite, Node.js, Horizon. Stellar JavaScript SDK 17.4.0 for the proof scripts.

**On-chain evidence (Stellar Testnet)**
Account GBPIN6GVXEQQX2RS2IAH5GVUHNKGKGVESS4AFXEVFBK32QHCBJWSFXUR
- 1dfca76e1c68bbd9f660b0a213ec3c214d8295778bf554753654471b34f5579d (ledger 6403143)
- f1823cdfe0f509ce274c8e6a4701c13268e10a127cb84c9f5a4a84291c86aa4a (ledger 6403145)
- 48e0d96b413b156c4e3aee8435600e760e960c3072b6bd8f2c7744b1fa69ba67 (ledger 6403146)

No smart contract is deployed: the project reads classic and Soroban operation records.

**How to run**
Node.js 22.18 or later, no environment variables.
```
npm ci
npm run dev
```
Then open http://127.0.0.1:5173. Re-check the transactions with `npm run verify:testnet`.

**What is unfinished or limited**
Layouts compare top-level field names only. Counts describe the saved records, not all of Stellar. The public page holds other people's operations and is analysis input, not project evidence. This is a new small build of an idea whose earlier source was lost.

**Demo video**
None (optional for this event).

**Before filing, the entrant confirms**
Eligibility under the official rules, the team and payee details, and the live DoraHacks deadline (captured as 2026-12-29 20:00 UTC).
