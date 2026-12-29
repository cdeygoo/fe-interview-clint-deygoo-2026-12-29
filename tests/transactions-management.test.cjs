const assert = require('node:assert/strict');
const { test } = require('node:test');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const load = require('./helpers/load-source.cjs')();
const { parseTransactionDraft } = load('src/lib/transactions.ts');
const { AccountSummary } = load('src/components/AccountSummary.tsx');
const harness = require('./helpers/transactions-harness.cjs');
const { seedTransactions } = load('src/data/seed.ts');
const draft = (changes = {}) => ({ description: 'Manual purchase', amount: '25.00', direction: 'debit',
  status: 'pending', type: 'purchase', merchantCategory: 'shopping', createdAt: '2026-06-09T12:00', ...changes });
const totals = (rows) => [...renderToStaticMarkup(React.createElement(AccountSummary, { transactions: rows }))
  .matchAll(/class="summary-value">([^<]+)/g)].map((match) => match[1]);

test('whole decimal USD input becomes exact signed cents; invalid and ambiguous values are rejected', () => {
  assert.equal(parseTransactionDraft(draft({ amount: '0.29' })).amountCents, -29);
  assert.equal(parseTransactionDraft(draft({ amount: '1234.56', direction: 'credit' })).amountCents, 123456);
  for (const amount of ['', ' ', '0', '-25', '$1,234.56', '12abc', '1.234', 'Infinity', 'NaN', '1e3', '99999999999999999']) {
    assert.throws(() => parseTransactionDraft(draft({ amount })), undefined, amount);
  }
  for (const changes of [{ description: '  ' }, { status: 'settled' }, { type: 'other' },
    { merchantCategory: '' }, { direction: 'other' }, { createdAt: 'bad' }, { createdAt: '2026-02-30T12:00' }]) {
    assert.throws(() => parseTransactionDraft(draft(changes)));
  }
});

test('create, post, and delete preserve filters, IDs, counts, order, and account-wide totals', async () => {
  const app = harness();
  await app.loaded(seedTransactions);
  app.search('manual');
  app.advance(250);
  app.act((view) => { view.setStatus('pending'); view.setType('purchase'); });
  let id;
  app.act((view) => { id = view.createTransaction(parseTransactionDraft(draft())); });
  assert.equal(app.view.transactions.length, 26);
  assert.deepEqual(app.view.results.map((t) => t.id), [id]);
  assert.equal(app.view.transactions[0].id, id);
  assert.deepEqual(totals(app.view.transactions), ['$642.39', '$99.84']);
  app.act((view) => view.updateTransaction(id, parseTransactionDraft(draft({ status: 'posted' }))));
  assert.equal(app.view.results.length, 0);
  assert.equal(app.view.status, 'pending');
  assert.equal(app.view.query, 'manual');
  assert.deepEqual(totals(app.view.transactions), ['$617.39', '$74.84']);
  app.act((view) => view.setStatus('posted'));
  assert.deepEqual(app.view.results.map((t) => t.id), [id]);
  app.act((view) => view.deleteTransaction(id));
  assert.equal(app.view.transactions.length, 25);
  assert.deepEqual(totals(app.view.transactions), ['$642.39', '$74.84']);
  assert.equal(app.view.results.length, 0);
  assert.deepEqual(seedTransactions.map((t) => t.id), app.view.transactions.map((t) => t.id));
});

test('batched creates retain both records; editing reorders without changing ID or mutating seeds', async () => {
  const app = harness();
  await app.loaded(seedTransactions);
  const before = JSON.stringify(seedTransactions);
  let first, second;
  app.act((view) => {
    first = view.createTransaction(parseTransactionDraft(draft()));
    second = view.createTransaction(parseTransactionDraft(draft({ description: 'Second' })));
  });
  assert.notEqual(first, second);
  assert.equal(app.view.transactions.length, 27);
  app.act((view) => view.updateTransaction(first, parseTransactionDraft(draft({ createdAt: '2020-01-01T12:00', direction: 'credit', status: 'declined' }))));
  assert.equal(app.view.transactions.at(-1).id, first);
  assert.equal(app.view.transactions.at(-1).amountCents, 2500);
  assert.deepEqual(totals(app.view.transactions), ['$642.39', '$99.84']);
  assert.equal(JSON.stringify(seedTransactions), before);
});

test('saving during a queued search uses the current query and cancels the stale timer', async () => {
  const app = harness();
  await app.loaded(seedTransactions);
  app.search('manual');
  app.act((view) => view.createTransaction(parseTransactionDraft(draft())));
  assert.equal(app.view.results.length, 1);
  assert.equal(app.pendingTimers, 0);
  app.advance(500);
  assert.equal(app.view.results.length, 1);
  const id = app.view.results[0].id;
  app.act((view) => view.updateTransaction(id, parseTransactionDraft(draft({ description: 'Other',
    amount: '100.01', direction: 'credit', type: 'refund', status: 'posted' }))));
  assert.equal(app.view.results.length, 0);
  assert.deepEqual(totals(app.view.transactions), ['$742.40', '$74.84']);
  app.act((view) => view.clearAll());
  assert.equal(app.view.results.find((t) => t.id === id).type, 'refund');
});
