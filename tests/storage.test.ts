import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RecapBuilder } from '../src/data/model';
import { decodeSavedRecap } from '../src/data/storage';

function fixture() {
  const builder = new RecapBuilder();
  builder.add('postLikes', Date.UTC(2025, 4, 10), 'sample.account');
  builder.recap.sources.postLikes = 'read';
  const recap = builder.finish();
  const { topAccounts: _names, ...stats } = recap.years[2025];
  return { version: 1, years: { 2025: stats }, sources: recap.sources };
}

test('restores aggregate counts without reintroducing account rankings', () => {
  const restored = decodeSavedRecap(JSON.stringify(fixture()));
  assert.equal(restored?.years[2025].totals.postLikes?.count, 1);
  assert.equal(restored?.sources.postLikes, 'read');
  assert.deepEqual(restored?.years[2025].topAccounts, []);
});

test('ignores malformed versions, out-of-range data and unexpected stored fields', () => {
  assert.equal(decodeSavedRecap('not JSON'), undefined);
  assert.equal(decodeSavedRecap(JSON.stringify({ ...fixture(), version: 2 })), undefined);

  const invalidDate = fixture();
  invalidDate.years[2025].totals.postLikes!.last = Date.UTC(2026, 0, 1);
  assert.equal(decodeSavedRecap(JSON.stringify(invalidDate)), undefined);

  const { years, ...saved } = fixture();
  const withNames = { ...saved, years: { 2025: { ...years[2025], topAccounts: ['sample.account'] } } };
  assert.equal(decodeSavedRecap(JSON.stringify(withNames)), undefined);
});
