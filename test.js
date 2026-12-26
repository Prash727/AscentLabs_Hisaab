const assert = require("assert");
const { balances, settle } = require("./js/settle.js");

function check(bal) {
  const t = settle(bal), left = { ...bal };
  for (const x of t) { left[x.from] += x.amount; left[x.to] -= x.amount; }
  assert(Object.values(left).every(v => v === 0), "everyone ends at zero");
  assert(t.length <= Math.max(0, Object.keys(bal).length - 1), "at most n-1");
  return t;
}

const group = {
  members: ["Asha", "Ben", "Chitra"].map(id => ({ id })),
  expenses: [
    { payer: "Asha", amount: 300000, split: ["Asha", "Ben", "Chitra"] },
    { payer: "Ben", amount: 60000, split: ["Ben", "Chitra"] },
  ],
};
const bal = balances(group);
assert.strictEqual(Object.values(bal).reduce((a, b) => a + b), 0);
for (const t of check(bal)) console.log(`${t.from} pays ${t.to} Rs ${(t.amount / 100).toFixed(2)}`);

// Greedy alone needs 4 payments here; two zero-sum subgroups need only 3.
assert.strictEqual(check({ a: 500, b: 300, c: -400, d: -100, e: -300 }).length, 3);

// Random groups, including ones large enough to use the greedy fallback.
for (let run = 0; run < 500; run++) {
  const r = {};
  const n = 2 + (run % 19);
  let total = 0;
  for (let i = 0; i < n - 1; i++) total += (r[i] = Math.floor(Math.random() * 21) - 10);
  r[n - 1] = -total;
  check(r);
}
console.log("All tests passed");
