import assert from "node:assert/strict";

function splitEqual(totalPaise, n) {
  const base = Math.floor(totalPaise / n);
  const remainder = totalPaise - base * n;
  return Array.from({ length: n }, (_, i) => base + (i < remainder ? 1 : 0));
}

function minimiseSettlement(people) {
  const debtors = people
    .filter((p) => p.netPaise < 0)
    .map((p) => ({ ...p, remaining: -p.netPaise }))
    .sort((a, b) => b.remaining - a.remaining);
  const creditors = people
    .filter((p) => p.netPaise > 0)
    .map((p) => ({ ...p, remaining: p.netPaise }))
    .sort((a, b) => b.remaining - a.remaining);
  const payments = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].remaining, creditors[j].remaining);
    if (pay > 0) {
      payments.push({ from: debtors[i].name, to: creditors[j].name, amountPaise: pay });
      debtors[i].remaining -= pay;
      creditors[j].remaining -= pay;
    }
    if (debtors[i].remaining === 0) i += 1;
    if (creditors[j].remaining === 0) j += 1;
  }
  return payments;
}

const parts = splitEqual(100, 3);
assert.equal(parts.reduce((a, b) => a + b, 0), 100);
assert.deepEqual(parts, [34, 33, 33]);

const circular = minimiseSettlement([
  { name: "A", netPaise: 100 },
  { name: "B", netPaise: 0 },
  { name: "C", netPaise: -100 },
]);
assert.equal(circular.length, 1);
assert.equal(circular[0].from, "C");
assert.equal(circular[0].to, "A");
assert.equal(circular[0].amountPaise, 100);

const demo = minimiseSettlement([
  { name: "Aman", netPaise: 490000 },
  { name: "Riya", netPaise: -170000 },
  { name: "Karan", netPaise: -290000 },
  { name: "Neha", netPaise: -30000 },
]);
assert.equal(
  demo.reduce((s, p) => s + p.amountPaise, 0),
  490000,
);
assert.ok(demo.length <= 3);

console.log("verify-logic: all assertions passed");
