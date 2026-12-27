# Splitrek

Offline-first expense splitting for group trips, on Android and iOS.

Built for how trips really go: several people pay one bill in different currencies, cash gets handed around, money is exchanged in a pool, and some things are only for some people. It ends with who pays whom, and every number can be traced back to its entries.

**Status:** early development. Works fully offline; a trip can be shared between phones through a sync server that you run.

## Run it

Needs Node.js 22.18 or newer.

    npm install
    npm start

Scan the QR code with [Expo Go](https://expo.dev/go) on Android. Press `w` for a browser preview.

## Layout

| Path | Contents |
|---|---|
| `core/` | Money, splits, exchange rates, balances, settlement. Pure TypeScript with no UI |
| `mobile/` | The Expo / React Native app |
| `server/` | The Go server that passes encrypted changes between phones |

## Sync with friends

Open a trip, tap **Sync with friends** and start sharing. Friends scan the QR code with their phone camera or open the link, and everyone sees and adds entries. It keeps working without internet and catches up later.

Names and amounts are encrypted on the phone, so the server cannot read them. Anyone who has the link can read and change the trip.

To run a server, see [server/README.md](server/README.md). Build the app with `EXPO_PUBLIC_SYNC_URL` set to its address, or type the address when sharing.

## Quick entry

Type a short note on the trip page and the expense form fills itself in:

    Breakfast Ana 650
    Taxi Ana 500 Ben 150 yesterday
    Dinner Ana 20 USD for Ben, Cara

Anything unclear is pointed out for you to check. Nothing is saved until you press Save.

## Share the result

**Settle up > Share who pays whom** sends the payments to any chat as text or as an image, so friends can see what they owe without the app.

## Trip report

**Settle up > See trip report** shows where the money went, by category, by day and by person.

## Search and undo

Search a trip by text, person, category, type or date. Deleted entries are kept, and one tap restores them.

## How balances work

Every entry records who put value in and who received it:

    net = put in - received

A positive net means the person gets money back. Nets always add up to zero. Amounts are stored as whole minor units (cents, poisha), never as floating-point numbers.

Group cash is tracked separately: a few people can bring money at different times, anyone can hold and spend it, and the app shows how much each person should have left. Holding the group's cash never looks like a personal debt.

Exchange rates are chosen in this order: one you set yourself, the average of your group's own exchanges, then a market rate.

## Checks

    npm run typecheck
    npm test

The tests include a real five-person trip, anonymised, checked against a spreadsheet that was settled by hand.

## Licence

[MIT](LICENSE)
