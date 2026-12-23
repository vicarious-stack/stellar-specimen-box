/** Offline checks over the committed proof file: no network, no keys. */
import assert from 'node:assert/strict';
import { Keypair, Networks, Transaction, TransactionBuilder } from '@stellar/stellar-sdk';
import type { OperationRecord } from '../src/layouts.ts';

export interface Proof {
  network: string;
  horizon: string;
  account: string;
  destination: string;
  transactions: { hash: string; ledger: number; createdAt: string; envelopeXdr: string }[];
  records: OperationRecord[];
}

const horizonType = (sdkType: string) => sdkType.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

/**
 * Each envelope must hash to its stated transaction hash, be signed by the
 * project account, and contain the operations the saved records describe.
 */
export function checkProofOffline(proof: Proof): void {
  assert.equal(proof.network, Networks.TESTNET, 'proof is not for Testnet');
  assert.ok(proof.transactions.length > 0, 'proof lists no transactions');
  const signer = Keypair.fromPublicKey(proof.account);
  let matched = 0;

  for (const saved of proof.transactions) {
    const tx = TransactionBuilder.fromXDR(saved.envelopeXdr, Networks.TESTNET);
    assert.ok(tx instanceof Transaction, `${saved.hash}: unexpected envelope kind`);
    assert.equal(Buffer.from(tx.hash()).toString('hex'), saved.hash, `${saved.hash}: envelope hash differs`);
    assert.equal(tx.source, proof.account, `${saved.hash}: wrong source account`);
    assert.ok(
      tx.signatures.some((s) => signer.verify(tx.hash(), s.signature)),
      `${saved.hash}: not signed by ${proof.account}`,
    );

    const records = proof.records.filter((record) => record['transaction_hash'] === saved.hash);
    assert.deepEqual(
      records.map((record) => record.type),
      tx.operations.map((operation) => horizonType(operation.type)),
      `${saved.hash}: saved records do not match the signed operations`,
    );
    matched += records.length;
  }
  assert.equal(matched, proof.records.length, 'some saved records belong to no listed transaction');
}
