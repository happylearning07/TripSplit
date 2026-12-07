import type { Expense, Member, PersonBreakdown, SettlementPayment } from "./types";

export function computeBreakdown(members: Member[], expenses: Expense[]): PersonBreakdown[] {
  const paid = new Map<string, number>();
  const consumed = new Map<string, number>();
  for (const m of members) {
    paid.set(m.id, 0);
    consumed.set(m.id, 0);
  }
  for (const exp of expenses) {
    paid.set(exp.paidById, (paid.get(exp.paidById) ?? 0) + exp.amountPaise);
    for (const share of exp.shares) {
      consumed.set(share.memberId, (consumed.get(share.memberId) ?? 0) + share.amountPaise);
    }
  }
  return members.map((m) => {
    const paidPaise = paid.get(m.id) ?? 0;
    const consumedPaise = consumed.get(m.id) ?? 0;
    return {
      memberId: m.id,
      name: m.displayName,
      paidPaise,
      consumedPaise,
      netPaise: paidPaise - consumedPaise,
    };
  });
}

/**
 * Greedy debt simplification: match largest debtor to largest creditor.
 * A person's own share is already netted (paid - consumed), so they never
 * "owe themselves". Circular debts collapse because only net balances remain.
 */
export function minimiseSettlement(people: PersonBreakdown[]): SettlementPayment[] {
  const debtors = people
    .filter((p) => p.netPaise < 0)
    .map((p) => ({ ...p, remaining: -p.netPaise }))
    .sort((a, b) => b.remaining - a.remaining);
  const creditors = people
    .filter((p) => p.netPaise > 0)
    .map((p) => ({ ...p, remaining: p.netPaise }))
    .sort((a, b) => b.remaining - a.remaining);

  const payments: SettlementPayment[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].remaining, creditors[j].remaining);
    if (pay > 0) {
      payments.push({
        fromId: debtors[i].memberId,
        toId: creditors[j].memberId,
        fromName: debtors[i].name,
        toName: creditors[j].name,
        amountPaise: pay,
      });
      debtors[i].remaining -= pay;
      creditors[j].remaining -= pay;
    }
    if (debtors[i].remaining === 0) i += 1;
    if (creditors[j].remaining === 0) j += 1;
  }
  return payments;
}
