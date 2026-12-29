const assert = require('node:assert/strict');
const { test } = require('node:test');
const harness = require('./helpers/transactions-harness.cjs');
const { seedTransactions } = require('./helpers/load-source.cjs')()('src/data/seed.ts');
const ids = (app) => app.view.results.map((row) => row.id);

test('status and type apply immediately and intersect with normalized description search', async () => {
  const app = harness();
  await app.loaded(seedTransactions);
  app.search('  uNiTeD  ');
  app.advance(250);
  assert.deepEqual(ids(app), ['txn_1005', 'txn_1004']);
  app.act((view) => view.setStatus('posted'));
  assert.deepEqual(ids(app), ['txn_1005', 'txn_1004']);
  app.act((view) => view.setType('refund'));
  assert.deepEqual(ids(app), ['txn_1005']);
  assert.equal(app.view.results[0].amountCents, 45230);
  app.act((view) => view.setStatus('pending'));
  assert.deepEqual(ids(app), []);
  assert.deepEqual(app.view.transactions, seedTransactions);
});

test('all statuses and types retain stable identities and source ordering', async () => {
  const app = harness();
  await app.loaded(seedTransactions);
  for (const [status, count] of [['posted', 21], ['pending', 3], ['declined', 1]]) {
    app.act((view) => view.setStatus(status));
    assert.equal(app.view.results.length, count);
    assert.ok(app.view.results.every((row) => row.status === status));
  }
  assert.deepEqual(ids(app), ['txn_1019']);
  app.act((view) => view.setStatus(null));
  for (const [type, count] of [['purchase', 17], ['refund', 1], ['transfer', 5], ['fee', 1], ['interest', 1]]) {
    app.act((view) => view.setType(type));
    assert.equal(app.view.results.length, count);
    assert.ok(app.view.results.every((row) => row.type === type));
    assert.deepEqual(app.view.results, seedTransactions.filter((row) => row.type === type));
    assert.ok(app.view.results.every((row) => seedTransactions.includes(row)));
  }
  app.act((view) => view.setType(null));
  assert.deepEqual(ids(app), seedTransactions.map((row) => row.id));
});

test('filters survive API arrival before and after the search debounce fires', async () => {
  for (const elapsed of [100, 250]) {
    const app = harness();
    app.search('blue bottle');
    app.act((view) => { view.setStatus('pending'); view.setType('purchase'); });
    app.advance(elapsed);
    await app.loaded(seedTransactions);
    app.advance(250 - elapsed);
    assert.deepEqual(ids(app), ['txn_1022']);
    assert.equal(app.view.transactions.length, 25);
  }
});

test('changing filters during a pending search keeps the latest filter values', async () => {
  const app = harness();
  await app.loaded(seedTransactions);
  app.search('blue bottle');
  app.advance(100);
  app.act((view) => view.setStatus('posted'));
  app.act((view) => view.setType('refund'));
  app.advance(150);
  assert.deepEqual(ids(app), []);
  app.act((view) => view.setType('purchase'));
  assert.deepEqual(ids(app), ['txn_1002']);
});

test('clear all resets immediately and cancels a queued search', async () => {
  const app = harness();
  await app.loaded(seedTransactions);
  app.act((view) => { view.setStatus('posted'); view.setType('refund'); });
  app.search('united');
  app.advance(250);
  app.search('blue bottle');
  app.advance(100);
  app.act((view) => view.clearAll());
  assert.equal(app.view.query, '');
  assert.equal(app.view.status, null);
  assert.equal(app.view.type, null);
  assert.equal(app.view.results.length, 25);
  app.advance(1000);
  assert.equal(app.view.results.length, 25);
  app.search('blue bottle');
  app.advance(250);
  assert.deepEqual(ids(app), ['txn_1022', 'txn_1002']);
});

test('loading, an empty account, and failed loading are distinguishable', async () => {
  const empty = harness();
  assert.equal(empty.view.loading, true);
  await empty.loaded([]);
  assert.equal(empty.view.loading, false);
  assert.equal(empty.view.error, null);
  assert.deepEqual(ids(empty), []);
  const failed = harness();
  await failed.failed();
  assert.equal(failed.view.loading, false);
  assert.equal(typeof failed.view.error, 'string');
});

test('clearing only search retains the selected filters', async () => {
  const app = harness();
  await app.loaded(seedTransactions);
  app.act((view) => { view.setStatus('posted'); view.setType('refund'); });
  app.search('missing merchant');
  app.advance(250);
  assert.deepEqual(ids(app), []);
  app.search('');
  app.advance(250);
  assert.deepEqual(ids(app), ['txn_1005']);
  assert.equal(app.view.status, 'posted');
  assert.equal(app.view.type, 'refund');
});

test('unmount cancels the pending debounce timer', () => {
  const app = harness();
  app.search('united');
  assert.equal(app.pendingTimers, 1);
  app.unmount();
  assert.equal(app.pendingTimers, 0);
});
