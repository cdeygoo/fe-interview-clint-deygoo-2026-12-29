const assert = require('node:assert/strict');
const { test } = require('node:test');
const harness = require('./helpers/transactions-harness.cjs');

test('request starts loading and a successful empty account finishes without an error', async () => {
  const app = harness();
  assert.equal(app.view.loading, true);
  assert.equal(app.view.error, null);
  await app.loaded([]);
  assert.equal(app.view.loading, false);
  assert.equal(app.view.error, null);
  assert.deepEqual(app.view.transactions, []);
});

for (const kind of ['http', 'network', 'json']) {
  test(`${kind} failure ends loading with a recoverable error`, async () => {
    const app = harness();
    await app.failed(kind);
    assert.equal(app.view.loading, false);
    assert.match(app.view.error, /Unable to load transactions/);
    assert.deepEqual(app.view.transactions, []);
  });
}
