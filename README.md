# Account Transactions Dashboard

A small internal admin view for inspecting the transactions on a customer's
card/account — the kind of screen an engineer here works on day to day. It loads
a single account's transactions, shows a current balance and pending
authorizations, and lets you search and inspect individual transactions.

Built with **Vite + React 18 + TypeScript**. No backend — data is seeded from a
local module.

---

## Prerequisites

- **Node 18 or newer** (`node --version` to check)
- Any one of npm, yarn, or pnpm — use whichever you prefer

## Setup

Install dependencies, then start the dev server. Pick the package manager you
like; the commands are equivalent.

```bash
# npm
npm install
npm run dev

# yarn
yarn
yarn dev

# pnpm
pnpm install
pnpm dev
```

Then open the URL Vite prints (usually http://localhost:5173).

Other scripts: `build` (type-check + production build), `preview` (serve the
build), `typecheck` (types only).

---

## A note on tooling

**Using AI assistants is allowed and expected.** Use whatever you'd normally
reach for — editor, docs, search, an AI assistant, all of it. We're interested
in how you actually work, so please **think out loud** as you go.

---

## Your tasks

### Task 1 — Debug

> A customer reported their dashboard is showing the wrong numbers. Walk us
> through how you'd find and fix it. Use whatever tools you normally would,
> including AI — we want to see how you actually work, so please think out loud.

### Task 2 — Extend

> Add the ability to filter transactions by **status** and **type**, working
> alongside the existing search.

### Task 3 — Extend further

> Add the ability to **create**, **edit**, and **delete** transactions. Keep the
> list, search, filters, and the account summary consistent as transactions are
> added, changed, and removed.

---

## Domain model

### Search and filters

Description search is case-insensitive, trims surrounding whitespace, and updates
after 250 ms. Status and type each allow one selection, default to all values,
and apply immediately. All active criteria must match. Filters affect the table
and result count; the summary cards always describe the full account.

For example, searching `united`, selecting `posted`, then selecting `refund`
shows only `txn_1005` for $452.30. Changing status to `pending` shows no matches.
Clear all immediately restores all 25 seed rows and cancels any queued search.
A detail panel closes when its selected transaction stops matching.

Run the hook regression suite with `node --test tests/*.test.cjs`. For browser
coverage, start `../bin/run dev`, open the URL it prints in Playwright MCP, and
run `browser_run_code_unsafe` with each filename:

- `tests/transaction-filters.playwright.js`
- `tests/transaction-states.playwright.js`

These browser scripts use the current page's origin and require no additional
packages. They assert actual counts, signed amounts, stable row identities,
keyboard access, reset behavior, narrow-screen layout, loading/empty/error states,
and zero console errors or uncaught exceptions.

### Managing transactions

This demo supports direct record management for an internal operator. Use **Add
transaction** in the header, or select a row and use **Edit** or **Delete** in its
detail panel. Create and edit share a form; deletion confirms the description and
signed amount. Cancel or Escape discards the form without changing the account.

Changes are held in React memory for the current page and reset on reload. The
seed API is read-only; this feature does not execute payments or persist financial
records. A production ledger would need separate adjustment/reversal workflows,
authorization, and change history before permitting financial corrections.

Amounts are positive USD decimals with at most two fractional digits and an
explicit debit/credit direction. Zero, negative text, currency symbols, grouping
commas, partial numbers, and amounts outside safe integer cents are rejected.
Dates are entered in the operator's local time and stored as ISO timestamps.
Editing another field preserves the original timestamp, including seconds.
IDs are generated on creation and stay stable through edits. Rows remain newest
first after creation or date changes.

Search, status, and type stay selected after every mutation. A saved record that
does not match is acknowledged with a **Show all transactions** action; criteria
are never silently cleared. Saving applies any queued search immediately. Counts
and account-wide summary cards derive from the same transaction collection. A
filtered-out or deleted selected row closes its detail panel.

Acceptance example: add a $25 pending debit to the seed account. The balance
stays $642.39 and pending authorizations become $99.84. Change its status to
posted: the balance becomes $617.39 and pending authorizations return to $74.84.
Delete that posted record: the original $642.39 / $74.84 totals return.

Run `node --test tests/*.test.cjs` for all regression tests. Browser coverage for
management, cancellation, filtering, ordering, empty accounts, focus, responsive
forms, and reload behavior is in `tests/transactions-management.playwright.js`;
run it through Playwright MCP on the dev server as described above.

### Transaction fields

Each transaction (`src/types.ts`):

| Field              | Notes                                                                 |
| ------------------ | --------------------------------------------------------------------- |
| `id`               | e.g. `txn_1001`                                                       |
| `description`      | merchant or transfer label                                            |
| `amountCents`      | **signed integer cents** — negative = debit/charge, positive = credit |
| `currency`         | ISO code (`USD` for all seed rows)                                    |
| `status`           | `pending` \| `posted` \| `declined`                                   |
| `type`             | `purchase` \| `refund` \| `transfer` \| `fee` \| `interest`           |
| `merchantCategory` | e.g. `groceries`, `travel`, `dining`, `payroll`                       |
| `createdAt`        | ISO 8601 timestamp                                                    |

Money is stored and computed as integer cents, and only formatted to dollars at
display time (`src/lib/money.ts`).

## Project layout

```
src/
  App.tsx                  app shell + layout
  main.tsx                 entry point
  types.ts                 domain types
  data/seed.ts             ~25 seeded transactions
  hooks/useTransactions.ts transactions + search
  lib/money.ts             cents → display formatting
  lib/debounce.ts          debounce utility
  components/
    AccountSummary.tsx     balance + pending authorizations
    SearchBar.tsx          description search input
    TransactionList.tsx    table
    TransactionRow.tsx     a single row
    TransactionDetail.tsx  detail panel
```
