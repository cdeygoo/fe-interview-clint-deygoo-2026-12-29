// Run via Playwright MCP browser_run_code_unsafe(filename) after opening this checkout's URL.
async (page) => {
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  const url = new URL('/', page.url()).href;
  let release;
  let started;
  const gate = new Promise((resolve) => { release = resolve; });
  const requestStarted = new Promise((resolve) => { started = resolve; });
  await page.route('**/api/transactions', async (route) => {
    started();
    await gate;
    await route.continue();
  });
  try {
    await page.goto(url);
    // Wait for hydration to start the request before interacting with the SSR controls.
    await requestStarted;
    await page.getByText('Loading transactions…', { exact: true }).waitFor();
    assert(await page.locator('.empty-state').count() === 0, 'Loading must not show no matches');
    assert(await page.locator('.account-summary').count() === 0, 'Loading must not show zero balances');
    await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('pending');
    await page.getByRole('searchbox').fill('blue bottle');
    await page.waitForTimeout(300);
    release();
    await page.getByRole('status').filter({ hasText: '1 of 25 transactions' }).waitFor();
    assert((await page.locator('tbody').innerText()).includes('-$5.75'), 'Criteria survive API arrival');
    await page.unroute('**/api/transactions');
    await page.route('**/api/transactions', (route) => route.fulfill({
      status: 200, contentType: 'application/json', body: '[]',
    }));
    await page.goto(url);
    await page.getByText('No transactions yet.', { exact: true }).waitFor();
    assert(await page.getByRole('status').textContent() === '0 of 0 transactions', 'Empty account count');
    await page.unroute('**/api/transactions');
    await page.route('**/api/transactions', (route) => route.fulfill({
      status: 200, contentType: 'application/json', body: 'invalid JSON',
    }));
    await page.goto(url);
    await page.getByRole('alert').waitFor();
    assert((await page.getByRole('alert').innerText()).includes('Unable to load'), 'Show load error');
    assert(await page.getByText('No transactions yet.', { exact: true }).count() === 0, 'Error differs from empty account');
    assert(await page.locator('.account-summary').count() === 0, 'Error must not show zero balances');
    await page.unroute('**/api/transactions');
    await page.getByRole('button', { name: 'Reload', exact: true }).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('status').filter({ hasText: '25 of 25 transactions' }).waitFor();
    assert(await page.getByRole('alert').count() === 0, 'Reload clears the error');
    const balances = await page.locator('.summary-value').allTextContents();
    assert(JSON.stringify(balances) === JSON.stringify(['$642.39', '$74.84']), 'Reload restores actual balances');
  } finally {
    release();
    await page.unroute('**/api/transactions');
  }
  await page.goto(url);
  await page.getByRole('status').filter({ hasText: '25 of 25 transactions' }).waitFor();
  assert(errors.length === 0, `Browser errors: ${errors.join('; ')}`);
  return { result: 'passed', states: ['loading', 'empty account', 'invalid response', 'keyboard reload', 'restored'], browserErrors: errors };
}
