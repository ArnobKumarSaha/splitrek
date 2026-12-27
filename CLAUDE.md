# Splitrek
Offline-first group trip expenses. Expo SDK 58 / React Native / TypeScript app over a pure TypeScript core.
Public repo: never commit real names or spending data. Contribution rules are in `CONTRIBUTING.md`.

## Commands (repo root, Node 22.18+)
- `npm install`, `npm start` (Expo Go QR code; `w` for a browser preview)
- `npm run typecheck` (both workspaces), `npm test` (core only; mobile has no tests, and no linter is set up)
- Bundle check, as in CI: `cd mobile && npx expo export --platform android --output-dir dist`

## Structure
- `core/src/`: types, money, validation, ledger, group cash, settlement, event reduction, quick entry. No UI, storage or network.
- `core/test/`: Node test runner. `fixtures/islandTrip.json` is a real trip, anonymised, checked against its hand-settled sheet.
- `mobile/src/app/`: Expo Router; every file is a screen or a layout
- `mobile/src/features/`: `entry` (forms, draft to entry), `trip` (trip page, settings), `balances` (settle up, statements), `backup` (JSON backup, CSV/XLSX export, import)
- `mobile/src/store/`: SQLite event log, theme preference. `components/`: shared UI. `lib/`: icons, market rates. `theme.ts`: colours, spacing.
- Expo APIs change every SDK: look them up as `mobile/AGENTS.md` describes before using one.

## Invariants (breaking one makes balances wrong)
- Money logic lives in `core/` with a test; screens only display it.
- Amounts are integer minor units, with 0, 2 or 3 decimals by currency. Use `parseAmount`, `formatAmount`, `toTripCurrency`; never float maths or `/ 100`.
- Divide money only with `allocate`, so the parts add up exactly to the total.
- `net = put in - received`, in trip currency; nets sum to 0. Positive means the person gets money back.
- Trip rate: manual, then weighted average of the group's own exchanges (including pool lines), then market. An expense's or refund's own `rates` override it.
- An exchange is valued by its given side if that is in trip currency, otherwise by what was received. Both sides get the same total.
- Settlement transfers carry `tripAmount`, the exact trip-currency value, so a debt paid in another currency clears fully.
- `isGroupCash`, `fromGroupCash`, `toGroupCash` only move who holds cash, never who owes whom.
- `held` is the group cash a person still has. Show `net + held` during a trip; settle with `net`.
- Invalid or unconvertible entries go to `ledger.problems` and stay out of every total. Suggest no payments until it is empty.
- Storage is append-only events. Edit through `tripStore`, never by updating rows; a delete is an event with `data: null`. `basedOn` detects conflicts; order is `seq`, `at`, `id`.

## Adding an entry kind or field
1. Kind: extend `Entry` in `types.ts`, run typecheck, and fix each switch and `Record` it reports.
2. The compiler does NOT flag these: `validateEntry`, `entryShares` and `exchangedPairs` in core, `checkEntry` in `features/backup`.
3. Fields: make them optional so old trips load, check their shape in `features/backup`, and keep them when an entry is edited (forms rebuild it from a draft).
4. Cover it in the CSV/XLSX export and add a core test.

## What a real trip needed
- Built: subsets; exact, weighted and itemized splits; several payers in mixed currencies (exact and itemized need one currency); refunds; handovers; exchanges with several givers and receivers; own exchange rates; personal spending (an expense split to its payer only: counts as spent, not as debt); "needs info" flag for unknown splits; settling in home currency.
- Group cash: a few people bring money, one or two hold and spend it, at different times. Core has `pool` entries, holdings per person and shortfalls (a missing collection or handover). Screens: collect cash, hand over, the group cash page and count cash.
- Unlogged cash: some spending is never written down, so a holder can count their cash. Count cash logs the gap as a normal expense; core has no count entry.
- Quick entry: `parseQuickEntry` in core reads notes such as "Breakfast Ana 650 for Ben" and prefills the expense form. It reports what is unclear and never guesses or saves.
- Share result: `balances/resultText.ts` and `ResultCard` send who pays whom as text or an image. Both use the payments from `tripBalances`, so nothing is shared while problems remain. Images need the phone app.
- Not built: sync between phones, reports by day, category or person beyond the current totals.

## UI rules
- Digits use `NumberField` (`whole` for integers). Build from `components/ui.tsx` and `useTheme()` colours; no hard-coded colours.
- Black theme is the default; light and system are options, so check both looks.
- `Screen` handles the keyboard. Do not add `KeyboardAvoidingView`: on some Android setups it leaves a large gap.
- Keep it working in Expo Go. No Firebase, Play Services or other proprietary SDKs: F-Droid rejects them.

## Gotchas
- Node runs core's TypeScript directly: use `.ts` import extensions, and no enums or constructor parameter properties.
- `mobile/ios` and `mobile/android` are generated and ignored; configure native behaviour in `app.json`.
- Rates are quoted in the trip currency, so settings lock that currency after the first entry and clear rates when it changes.
