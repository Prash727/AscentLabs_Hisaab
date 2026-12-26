# Hisaab

Split shared expenses and settle up in as few payments as possible.

- Multiple groups (a trip, a flat), each with its own people and expenses
- Add, edit and delete expenses, split equally among chosen people
- Saved in your browser with localStorage, so it survives a refresh
- Copy the settle-up summary to share it

## Run it
Open `[index.html](https://prash727.github.io/AscentLabs_Hisaab/)` in a browser. No build or install step.
Tests (needs Node.js): `node test.js`

## Sample output
Asha pays ₹3,000 for all three. Ben pays ₹600 for Ben and Chitra.

```
Chitra pays Asha Rs 1300.00
Ben pays Asha Rs 700.00
All tests passed
```

![Hisaab screenshot](screenshot.png)

## How settle-up works
1. **Balances.** For each expense the payer is credited the amount and each participant is debited a share. Money is stored as integer paise; leftover paise go one each to the first participants. Balances therefore always sum to exactly zero.
2. **Fewest payments.** A set of k people whose balances sum to zero can settle in k − 1 payments. So the more zero-sum subgroups we find among n people with non-zero balances, the fewer payments: n − (number of subgroups). A bitmask dynamic programme finds the maximum.
3. **Payments.** Inside each subgroup the largest debtor pays the largest creditor until all are zero.

The exact search costs O(2ⁿ·n), so above 16 unsettled people the app uses the greedy step alone. That still needs at most n − 1 payments, but may not be the minimum.

## Code layout
| File | Job |
|---|---|
| `js/settle.js` | Balance and settle-up logic, no DOM |
| `js/store.js` | All state and localStorage |
| `js/app.js` | Rendering and events |

## Limits
Data stays in one browser on one device. Splits are equal only.
