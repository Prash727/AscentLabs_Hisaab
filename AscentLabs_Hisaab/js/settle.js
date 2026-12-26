// Pure money logic. All amounts are integer paise, so there is no float drift.
(function (root) {
  const EXACT_LIMIT = 16; // exact search costs O(2^n * n)

  // Positive balance: the group owes this person. Negative: they owe the group.
  function balances(group) {
    const bal = Object.fromEntries(group.members.map(m => [m.id, 0]));
    for (const e of group.expenses) {
      bal[e.payer] += e.amount;
      const share = Math.floor(e.amount / e.split.length);
      const extra = e.amount % e.split.length; // leftover paise, one each
      e.split.forEach((id, i) => { bal[id] -= share + (i < extra ? 1 : 0); });
    }
    return bal;
  }

  // Match largest debtor with largest creditor: at most k-1 payments for k people.
  function greedy(people) {
    const p = people.map(x => ({ ...x }));
    const out = [];
    for (;;) {
      p.sort((a, b) => a.amount - b.amount);
      const debtor = p[0], creditor = p[p.length - 1];
      if (!debtor || debtor.amount >= 0) return out;
      const amount = Math.min(-debtor.amount, creditor.amount);
      out.push({ from: debtor.id, to: creditor.id, amount });
      debtor.amount += amount;
      creditor.amount -= amount;
    }
  }

  // Split people into as many zero-sum subgroups as possible.
  // Each subgroup of size k needs k-1 payments, so more subgroups = fewer payments.
  function zeroSumGroups(people) {
    const size = 1 << people.length;
    const sum = new Array(size).fill(0);
    const best = new Array(size).fill(0);
    for (let mask = 1; mask < size; mask++) {
      const low = 31 - Math.clz32(mask & -mask);
      sum[mask] = sum[mask & (mask - 1)] + people[low].amount;
      for (let i = 0; i < people.length; i++)
        if (mask & (1 << i)) best[mask] = Math.max(best[mask], best[mask ^ (1 << i)]);
      if (sum[mask] === 0) best[mask]++;
    }
    const groups = [];
    let current = [];
    for (let mask = size - 1; mask; ) {
      const target = best[mask] - (sum[mask] === 0 ? 1 : 0);
      const i = people.findIndex((_, j) => mask & (1 << j) && best[mask ^ (1 << j)] === target);
      current.push(people[i]);
      mask ^= 1 << i;
      if (sum[mask] === 0) { groups.push(current); current = []; }
    }
    return groups;
  }

  function settle(bal) {
    const people = Object.entries(bal)
      .filter(([, amount]) => amount !== 0)
      .map(([id, amount]) => ({ id, amount }));
    return people.length <= EXACT_LIMIT
      ? zeroSumGroups(people).flatMap(greedy)
      : greedy(people);
  }

  const api = { balances, settle };
  if (typeof module !== "undefined") module.exports = api;
  else root.Settle = api;
})(this);
