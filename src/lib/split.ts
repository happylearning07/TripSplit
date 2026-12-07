import { sharesSum, splitEqual } from "./money";
import type { ExpenseShare, SplitType } from "./types";

export function buildShares(options: {
  splitType: SplitType;
  totalPaise: number;
  memberIds: string[];
  exactPaise?: Record<string, number>;
}): { shares: ExpenseShare[]; error: string | null } {
  const { splitType, totalPaise, memberIds, exactPaise } = options;
  if (memberIds.length === 0) {
    return { shares: [], error: "Select at least one person to split with." };
  }
  if (totalPaise <= 0) {
    return { shares: [], error: "Amount must be greater than zero." };
  }

  if (splitType === "equal") {
    const parts = splitEqual(totalPaise, memberIds.length);
    const shares = memberIds.map((memberId, i) => ({
      memberId,
      amountPaise: parts[i],
    }));
    return { shares, error: null };
  }

  const shares: ExpenseShare[] = memberIds.map((memberId) => ({
    memberId,
    amountPaise: exactPaise?.[memberId] ?? 0,
  }));
  const sum = sharesSum(shares);
  if (sum !== totalPaise) {
    return {
      shares,
      error: `Exact shares must add up to the total. Currently ${sum} paise vs ${totalPaise} paise.`,
    };
  }
  return { shares, error: null };
}
