# Contributing

1. Open an issue before starting anything large.
2. Branch from `master` and keep each pull request to one change.
3. Run `npm run typecheck` and `npm test`.
4. Sign off commits with `git commit -s`.

Rules that keep balances right:

- Money logic goes in `core/`, with a test. Screens only display it.
- Amounts are integer minor units. Use `parseAmount`, `formatAmount` and `allocate`.
- Never commit real names or spending data. Anonymise test trips.
- No proprietary SDKs such as Firebase or Google Play Services. F-Droid does not accept them.
