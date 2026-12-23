/**
 * Maintainer script: send this project's own Testnet operations and save them.
 * Judges do not need it; `npm run verify:testnet` needs no key.
 *
 *   stellar keys generate full-orbit-specimen --network testnet --secure-store
 *   stellar keys fund full-orbit-specimen --network testnet
 *   node scripts/send-testnet-proof.ts
 *
 * The secret key stays in the Stellar CLI's secure store: this script builds an
 * unsigned envelope and asks `stellar tx sign` for the signature.
 * STELLAR_CLI overrides the CLI path; STELLAR_KEY overrides the key alias.
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  Account,
  Asset,
  BASE_FEE,
  Claimant,
  Horizon,
  Keypair,
  MuxedAccount,
  Networks,
  Operation,
  TransactionBuilder,
  xdr,
} from '@stellar/stellar-sdk';
import { HORIZON } from '../src/layouts.ts';
import { formatWithRecords, horizonJson, withoutLinks } from './horizon.ts';

const cli = process.env['STELLAR_CLI'] ?? 'stellar';
const alias = process.env['STELLAR_KEY'] ?? 'full-orbit-specimen';
const stellar = (args: string[], input?: string) => execFileSync(cli, args, { encoding: 'utf8', input }).trim();

const account = stellar(['keys', 'public-key', alias]);
// Receive-only: the secret is never kept, so this account can sign nothing.
const destination = Keypair.random().publicKey();
const muxed = (address: string, id: string) => new MuxedAccount(new Account(address, '0'), id).accountId();

const own = new Asset('SPEC', account);
const fromDestination = new Asset('TRUSTME', destination);

const batches: xdr.Operation[][] = [
  [
    Operation.createAccount({ destination, startingBalance: '20' }),
    Operation.payment({ destination, asset: Asset.native(), amount: '1.5' }),
    Operation.payment({ destination: muxed(destination, '42'), asset: Asset.native(), amount: '2.25' }),
  ],
  [
    Operation.payment({ destination: account, asset: own, amount: '10' }),
    Operation.payment({ destination: muxed(account, '7'), asset: own, amount: '5' }),
  ],
  [
    Operation.changeTrust({ asset: fromDestination, limit: '1000' }),
    Operation.manageData({ name: 'specimen-box', value: 'layout-proof' }),
    Operation.bumpSequence({ bumpTo: '0' }),
    Operation.setOptions({ masterWeight: 1 }),
    Operation.createClaimableBalance({ asset: own, amount: '3', claimants: [new Claimant(destination)] }),
    Operation.manageSellOffer({ selling: own, buying: Asset.native(), amount: '4', price: '2' }),
  ],
];

const server = new Horizon.Server(HORIZON);
const transactions = [];
const records = [];

for (const operations of batches) {
  const builder = new TransactionBuilder(await server.loadAccount(account), {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  });
  for (const operation of operations) builder.addOperation(operation);
  const unsigned = builder.setTimeout(120).build().toXDR();
  const signed = stellar(['tx', 'sign', '--sign-with-key', alias, '--network', 'testnet'], unsigned);
  const result = await server.submitTransaction(TransactionBuilder.fromXDR(signed, Networks.TESTNET));

  const transaction = await horizonJson(`/transactions/${result.hash}`);
  const page = await horizonJson(`/transactions/${result.hash}/operations?order=asc&limit=200`);
  transactions.push({
    hash: transaction.hash,
    ledger: transaction.ledger,
    createdAt: transaction.created_at,
    envelopeXdr: transaction.envelope_xdr,
  });
  records.push(...page._embedded.records.map(withoutLinks));
  console.log(`ledger ${transaction.ledger}  ${transaction.hash}`);
}

const output = fileURLToPath(new URL('../data/project-proof.json', import.meta.url));
writeFileSync(
  output,
  formatWithRecords(
    { network: Networks.TESTNET, horizon: HORIZON, account, destination, sentAt: new Date().toISOString(), transactions },
    records,
  ),
);
console.log(`Saved ${records.length} operations to ${output}`);
