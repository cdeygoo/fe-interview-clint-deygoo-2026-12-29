const assert = require('node:assert/strict');
const { test } = require('node:test');
const harness = require('./helpers/transactions-harness.cjs');
const { seedTransactions } = require('./helpers/load-source.cjs')()('src/data/seed.ts');
const ids = (view) => view.results.map((row) => row.id);

test('uses the current query after 250 ms, including case and whitespace normalization', async () => {
  const app = harness();
  await app.loaded(seedTransactions);
  app.search('  uNiTeD  ');
  assert.equal(app.view.query, '  uNiTeD  ');
  app.advance(249);
  assert.equal(app.view.results.length, 25);
  app.advance(1);
  assert.deepEqual(ids(app.view), ['txn_1005', 'txn_1004']);
  assert.equal(app.view.transactions.length, 25);
});

test('clearing restores all rows and an unmatched query returns no rows', async () => {
  const app = harness();
  await app.loaded(seedTransactions);
  app.search('UNITED');
  app.advance(250);
  app.search('');
  app.advance(250);
  assert.deepEqual(ids(app.view), seedTransactions.map((row) => row.id));
  app.search('no such merchant');
  app.advance(250);
  assert.deepEqual(ids(app.view), []);
});

test('rapid edits debounce to the latest input', async () => {
  const app = harness();
  await app.loaded(seedTransactions);
  app.search('UNITED');
  app.advance(200);
  app.search('BLUE BOTTLE');
  app.advance(249);
  assert.equal(app.view.results.length, 25);
  app.advance(1);
  assert.deepEqual(ids(app.view), ['txn_1022', 'txn_1002']);
});
