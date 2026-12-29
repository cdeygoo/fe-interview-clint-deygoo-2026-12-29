const assert = require('node:assert/strict');
const { test } = require('node:test');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const load = require('./helpers/load-source.cjs')();
const { AccountSummary } = load('src/components/AccountSummary.tsx');
const { seedTransactions } = load('src/data/seed.ts');

function amounts(transactions) {
  const html = renderToStaticMarkup(React.createElement(AccountSummary, { transactions }));
  return [...html.matchAll(/class="summary-value">([^<]+)/g)].map((match) => match[1]);
}

test('a posted debit reduces the balance', () => {
  assert.deepEqual(amounts([{ status: 'posted', amountCents: -100 }]), ['-$1.00', '$0.00']);
});

test('posted purchases and refunds cancel; pending holds and declined charges stay separate', () => {
  assert.deepEqual(amounts([
    { status: 'posted', amountCents: -45230 },
    { status: 'posted', amountCents: 45230 },
    { status: 'pending', amountCents: -7484 },
    { status: 'pending', amountCents: 1000 },
    { status: 'declined', amountCents: -89999 },
  ]), ['$0.00', '$74.84']);
});

test('seed summary agrees with independently calculated signed totals', () => {
  assert.deepEqual(amounts(seedTransactions), ['$642.39', '$74.84']);
});

test('an empty account displays zero amounts', () => {
  assert.deepEqual(amounts([]), ['$0.00', '$0.00']);
});
