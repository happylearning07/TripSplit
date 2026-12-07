"use client";

import { FormEvent, useMemo, useState } from "react";
import { defaultSplitMembers, isActiveAt } from "@/lib/eligibility";
import { CATEGORY_LABELS } from "@/lib/labels";
import { paiseToRupees, rupeesToPaise, splitEqual } from "@/lib/money";
import { EXPENSE_CATEGORIES, type Expense, type ExpenseCategory, type Member, type SplitType } from "@/lib/types";

export function ExpenseForm({
  members,
  currency,
  isAdmin,
  initial,
  onSubmit,
  onCancel,
  busy,
}: {
  members: Member[];
  currency: string;
  isAdmin: boolean;
  initial?: Expense;
  onSubmit: (body: Record<string, unknown>) => Promise<void>;
  onCancel?: () => void;
  busy: boolean;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [amount, setAmount] = useState(initial ? String(paiseToRupees(initial.amountPaise)) : "");
  const [category, setCategory] = useState<ExpenseCategory>(initial?.category ?? "food");
  const [date, setDate] = useState(toDateTime(initial?.date));
  const [paidById, setPaidById] = useState(initial?.paidById ?? members[0]?.id ?? "");
  const [splitType, setSplitType] = useState<SplitType>(initial?.splitType ?? "equal");
  const [isFixed, setIsFixed] = useState(initial?.isFixed ?? false);
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [includeInactive, setIncludeInactive] = useState(false);
  const isoDate = fromDateTime(date) || new Date().toISOString();
  const eligible = defaultSplitMembers(members, isoDate);
  const [selected, setSelected] = useState<string[]>(
    initial?.shares.map((s) => s.memberId) ?? eligible.map((m) => m.id),
  );
  const [exact, setExact] = useState<Record<string, string>>(() => {
    const out: Record<string, string> = {};
    initial?.shares.forEach((s) => {
      out[s.memberId] = String(paiseToRupees(s.amountPaise));
    });
    return out;
  });
  const [error, setError] = useState("");

  const preview = useMemo(() => {
    const total = rupeesToPaise(amount);
    if (splitType === "equal" && selected.length) {
      const parts = splitEqual(total, selected.length);
      return selected.map((id, i) => ({ id, paise: parts[i] }));
    }
    return selected.map((id) => ({ id, paise: rupeesToPaise(exact[id] || 0) }));
  }, [amount, exact, selected, splitType]);

  function toggle(id: string) {
    setSelected((curr) => (curr.includes(id) ? curr.filter((x) => x !== id) : [...curr, id]));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const exactPaise: Record<string, number> = {};
    selected.forEach((id) => {
      exactPaise[id] = rupeesToPaise(exact[id] || 0);
    });
    try {
      await onSubmit({
        expenseId: initial?.id,
        title,
        amountPaise: rupeesToPaise(amount),
        category,
        date: isoDate,
        paidById,
        splitType,
        memberIds: selected,
        exactPaise,
        isFixed,
        notes,
        includeInactive,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <input className="field" placeholder="What was it?" value={title} onChange={(e) => setTitle(e.target.value)} required />
      <div className="grid grid-cols-2 gap-3">
        <input
          className="field"
          type="number"
          min="0"
          step="0.01"
          placeholder={`Amount (${currency})`}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />
        <select className="field" value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <input className="field" type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} required />
        <select className="field" value={paidById} onChange={(e) => setPaidById(e.target.value)}>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.displayName} paid
            </option>
          ))}
        </select>
      </div>
      <div className="flex gap-2">
        <button type="button" className={`btn ${splitType === "equal" ? "btn-teal" : "btn-ghost"}`} onClick={() => setSplitType("equal")}>
          Equal split
        </button>
        <button type="button" className={`btn ${splitType === "exact" ? "btn-teal" : "btn-ghost"}`} onClick={() => setSplitType("exact")}>
          Exact amounts
        </button>
      </div>
      <div className="space-y-2">
        {members.map((m) => {
          const active = isActiveAt(m, isoDate);
          const disabled = !active && !includeInactive;
          return (
            <label key={m.id} className="flex items-center justify-between gap-3 rounded-xl bg-[#f6eee3] px-3 py-2">
              <span className="flex items-center gap-2">
                <input type="checkbox" checked={selected.includes(m.id)} disabled={disabled} onChange={() => toggle(m.id)} />
                <span>
                  {m.displayName}
                  {!active ? <span className="ml-2 text-xs text-muted">off-trip at this date</span> : null}
                </span>
              </span>
              {splitType === "exact" && selected.includes(m.id) ? (
                <input
                  className="field w-28"
                  type="number"
                  step="0.01"
                  value={exact[m.id] ?? ""}
                  onChange={(e) => setExact((curr) => ({ ...curr, [m.id]: e.target.value }))}
                />
              ) : selected.includes(m.id) ? (
                <span className="text-sm text-muted">
                  {preview.find((p) => p.id === m.id)?.paise
                    ? (preview.find((p) => p.id === m.id)!.paise / 100).toFixed(2)
                    : ""}
                </span>
              ) : null}
            </label>
          );
        })}
      </div>
      {isAdmin ? (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={includeInactive} onChange={(e) => setIncludeInactive(e.target.checked)} />
          Admin: include people who had not joined / had already left
        </label>
      ) : null}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={isFixed} onChange={(e) => setIsFixed(e.target.checked)} />
        Inherent / fixed cost (hotel, tickets, cab booking)
      </label>
      <textarea className="field min-h-16" placeholder="Notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
      {error ? <p className="text-sm text-terracotta">{error}</p> : null}
      <div className="flex gap-2">
        <button className="btn btn-primary" disabled={busy}>
          {busy ? "Saving…" : initial ? "Save expense" : "Add expense"}
        </button>
        {onCancel ? (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  );
}

function toDateTime(iso?: string) {
  if (!iso) {
    const d = new Date();
    const pad = (n: number) => n.toString().padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  const d = new Date(iso);
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromDateTime(value: string) {
  if (!value) return null;
  return new Date(value).toISOString();
}
