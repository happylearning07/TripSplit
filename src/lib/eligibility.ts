import type { Expense, Member } from "./types";

/** A member is on the trip at `at` if they had already joined and had not yet left. */
export function isActiveAt(member: Member, at: string): boolean {
  if (member.joinedAt > at) return false;
  if (member.leftAt && member.leftAt < at) return false;
  return true;
}

export function defaultSplitMembers(members: Member[], expenseDate: string): Member[] {
  return members.filter((m) => isActiveAt(m, expenseDate));
}

export function memberById(members: Member[], id: string): Member | undefined {
  return members.find((m) => m.id === id);
}

export function validateSharesCoverPeople(
  expense: Pick<Expense, "shares" | "date">,
  members: Member[],
  allowExplicitInclude: boolean,
): string | null {
  for (const share of expense.shares) {
    const member = memberById(members, share.memberId);
    if (!member) return "A split person is not on this trip.";
    if (!allowExplicitInclude && !isActiveAt(member, expense.date)) {
      return `${member.displayName} was not on the trip on that date. An admin can still include them explicitly.`;
    }
  }
  return null;
}
