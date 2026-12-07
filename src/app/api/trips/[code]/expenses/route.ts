import { nanoid } from "nanoid";
import { defaultSplitMembers, isActiveAt } from "@/lib/eligibility";
import {
  assertOpen,
  error,
  json,
  messageOf,
  requireAdmin,
  requireIdentity,
  requireMember,
  statusOf,
} from "@/lib/http";
import { sharesSum } from "@/lib/money";
import { buildShares } from "@/lib/split";
import { bump, withLock } from "@/lib/store";
import { EXPENSE_CATEGORIES, type Expense, type ExpenseCategory, type SplitType } from "@/lib/types";

export const dynamic = "force-dynamic";

type ExpenseBody = {
  title?: string;
  amountPaise?: number;
  category?: ExpenseCategory;
  date?: string;
  paidById?: string;
  splitType?: SplitType;
  memberIds?: string[];
  exactPaise?: Record<string, number>;
  isFixed?: boolean;
  notes?: string;
  includeInactive?: boolean;
};

function parseExpense(body: ExpenseBody, tripMembers: { id: string }[]) {
  const title = body.title?.trim();
  if (!title) throw Object.assign(new Error("Title is required."), { status: 400 });
  if (!body.amountPaise || body.amountPaise <= 0) {
    throw Object.assign(new Error("Amount must be greater than zero."), { status: 400 });
  }
  if (!body.category || !EXPENSE_CATEGORIES.includes(body.category)) {
    throw Object.assign(new Error("Pick a valid category."), { status: 400 });
  }
  if (!body.date) throw Object.assign(new Error("Date is required."), { status: 400 });
  if (!body.paidById) throw Object.assign(new Error("Who paid is required."), { status: 400 });
  if (!tripMembers.some((m) => m.id === body.paidById)) {
    throw Object.assign(new Error("Payer must be on the trip."), { status: 400 });
  }
  const splitType: SplitType = body.splitType === "exact" ? "exact" : "equal";
  const memberIds = body.memberIds ?? [];
  const built = buildShares({
    splitType,
    totalPaise: body.amountPaise,
    memberIds,
    exactPaise: body.exactPaise,
  });
  if (built.error) throw Object.assign(new Error(built.error), { status: 400 });
  return { title, splitType, built };
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    const ident = requireIdentity(request);
    const { code } = await params;
    const body = (await request.json()) as ExpenseBody;
    const trip = await withLock((db) => {
      const t = db.trips.find((x) => x.joinCode === code.trim().toUpperCase());
      if (!t) throw Object.assign(new Error("Trip not found"), { status: 404 });
      assertOpen(t);
      requireMember(t, ident.id);
      const date = body.date!;
      let memberIds = body.memberIds;
      if (!memberIds || memberIds.length === 0) {
        memberIds = defaultSplitMembers(t.members, date).map((m) => m.id);
      }
      const includeInactive = Boolean(body.includeInactive);
      if (includeInactive) requireAdmin(t, ident.id);
      for (const id of memberIds) {
        const member = t.members.find((m) => m.id === id);
        if (!member) throw Object.assign(new Error("Unknown split member"), { status: 400 });
        if (!includeInactive && !isActiveAt(member, date)) {
          throw Object.assign(
            new Error(
              `${member.displayName} is not on the trip at that time. An admin can explicitly include them.`,
            ),
            { status: 400 },
          );
        }
      }
      const parsed = parseExpense({ ...body, memberIds }, t.members);
      const now = new Date().toISOString();
      const expense: Expense = {
        id: nanoid(10),
        title: parsed.title,
        amountPaise: body.amountPaise!,
        category: body.category!,
        date,
        paidById: body.paidById!,
        splitType: parsed.splitType,
        shares: parsed.built.shares,
        isFixed: Boolean(body.isFixed),
        notes: body.notes?.trim() || "",
        createdAt: now,
        createdById: ident.id,
      };
      if (sharesSum(expense.shares) !== expense.amountPaise) {
        throw Object.assign(new Error("Shares must add up to the total."), { status: 400 });
      }
      t.expenses.push(expense);
      t.activity.unshift({
        id: nanoid(8),
        type: "expense_added",
        message: `${ident.name} added “${expense.title}”.`,
        at: now,
        actorId: ident.id,
      });
      bump(t);
      return t;
    });
    return json({ trip }, 201);
  } catch (err) {
    return error(messageOf(err), statusOf(err));
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    const ident = requireIdentity(request);
    const { code } = await params;
    const body = (await request.json()) as ExpenseBody & { expenseId?: string };
    if (!body.expenseId) return error("expenseId is required.");
    const trip = await withLock((db) => {
      const t = db.trips.find((x) => x.joinCode === code.trim().toUpperCase());
      if (!t) throw Object.assign(new Error("Trip not found"), { status: 404 });
      assertOpen(t);
      requireMember(t, ident.id);
      const expense = t.expenses.find((e) => e.id === body.expenseId);
      if (!expense) throw Object.assign(new Error("Expense not found"), { status: 404 });
      const date = body.date || expense.date;
      const memberIds = body.memberIds ?? expense.shares.map((s) => s.memberId);
      const includeInactive = Boolean(body.includeInactive);
      if (includeInactive) requireAdmin(t, ident.id);
      for (const id of memberIds) {
        const member = t.members.find((m) => m.id === id);
        if (!member) throw Object.assign(new Error("Unknown split member"), { status: 400 });
        if (!includeInactive && !isActiveAt(member, date)) {
          throw Object.assign(
            new Error(
              `${member.displayName} is not on the trip at that time. An admin can explicitly include them.`,
            ),
            { status: 400 },
          );
        }
      }
      const parsed = parseExpense(
        {
          ...body,
          title: body.title ?? expense.title,
          amountPaise: body.amountPaise ?? expense.amountPaise,
          category: body.category ?? expense.category,
          date,
          paidById: body.paidById ?? expense.paidById,
          splitType: body.splitType ?? expense.splitType,
          memberIds,
          exactPaise: body.exactPaise,
        },
        t.members,
      );
      expense.title = parsed.title;
      expense.amountPaise = body.amountPaise ?? expense.amountPaise;
      expense.category = body.category ?? expense.category;
      expense.date = date;
      expense.paidById = body.paidById ?? expense.paidById;
      expense.splitType = parsed.splitType;
      expense.shares = parsed.built.shares;
      if (body.isFixed !== undefined) expense.isFixed = body.isFixed;
      if (body.notes !== undefined) expense.notes = body.notes.trim();
      t.activity.unshift({
        id: nanoid(8),
        type: "expense_updated",
        message: `${ident.name} updated “${expense.title}”.`,
        at: new Date().toISOString(),
        actorId: ident.id,
      });
      bump(t);
      return t;
    });
    return json({ trip });
  } catch (err) {
    return error(messageOf(err), statusOf(err));
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    const ident = requireIdentity(request);
    const { code } = await params;
    const { searchParams } = new URL(request.url);
    const expenseId = searchParams.get("expenseId");
    if (!expenseId) return error("expenseId is required.");
    const trip = await withLock((db) => {
      const t = db.trips.find((x) => x.joinCode === code.trim().toUpperCase());
      if (!t) throw Object.assign(new Error("Trip not found"), { status: 404 });
      assertOpen(t);
      const member = requireMember(t, ident.id);
      const expense = t.expenses.find((e) => e.id === expenseId);
      if (!expense) throw Object.assign(new Error("Expense not found"), { status: 404 });
      if (member.role !== "admin" && expense.createdById !== ident.id && expense.paidById !== ident.id) {
        throw Object.assign(new Error("You can only delete expenses you added or paid."), { status: 403 });
      }
      t.expenses = t.expenses.filter((e) => e.id !== expenseId);
      bump(t);
      return t;
    });
    return json({ trip });
  } catch (err) {
    return error(messageOf(err), statusOf(err));
  }
}
