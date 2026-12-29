const assert = require('node:assert/strict');
const { test } = require('node:test');
const harness = require('./helpers/transactions-harness.cjs');
const { seedTransactions } = require('./helpers/load-source.cjs')()('src/data/seed.ts');
const ids = (view) => view.results.map((row) => row.id);

function search(app, term) {
  // Isolate the loading race from the previous-query defect fixed in another PR.
  // The second edit has the same normalized term under either implementation.
  app.search(term);
  app.search(`${term} `);
}

test('an already debounced search filters transactions when the API resolves', async () => {
  const app = harness();
  search(app, 'UNITED');
  app.advance(250);
  assert.deepEqual(ids(app.view), []);
  await app.loaded(seedTransactions);
  assert.deepEqual(ids(app.view), ['txn_1005', 'txn_1004']);
  assert.equal(app.view.transactions.length, 25);
  assert.equal(app.view.query.trim(), 'UNITED');
});

test('a search timer started before loading uses the newly loaded transactions', async () => {
  const app = harness();
  search(app, 'BLUE BOTTLE');
  app.advance(100);
  await app.loaded(seedTransactions);
  app.advance(150);
  assert.deepEqual(ids(app.view), ['txn_1022', 'txn_1002']);
});

test('a no-match search stays empty when the API resolves', async () => {
  const app = harness();
  search(app, 'no such merchant');
  app.advance(250);
  await app.loaded(seedTransactions);
  assert.deepEqual(ids(app.view), []);
  assert.equal(app.view.transactions.length, 25);
});

test('loading without a search returns all transactions', async () => {
  const app = harness();
  await app.loaded(seedTransactions);
  assert.deepEqual(ids(app.view), seedTransactions.map((row) => row.id));
});
