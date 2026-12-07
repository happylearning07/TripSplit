"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Copy, Plus, RefreshCw } from "lucide-react";
import { analyseTrip } from "@/lib/analysis";
import { cacheTrip, identityForName, loadIdentity, tripsApi } from "@/lib/client";
import { isStaleTrip, mergeTrips } from "@/lib/merge";
import { defaultSplitMembers } from "@/lib/eligibility";
import { CATEGORY_EMOJI, CATEGORY_LABELS } from "@/lib/labels";
import { formatMoney } from "@/lib/money";
import { computeBreakdown } from "@/lib/settlement";
import { EXPENSE_CATEGORIES, type Expense, type Identity, type Leg, type Stop, type Trip } from "@/lib/types";
import { ExpenseForm } from "./ExpenseForm";
import { RouteEditor } from "./RouteEditor";
import { SettlementView } from "./SettlementView";

type Tab = "overview" | "route" | "expenses" | "people" | "settle";

export function TripApp({ code }: { code: string }) {
  const [identity, setIdentity] = useState<Identity | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [trip, setTrip] = useState<Trip | null>(null);
  const [stops, setStops] = useState<Stop[]>([]);
  const [legs, setLegs] = useState<Leg[]>([]);
  const [tab, setTab] = useState<Tab>("overview");
  const [error, setError] = useState("");
  const [flash, setFlash] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showExpense, setShowExpense] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [routeDirty, setRouteDirty] = useState(false);
  const [expenseQuery, setExpenseQuery] = useState("");
  const [expenseCategory, setExpenseCategory] = useState("all");

  const tripRef = useRef<Trip | null>(null);
  const routeDirtyRef = useRef(false);
  const formOpenRef = useRef(false);
  tripRef.current = trip;
  routeDirtyRef.current = routeDirty;
  formOpenRef.current = showExpense || Boolean(editing);
  const me = trip?.members.find((m) => m.id === identity?.id);
  const isAdmin = me?.role === "admin";
  const readOnly = trip?.status === "closed";
  const balances = useMemo(
    () => (trip ? computeBreakdown(trip.members, trip.expenses) : []),
    [trip],
  );
  const analysis = useMemo(() => (trip ? analyseTrip(trip) : null), [trip]);

  const applyTrip = useCallback(
    (
      next: Trip,
      opts?: { overwriteRoute?: boolean; allowOlder?: boolean; deletedExpenseId?: string },
    ) => {
      const current = tripRef.current;
      let resolved = next;
      if (current && current.joinCode === next.joinCode && !opts?.allowOlder) {
        if (isStaleTrip(next, current) && !opts?.deletedExpenseId) {
          void tripsApi.hydrate(current).catch(() => {});
          return;
        }
        resolved = mergeTrips(current, next);
      }
      if (opts?.deletedExpenseId) {
        resolved = {
          ...resolved,
          expenses: resolved.expenses.filter((e) => e.id !== opts.deletedExpenseId),
        };
      }
      cacheTrip(resolved);
      tripRef.current = resolved;
      setTrip(resolved);
      if (opts?.overwriteRoute || !routeDirtyRef.current) {
        setStops(resolved.stops);
        setLegs(resolved.legs);
      }
      setError("");
    },
    [],
  );

  const refresh = useCallback(async () => {
    if (!code || code.length < 4) return;
    const { trip: next } = await tripsApi.get(code);
    applyTrip(next);
    setLoading(false);
  }, [applyTrip, code]);

  useEffect(() => {
    setIdentity(loadIdentity());
  }, []);

  useEffect(() => {
    if (!code || code.length < 4) return;
    refresh().catch((err) => {
      setLoading(false);
      if (!tripRef.current) {
        setError(err instanceof Error ? err.message : "Could not load trip");
      }
    });
  }, [code, refresh]);

  useEffect(() => {
    if (!code || code.length < 4) return;
    let es: EventSource | null = null;
    try {
      es = new EventSource(`/api/trips/${code}/stream`);
      es.onmessage = (event) => {
        if (routeDirtyRef.current || formOpenRef.current) return;
        try {
          const payload = JSON.parse(event.data) as { found?: boolean };
          if (payload.found === false) return;
        } catch {
          /* keep polling */
        }
        refresh().catch(() => {});
      };
    } catch {
      const poll = setInterval(() => {
        if (!routeDirtyRef.current && !formOpenRef.current) refresh().catch(() => {});
      }, 3000);
      return () => clearInterval(poll);
    }
    const poll = setInterval(() => {
      if (!routeDirtyRef.current && !formOpenRef.current) refresh().catch(() => {});
    }, 8000);
    return () => {
      es?.close();
      clearInterval(poll);
    };
  }, [code, refresh]);

  async function becomeMember() {
    if (!nameDraft.trim()) return;
    const next = identityForName(nameDraft);
    setIdentity(next);
    const { trip: joined, memberId } = await tripsApi.join(code, next);
    if (memberId) setIdentity({ id: memberId, name: next.name });
    applyTrip(joined);
  }

  async function saveRoute() {
    if (!trip) return;
    setSaving(true);
    setError("");
    try {
      const { trip: next } = await tripsApi.saveRoute(code, {
        stops,
        legs,
        expectedVersion: trip.updatedAt,
      });
      routeDirtyRef.current = false;
      setRouteDirty(false);
      applyTrip(next, { overwriteRoute: true });
      setFlash("Route saved for everyone.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save route");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="px-4 py-16 text-center text-muted">Loading trip…</p>;
  }
  if (!trip) {
    return (
      <div className="px-4 py-16 text-center">
        <p className="text-terracotta">{error || "Trip not found"}</p>
        <Link href="/" className="btn btn-ghost mt-4">
          Home
        </Link>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <h1 className="display text-3xl">{trip.name}</h1>
        <p className="mt-2 text-muted">Enter your name to join. Your join time will be recorded.</p>
        <input
          className="field mt-4"
          value={nameDraft}
          onChange={(e) => setNameDraft(e.target.value)}
          placeholder="Your name"
        />
        <button className="btn btn-primary mt-3 w-full" onClick={becomeMember}>
          Join this trip
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 pt-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/" className="text-sm text-muted">
            ← Home
          </Link>
          <h1 className="display mt-1 text-3xl sm:text-4xl">{trip.name}</h1>
          <p className="text-muted">
            {trip.origin} → {trip.destination} · {trip.startDate} – {trip.endDate} · {trip.currency}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="chip">Code {trip.joinCode}</span>
            <span className="chip">{trip.status === "closed" ? "Closed" : "Open"}</span>
            <span className="chip">{me.role === "admin" ? "You are admin" : "Member"}</span>
            <button
              className="btn btn-ghost px-3 py-1 text-sm"
              onClick={async () => {
                const url = `${window.location.origin}/join?code=${trip.joinCode}`;
                await navigator.clipboard.writeText(url);
                setFlash("Invite link copied.");
              }}
            >
              <Copy size={14} /> Copy invite
            </button>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            className="btn btn-ghost"
            onClick={() => {
              refresh().catch((err) => {
                setError(err instanceof Error ? err.message : "Could not sync");
              });
            }}
          >
            <RefreshCw size={16} /> Sync
          </button>
          {isAdmin && trip.status === "open" ? (
            <button
              className="btn btn-primary"
              onClick={async () => {
                const { trip: next } = await tripsApi.close(code);
                applyTrip(next);
                setTab("settle");
              }}
            >
              Close trip
            </button>
          ) : null}
          {isAdmin && trip.status === "closed" ? (
            <button
              className="btn btn-ghost"
              onClick={async () => {
                const { trip: next } = await tripsApi.close(code, true);
                applyTrip(next);
              }}
            >
              Reopen
            </button>
          ) : null}
        </div>
      </header>

      {flash ? <p className="mt-3 rounded-xl bg-[#e7f4f1] px-3 py-2 text-sm text-teal">{flash}</p> : null}
      {error ? <p className="mt-3 rounded-xl bg-[#fde7dc] px-3 py-2 text-sm text-terracotta">{error}</p> : null}

      <nav className="mt-5 flex gap-1 overflow-x-auto rounded-full bg-[#efe3d3] p-1">
        {(
          [
            ["overview", "Overview"],
            ["route", "Route"],
            ["expenses", "Expenses"],
            ["people", "People"],
            ["settle", "Settle"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            className={`btn flex-1 ${tab === id ? "btn-primary" : "btn-ghost border-0"}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "overview" ? (
        <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-4">
            <div className="card p-4">
              <h2 className="display text-2xl">Live balances</h2>
              <ul className="mt-3 space-y-2">
                {balances.map((b) => (
                  <li key={b.memberId} className="flex items-center justify-between rounded-xl bg-[#f6eee3] px-3 py-2">
                    <span>{b.name}</span>
                    <span className={b.netPaise >= 0 ? "text-teal" : "text-terracotta"}>
                      {b.netPaise === 0
                        ? "settled"
                        : b.netPaise > 0
                          ? `is owed ${formatMoney(b.netPaise, trip.currency)}`
                          : `owes ${formatMoney(-b.netPaise, trip.currency)}`}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="card p-4">
              <h2 className="display text-2xl">Route snapshot</h2>
              <ol className="mt-3 space-y-1 text-sm">
                {[...trip.stops]
                  .sort((a, b) => a.order - b.order)
                  .map((s, i) => (
                    <li key={s.id}>
                      {i + 1}. {s.name}
                      {s.notes ? <span className="text-muted"> — {s.notes}</span> : null}
                    </li>
                  ))}
              </ol>
            </div>
          </div>
          <div className="card p-4">
            <h2 className="display text-2xl">Activity</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {trip.activity.slice(0, 12).map((a) => (
                <li key={a.id} className="border-b border-line pb-2">
                  {a.message}
                  <div className="text-xs text-muted">{new Date(a.at).toLocaleString()}</div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      {tab === "route" ? (
        <div className="mt-6">
          {routeDirty ? (
            <p className="mb-3 rounded-xl bg-[#f6eee3] px-3 py-2 text-sm">
              Unsaved route changes — fill in the new stop, then click <strong>Save route for everyone</strong>.
              Sync will not wipe this draft.
            </p>
          ) : null}
          <RouteEditor
            stops={stops}
            legs={legs}
            readOnly={readOnly}
            onChange={(s, l) => {
              routeDirtyRef.current = true;
              setRouteDirty(true);
              setStops(s);
              setLegs(l);
            }}
            onSave={saveRoute}
            saving={saving}
          />
        </div>
      ) : null}

      {tab === "expenses" ? (
        <div className="mt-6 space-y-4">
          {trip.expenses.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <input
                className="field max-w-xs"
                placeholder="Search expenses"
                value={expenseQuery}
                onChange={(e) => setExpenseQuery(e.target.value)}
              />
              <select
                className="field max-w-40"
                value={expenseCategory}
                onChange={(e) => setExpenseCategory(e.target.value)}
              >
                <option value="all">All categories</option>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
              <button
                className="btn btn-ghost"
                onClick={() => {
                  const header = ["Title", "Amount", "Category", "Date", "Paid by", "Split", "Fixed"];
                  const rows = trip.expenses.map((exp) => {
                    const payer = trip.members.find((m) => m.id === exp.paidById)?.displayName ?? "";
                    const split = exp.shares
                      .map((s) => {
                        const n = trip.members.find((m) => m.id === s.memberId)?.displayName ?? "";
                        return `${n} ${formatMoney(s.amountPaise, trip.currency)}`;
                      })
                      .join("; ");
                    return [
                      exp.title,
                      formatMoney(exp.amountPaise, trip.currency),
                      exp.category,
                      exp.date.slice(0, 10),
                      payer,
                      split,
                      exp.isFixed ? "yes" : "no",
                    ];
                  });
                  const csv = [header, ...rows]
                    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
                    .join("\n");
                  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `${trip.joinCode}-expenses.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                Export CSV
              </button>
            </div>
          ) : null}
          {showExpense || editing ? (
            <div className="card p-4">
              <h2 className="display mb-3 text-2xl">{editing ? "Edit expense" : "Add expense"}</h2>
              <ExpenseForm
                members={trip.members}
                currency={trip.currency}
                isAdmin={Boolean(isAdmin)}
                initial={editing ?? undefined}
                busy={saving}
                onCancel={() => {
                  setShowExpense(false);
                  setEditing(null);
                }}
                onSubmit={async (body) => {
                  setSaving(true);
                  try {
                    const next = editing
                      ? await tripsApi.editExpense(code, body)
                      : await tripsApi.addExpense(code, body);
                    applyTrip(next.trip);
                    setShowExpense(false);
                    setEditing(null);
                  } finally {
                    setSaving(false);
                  }
                }}
              />
            </div>
          ) : null}
          {trip.expenses.length === 0 ? (
            <div className="empty">No expenses yet. Add a hotel booking or a dinner to get started.</div>
          ) : (
            trip.expenses
              .slice()
              .reverse()
              .filter((exp) => {
                if (expenseCategory !== "all" && exp.category !== expenseCategory) return false;
                if (!expenseQuery.trim()) return true;
                const q = expenseQuery.trim().toLowerCase();
                return exp.title.toLowerCase().includes(q);
              })
              .map((exp) => {
                const payer = trip.members.find((m) => m.id === exp.paidById);
                const myShare = identity ? exp.shares.find((s) => s.memberId === identity.id) : null;
                return (
                  <div key={exp.id} className="card p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold">
                          {CATEGORY_EMOJI[exp.category]} {exp.title}
                        </p>
                        <p className="text-sm text-muted">
                          {CATEGORY_LABELS[exp.category]} · {exp.date.slice(0, 10)} · paid by{" "}
                          {payer?.displayName}
                          {exp.isFixed ? " · fixed cost" : ""}
                          {myShare
                            ? ` · your share ${formatMoney(myShare.amountPaise, trip.currency)}`
                            : ""}
                        </p>
                      </div>
                      <p className="display text-2xl">{formatMoney(exp.amountPaise, trip.currency)}</p>
                    </div>
                    <p className="mt-2 text-sm text-muted">
                      Split {exp.splitType}:{" "}
                      {exp.shares
                        .map((s) => {
                          const n = trip.members.find((m) => m.id === s.memberId)?.displayName;
                          return `${n} ${formatMoney(s.amountPaise, trip.currency)}`;
                        })
                        .join(" · ")}
                    </p>
                    {!readOnly ? (
                      <div className="mt-3 flex gap-2">
                        <button className="btn btn-ghost" onClick={() => setEditing(exp)}>
                          Edit
                        </button>
                        <button
                          className="btn btn-ghost"
                          onClick={async () => {
                            const { trip: next } = await tripsApi.deleteExpense(code, exp.id);
                            applyTrip(next, { deletedExpenseId: exp.id });
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })
          )}
        </div>
      ) : null}

      {tab === "people" ? (
        <div className="mt-6 space-y-3">
          {trip.members.map((m) => (
            <div key={m.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="font-semibold">
                  {m.displayName}{" "}
                  <span className="chip">{m.role}</span>{" "}
                  <span className="chip">{m.status}</span>
                </p>
                <p className="text-sm text-muted">
                  Joined {new Date(m.joinedAt).toLocaleString()}
                  {m.leftAt ? ` · left ${new Date(m.leftAt).toLocaleString()}` : ""}
                </p>
                <p className="text-xs text-muted">
                  Default expenses after join:{" "}
                  {defaultSplitMembers([m], new Date().toISOString()).length ? "included from join time" : ""}
                </p>
              </div>
              {isAdmin && !readOnly ? (
                <div className="flex flex-wrap gap-2">
                  {m.status === "active" ? (
                    <button
                      className="btn btn-ghost"
                      onClick={async () => {
                        const { trip: next } = await tripsApi.members(code, {
                          memberId: m.id,
                          action: "leave",
                        });
                        applyTrip(next);
                      }}
                    >
                      Mark left
                    </button>
                  ) : (
                    <button
                      className="btn btn-ghost"
                      onClick={async () => {
                        const { trip: next } = await tripsApi.members(code, {
                          memberId: m.id,
                          action: "reactivate",
                        });
                        applyTrip(next);
                      }}
                    >
                      Reactivate
                    </button>
                  )}
                  {m.role === "member" ? (
                    <button
                      className="btn btn-ghost"
                      onClick={async () => {
                        const { trip: next } = await tripsApi.members(code, {
                          memberId: m.id,
                          action: "make_admin",
                        });
                        applyTrip(next);
                      }}
                    >
                      Make admin
                    </button>
                  ) : (
                    <button
                      className="btn btn-ghost"
                      onClick={async () => {
                        const { trip: next } = await tripsApi.members(code, {
                          memberId: m.id,
                          action: "make_member",
                        });
                        applyTrip(next);
                      }}
                    >
                      Make member
                    </button>
                  )}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}

      {tab === "settle" && analysis ? (
        <div className="mt-6">
          {trip.status === "open" ? (
            <p className="mb-3 text-sm text-muted">
              Preview while the trip is open. Closing the trip (admin) freezes this as the official wrap-up.
            </p>
          ) : (
            <p className="mb-3 text-sm text-teal">Trip closed. This is the official settlement.</p>
          )}
          <SettlementView trip={trip} analysis={analysis} />
        </div>
      ) : null}

      {!readOnly && tab !== "route" ? (
        <button
          className="btn btn-primary fixed bottom-5 right-5 shadow-lg"
          onClick={() => {
            setEditing(null);
            setShowExpense(true);
            setTab("expenses");
          }}
        >
          <Plus size={18} /> Add expense
        </button>
      ) : null}
    </div>
  );
}
