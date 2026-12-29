const assert = require('node:assert/strict');
const { test } = require('node:test');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const sourceLoader = require('./helpers/load-source.cjs');

function render(state) {
  const load = sourceLoader({
    './hooks/useTransactions': {
      useTransactions: () => ({
        transactions: [], results: [], query: '', onSearch() {},
        status: null, type: null, setStatus() {}, setType() {}, clearAll() {},
        loading: false, error: null, ...state,
      }),
    },
  });
  return renderToStaticMarkup(React.createElement(load('src/App.tsx').default));
}

test('loading announces progress without zero balances, a count or no-match claims', () => {
  const html = render({ loading: true });
  assert.match(html, /role="status"[^>]*>Loading transactions/);
  assert.match(html, /aria-busy="true"/);
  assert.doesNotMatch(html, /\$0\.00|0 shown|No transactions match/);
});

test('an error offers reload without presenting an empty account', () => {
  const html = render({ error: 'Unable to load transactions.' });
  assert.match(html, /role="alert"/);
  assert.match(html, /Unable to load transactions/);
  assert.match(html, /<button[^>]*>Reload<\/button>/);
  assert.doesNotMatch(html, /\$0\.00|0 shown|No transactions match/);
});

test('a successful empty account shows zero balances and an account-empty message', () => {
  const html = render({});
  assert.equal([...html.matchAll(/\$0\.00/g)].length, 2);
  assert.match(html, /No transactions yet/);
  assert.doesNotMatch(html, /Loading transactions|role="alert"/);
});
