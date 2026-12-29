// Run via Playwright MCP browser_run_code_unsafe(filename) after opening this checkout's URL.
// This function expression is the MCP runner's supported input; it needs no new packages.
async (page) => {
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  const url = new URL('/', page.url()).href;
  await page.goto(url);
  const search = page.getByRole('searchbox', { name: 'Search transactions by description' });
  const status = page.getByRole('combobox', { name: 'Status', exact: true });
  const type = page.getByRole('combobox', { name: 'Type', exact: true });
  const rows = page.locator('tbody tr');
  const toolbar = page.getByRole('search', { name: 'Find transactions' });
  const detail = page.getByRole('complementary', { name: 'Transaction detail' });
  const count = async (expected) => {
    await page.getByRole('status').filter({ hasText: new RegExp(`^${expected} of 25 transactions$`) }).waitFor();
    assert(await rows.count() === expected, `Expected ${expected} rows`);
  };
  await count(25);
  await search.focus();
  await page.keyboard.press('Tab');
  assert(await status.evaluate((element) => element === document.activeElement), 'Status follows search in keyboard order');
  await page.keyboard.press('Tab');
  assert(await type.evaluate((element) => element === document.activeElement), 'Type follows status in keyboard order');
  const summary = await page.getByRole('region', { name: 'Account summary' }).innerText();
  assert(summary.includes('$74.84'), 'Pending holds must total $74.84');
  await search.fill('  uNiTeD  ');
  await count(2);
  assert((await rows.nth(0).innerText()).includes('$452.30'), 'Refund amount');
  assert((await rows.nth(1).innerText()).includes('-$452.30'), 'Purchase amount');
  await status.selectOption('posted');
  await count(2);
  await type.selectOption('refund');
  await count(1);
  await page.getByRole('button', { name: 'Refund — UNITED AIRLINES', exact: true }).click();
  assert((await detail.innerText()).includes('txn_1005'), 'Refund row identity');
  assert(await page.locator('.transaction-list').evaluate((element) => element.scrollWidth <= element.clientWidth), 'All columns fit beside detail on desktop');
  await type.selectOption('purchase');
  await count(1);
  assert(await detail.count() === 0, 'Hide detail when selected row stops matching');
  await type.selectOption('refund');
  await count(1);
  assert(await detail.count() === 0, 'Do not reopen cleared selection');
  await status.selectOption('pending');
  await count(0);
  assert(await page.getByText('No transactions match your search and filters.', { exact: true }).count() === 1, 'Combined empty message');
  await page.locator('.empty-state').getByRole('button', { name: 'Clear all' }).click();
  await count(25);
  assert(await search.evaluate((element) => element === document.activeElement), 'Reset returns keyboard focus to search');
  assert(await status.inputValue() === '' && await type.inputValue() === '', 'Reset both dropdowns');
  for (const [value, expected] of [['pending', 3], ['posted', 21], ['declined', 1]]) {
    await status.selectOption(value);
    await count(expected);
    const statuses = await rows.locator('td:nth-child(2)').allTextContents();
    assert(statuses.every((text) => text.trim() === value), 'Status column matches selection');
    if (value === 'pending') {
      const amounts = await rows.locator('td:last-child').allTextContents();
      assert(JSON.stringify(amounts) === JSON.stringify(['-$5.75', '-$45.99', '-$23.10']), 'Pending amounts');
    }
  }
  await page.getByRole('button', { name: 'BEST BUY #221', exact: true }).focus();
  await page.keyboard.press('Enter');
  assert((await detail.innerText()).includes('txn_1019'), 'Keyboard selection preserves declined row ID');
  await detail.getByRole('button', { name: 'Close' }).click();
  await status.selectOption('');
  for (const [value, expected] of [['purchase', 17], ['refund', 1], ['transfer', 5], ['fee', 1], ['interest', 1]]) {
    await type.selectOption(value);
    await count(expected);
    const types = await rows.locator('td:nth-child(3)').allTextContents();
    assert(types.every((text) => text.trim() === value), 'Visible type matches selection');
  }
  assert(await page.getByRole('region', { name: 'Account summary' }).innerText() === summary, 'Filters preserve account-wide totals');
  await search.fill('no matching merchant');
  await count(0);
  await toolbar.getByRole('button', { name: 'Clear all' }).click();
  await count(25);
  await search.fill('blue bottle');
  await toolbar.getByRole('button', { name: 'Clear all' }).click();
  await page.waitForTimeout(350);
  await count(25);
  assert(await search.inputValue() === '', 'Queued search cancelled by reset');
  await page.setViewportSize({ width: 390, height: 844 });
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'No page overflow on narrow screens');
  await status.selectOption('pending');
  await count(3);
  await page.getByRole('button', { name: 'BLUE BOTTLE COFFEE', exact: true }).focus();
  await page.keyboard.press('Space');
  assert((await detail.innerText()).includes('txn_1022'), 'Space selects correct duplicate-description row');
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'No page overflow with detail open');
  await page.setViewportSize({ width: 1280, height: 900 });
  await toolbar.getByRole('button', { name: 'Clear all' }).click();
  await count(25);
  assert(errors.length === 0, `Browser errors: ${errors.join('; ')}`);
  return { result: 'passed', accountSummary: summary, finalCount: await rows.count(), browserErrors: errors };
}
