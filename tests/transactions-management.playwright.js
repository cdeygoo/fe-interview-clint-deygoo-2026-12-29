// Run with Playwright MCP browser_run_code_unsafe(filename) on this checkout's URL.
async (page) => {
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const errors = [];
  const onError = (error) => errors.push(error.message);
  const onConsole = (message) => { if (message.type() === 'error') errors.push(message.text()); };
  page.on('pageerror', onError);
  page.on('console', onConsole);
  const url = new URL('/', page.url()).href;
  const dialog = page.getByRole('dialog');
  const search = page.getByRole('searchbox');
  const toolbar = page.getByRole('search');
  const detail = page.getByRole('complementary', { name: 'Transaction detail' });
  const count = async (shown, total) => {
    await page.getByRole('status').filter({ hasText: `${shown} of ${total} transactions` }).waitFor();
    assert(await page.locator('tbody tr').count() === shown, `Expected ${shown} actual rows`);
  };
  const amounts = async (balance, pending) => {
    assert(JSON.stringify(await page.locator('.summary-value').allTextContents()) === JSON.stringify([balance, pending]),
      `Expected summary ${balance}, ${pending}`);
  };
  const openAdd = async () => page.getByRole('button', { name: 'Add transaction', exact: true }).click();
  const fill = async (description, amount) => {
    await dialog.getByLabel('Description', { exact: true }).fill(description);
    await dialog.getByLabel('Amount (USD)', { exact: true }).fill(amount);
    await dialog.getByLabel('Date and time (local)', { exact: true }).fill('2026-06-09T12:00');
  };
  try {
    await page.goto(url);
    await count(25, 25);
    await amounts('$642.39', '$74.84');
    await search.fill('manual');
    await toolbar.getByRole('combobox', { name: 'Status', exact: true }).selectOption('pending');
    await toolbar.getByRole('combobox', { name: 'Type', exact: true }).selectOption('purchase');
    await count(0, 25);
    await openAdd();
    assert(await dialog.getByLabel('Description', { exact: true }).evaluate((el) => el === document.activeElement), 'Form initial focus');
    await fill('Manual purchase', '12abc');
    await dialog.getByRole('button', { name: 'Add transaction', exact: true }).click();
    assert((await dialog.getByRole('alert').innerText()).includes('positive USD'), 'Invalid whole amount rejected');
    await amounts('$642.39', '$74.84');
    await dialog.getByLabel('Amount (USD)', { exact: true }).fill('25.00');
    await dialog.getByRole('button', { name: 'Add transaction', exact: true }).click();
    await count(1, 26);
    await amounts('$642.39', '$99.84');
    const id = await detail.locator('.txn-detail-id').innerText();
    assert(id.startsWith('txn_'), 'Generated stable identity');
    assert((await page.locator('tbody tr').innerText()).includes('-$25.00'), 'Signed debit');

    // Cancel and Escape discard changes and restore focus to Edit.
    await detail.getByRole('button', { name: 'Edit', exact: true }).click();
    await dialog.getByLabel('Amount (USD)', { exact: true }).fill('99.00');
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await amounts('$642.39', '$99.84');
    assert(await detail.getByRole('button', { name: 'Edit', exact: true }).evaluate((el) => el === document.activeElement), 'Cancel restores focus');
    await detail.getByRole('button', { name: 'Edit', exact: true }).click();
    await page.keyboard.press('Escape');
    assert(await dialog.count() === 0, 'Escape dismisses form');

    // Posting removes the row from pending results, but changes account totals.
    await detail.getByRole('button', { name: 'Edit', exact: true }).click();
    await dialog.getByRole('combobox', { name: 'Status', exact: true }).selectOption('posted');
    await dialog.getByRole('button', { name: 'Save changes' }).click();
    await count(0, 26);
    await amounts('$617.39', '$74.84');
    assert((await page.locator('.transaction-notice').innerText()).includes('Hidden by your current search or filters.'), 'Explain hidden edit');
    assert(await detail.count() === 0, 'Close filtered-out detail');
    assert(await search.inputValue() === 'manual', 'Retain query');
    assert(await toolbar.getByRole('combobox', { name: 'Status', exact: true }).inputValue() === 'pending', 'Retain status');
    assert(await toolbar.getByRole('combobox', { name: 'Type', exact: true }).inputValue() === 'purchase', 'Retain type');
    await toolbar.getByRole('combobox', { name: 'Status', exact: true }).selectOption('posted');
    await count(1, 26);
    await page.getByRole('button', { name: 'Manual purchase', exact: true }).click();
    assert(await detail.locator('.txn-detail-id').innerText() === id, 'Edit preserves identity');

    // Change every other editable field, including direction and ordering.
    await detail.getByRole('button', { name: 'Edit', exact: true }).click();
    await fill('Corrected refund', '0.29');
    await dialog.getByRole('combobox', { name: 'Direction', exact: true }).selectOption('credit');
    await dialog.getByRole('combobox', { name: 'Type', exact: true }).selectOption('refund');
    await dialog.getByRole('combobox', { name: 'Category', exact: true }).selectOption('travel');
    await dialog.getByLabel('Date and time (local)', { exact: true }).fill('2020-01-01T12:00');
    await dialog.getByRole('button', { name: 'Save changes' }).click();
    await count(0, 26);
    await amounts('$642.68', '$74.84');
    await page.getByRole('button', { name: 'Show all transactions' }).click();
    await count(26, 26);
    assert((await page.locator('tbody tr').last().innerText()).includes('Corrected refund'), 'Date edit reorders row');
    await page.getByRole('button', { name: 'Corrected refund', exact: true }).click();
    assert(await detail.locator('.txn-detail-id').innerText() === id, 'Identity stable through field edits');
    assert((await detail.innerText()).includes('travel'), 'Category updated');
    await detail.getByRole('button', { name: 'Delete', exact: true }).click();
    assert((await dialog.innerText()).includes('Corrected refund') && (await dialog.innerText()).includes('$0.29'), 'Delete identifies record and amount');
    assert(await dialog.getByRole('button', { name: 'Cancel', exact: true }).evaluate((el) => el === document.activeElement), 'Delete defaults to safe action');
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await count(26, 26);
    await detail.getByRole('button', { name: 'Delete', exact: true }).click();
    await dialog.getByRole('button', { name: 'Delete transaction', exact: true }).click();
    await count(25, 25);
    await amounts('$642.39', '$74.84');
    assert(await detail.count() === 0, 'Deleted detail closes');
    assert(await search.evaluate((el) => el === document.activeElement), 'Delete restores usable focus');

    // Create a record outside the working filters, then reveal it explicitly.
    await toolbar.getByRole('combobox', { name: 'Status', exact: true }).selectOption('declined');
    await toolbar.getByRole('combobox', { name: 'Type', exact: true }).selectOption('fee');
    await openAdd();
    await fill('Hidden credit', '10.00');
    await dialog.getByRole('combobox', { name: 'Direction', exact: true }).selectOption('credit');
    await dialog.getByRole('button', { name: 'Add transaction', exact: true }).click();
    await count(0, 26);
    await amounts('$642.39', '$74.84');
    assert((await page.locator('.transaction-notice').innerText()).includes('Hidden by'), 'Explain hidden creation');
    await page.getByRole('button', { name: 'Show all transactions' }).click();
    await count(26, 26);
    assert((await page.locator('tbody tr').first().innerText()).includes('Hidden credit'), 'New transaction sorted by timestamp');

    await page.setViewportSize({ width: 390, height: 844 });
    await openAdd();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'No narrow-screen page overflow');
    assert(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth), 'No narrow-screen form overflow');
    await dialog.getByRole('button', { name: 'Add transaction', exact: true }).focus();
    await page.keyboard.press('Tab');
    // Chromium may visit browser chrome between the last and first modal control.
    // Background page controls must remain inert throughout native modal navigation.
    if (await page.evaluate(() => document.activeElement === document.body)) await page.keyboard.press('Tab');
    assert(await dialog.getByLabel('Description', { exact: true }).evaluate((el) => el === document.activeElement), 'Modal navigation returns to its first field');
    await search.evaluate((el) => el.focus());
    assert(await dialog.getByLabel('Description', { exact: true }).evaluate((el) => el === document.activeElement), 'Background search is inert while modal is open');
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 1280, height: 900 });

    // Refresh is an explicit reset of this demo's in-memory changes.
    await page.reload();
    await count(25, 25);
    await amounts('$642.39', '$74.84');

    // The last deletion produces a true empty account; adding recovers it.
    await page.route('**/api/transactions', (route) => route.fulfill({ status: 200,
      contentType: 'application/json', body: JSON.stringify([{ id: 'txn_only', description: 'Only transaction',
        amountCents: 100, currency: 'USD', status: 'posted', type: 'transfer', merchantCategory: 'income', createdAt: '2026-01-01T12:00:37Z' }]) }));
    await page.reload();
    await count(1, 1);
    await page.getByRole('button', { name: 'Only transaction', exact: true }).click();
    const dateBefore = await detail.locator('dd').nth(6).innerText();
    await detail.getByRole('button', { name: 'Edit', exact: true }).click();
    await dialog.getByLabel('Description', { exact: true }).fill('Only transaction renamed');
    await dialog.getByRole('button', { name: 'Save changes' }).click();
    assert(await detail.locator('dd').nth(6).innerText() === dateBefore, 'Description-only edit preserves date');
    await detail.getByRole('button', { name: 'Delete', exact: true }).click();
    await dialog.getByRole('button', { name: 'Delete transaction', exact: true }).click();
    await count(0, 0);
    await page.getByText('No transactions yet.', { exact: true }).waitFor();
    await amounts('$0.00', '$0.00');
    await openAdd();
    await fill('First transaction', '1.00');
    await dialog.getByRole('button', { name: 'Add transaction', exact: true }).click();
    await count(1, 1);
    await amounts('$0.00', '$1.00');
    assert(errors.length === 0, `Browser errors: ${errors.join('; ')}`);
    return { result: 'passed', createdId: id, browserErrors: errors,
      covered: ['exact cents', 'create', 'edit', 'delete', 'cancel', 'hidden results', 'counts and totals', 'identity and ordering',
        'keyboard and focus', 'narrow viewport', 'reload', 'last deletion', 'empty account creation'] };
  } finally {
    await page.unroute('**/api/transactions');
    page.off('pageerror', onError);
    page.off('console', onConsole);
    await page.setViewportSize({ width: 1280, height: 900 });
  }
}
