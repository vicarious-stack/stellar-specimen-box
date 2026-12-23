# Specimen Box

One witness for every observed Stellar operation layout, not just one per operation type.

If you write an indexer, a bookkeeping export or any importer of Horizon operations, a natural first test set is one record per operation type. Records of the same type do not all have the same fields. A native payment has no `asset_code`; a payment to a muxed address adds `to_muxed` and `to_muxed_id`. Specimen Box groups saved Testnet operations by type **and** by the set of fields present, and gives you a source-linked record for each group.

On the pinned page of 200 public Testnet operations: **13 operation types, 18 field layouts**. Testing one record per type would miss 5 layouts. Payments alone have 4.

## Who it is for

Developers who parse Stellar operation records and want test fixtures that cover the shapes their code will actually receive.

## How to run

Node.js 22.18 or later. No account, key or environment variable is needed.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5173. The page reads saved records from [`data/`](data/), so it works without Stellar being reachable. Switch between the pinned public page and this project's own transactions.

The command line needs no install step:

```sh
node src/cli.ts                                  # counts by type and layout
node src/cli.ts witnesses --type payment         # one linked record per payment layout
node src/cli.ts witnesses --json                 # all witnesses, as JSON fixtures
node src/cli.ts --page data/project-proof.json   # this project's own transactions
node src/cli.ts --page your-horizon-page.json    # any saved Horizon operations page
```

Checks:

```sh
npm run check            # TypeScript and 10 tests, offline
npm run build            # production build of the web page
npm run verify:testnet   # re-check the Testnet proof against Horizon
```

## Testnet proof

Three transactions sent by this project from its own Testnet-only account [`GBPIN6GV…SFXUR`](https://stellar.expert/explorer/testnet/account/GBPIN6GVXEQQX2RS2IAH5GVUHNKGKGVESS4AFXEVFBK32QHCBJWSFXUR), 11 operations of 8 types in 11 layouts, including all four payment layouts seen on the public page (native or issued asset, plain or muxed recipient).

| Ledger | Operations | Transaction |
|---|---|---|
| 6403143 | create account, native payment, native payment to a muxed address | [`1dfca76e…5579d`](https://stellar.expert/explorer/testnet/tx/1dfca76e1c68bbd9f660b0a213ec3c214d8295778bf554753654471b34f5579d) |
| 6403145 | issued-asset payment, issued-asset payment to a muxed address | [`f1823cdf…6aa4a`](https://stellar.expert/explorer/testnet/tx/f1823cdfe0f509ce274c8e6a4701c13268e10a127cb84c9f5a4a84291c86aa4a) |
| 6403146 | change trust, manage data, bump sequence, set options, claimable balance, sell offer | [`48e0d96b…9ba67`](https://stellar.expert/explorer/testnet/tx/48e0d96b413b156c4e3aee8435600e760e960c3072b6bd8f2c7744b1fa69ba67) |

`npm run verify:testnet` checks that each saved envelope hashes to its transaction hash and is signed by that account, then compares ledger, envelope and every operation field with what Horizon serves now. It exits 0 when everything matches, 1 on a disagreement and 2 if Horizon cannot answer. Testnet is reset from time to time; after a reset the links stop resolving, and `node scripts/verify-testnet-proof.ts --offline` still checks the signatures over the saved envelopes (which shows who signed them, not that they were included in a ledger).

## The two data sets

- [`data/public-page.json`](data/public-page.json): 200 successful operations by **other people** on Testnet, ledgers closed 2026-12-23 15:18:38–15:18:53 UTC, pinned by paging cursor. It was chosen from recent pages for its variety. It is input for analysis, not evidence of this project's activity. `npm run capture` reads the same page again.
- [`data/project-proof.json`](data/project-proof.json): the project's own three transactions. The issued-asset payments are the issuing account paying itself, and the other account involved is receive-only (its secret was never kept). They exist to produce real record shapes.

Records are stored as Horizon served them, minus `_links`.

## Limits

- A layout is the set of **top-level field names**. Value types, nested structure and values such as `asset_type` are not compared.
- Counts describe the saved records only. Other layouts exist on Stellar that neither data set contains.
- A witness is the first record on the page with that layout, not a chosen "typical" one.
- The web page has no automated browser test; it was checked by hand at desktop and phone widths.
- Testnet only. Nothing here reads or writes Mainnet.

## About this build

This is a **new, small build** written on 2026-12-23 for Stellar Hacks: Full Orbit, with AI assistance. The idea was worked out in an earlier build whose source code was lost. None of that build's tests, audits, timings or counts apply to this code, and this repository starts with a fresh history.

## License

[MIT](LICENSE)
