"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CATEGORY_LABELS } from "@/lib/labels";
import { formatMoney } from "@/lib/money";
import type { Trip, TripAnalysis } from "@/lib/types";

const COLORS = ["#c24d1f", "#1b6460", "#c4922a", "#8a5a44", "#3d6b9f", "#6b5e52"];

export function SettlementView({ trip, analysis }: { trip: Trip; analysis: TripAnalysis }) {
  const catData = analysis.byCategory.map((c) => ({
    name: CATEGORY_LABELS[c.category],
    value: c.amountPaise / 100,
  }));
  const dayData = analysis.byDay.map((d) => ({
    name: d.date.slice(5),
    value: d.amountPaise / 100,
  }));

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Total trip cost" value={formatMoney(analysis.totalPaise, trip.currency)} />
        <Stat label="People" value={String(trip.members.length)} />
        <Stat label="Settlement payments" value={String(analysis.payments.length)} />
      </div>

      <div className="card p-4">
        <h3 className="display text-2xl">Who paid vs who consumed</h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-muted">
                <th className="py-2">Person</th>
                <th>Paid</th>
                <th>Consumed</th>
                <th>Net</th>
              </tr>
            </thead>
            <tbody>
              {analysis.perPerson.map((p) => (
                <tr key={p.memberId} className="border-t border-line">
                  <td className="py-2 font-medium">{p.name}</td>
                  <td>{formatMoney(p.paidPaise, trip.currency)}</td>
                  <td>{formatMoney(p.consumedPaise, trip.currency)}</td>
                  <td className={p.netPaise >= 0 ? "text-teal" : "text-terracotta"}>
                    {p.netPaise >= 0 ? "is owed " : "owes "}
                    {formatMoney(Math.abs(p.netPaise), trip.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-4">
          <h3 className="display text-2xl">Category breakdown</h3>
          {catData.length === 0 ? (
            <p className="empty mt-3">No expenses yet.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={catData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80}>
                    {catData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => `₹${Number(v ?? 0).toFixed(2)}`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
        <div className="card p-4">
          <h3 className="display text-2xl">Day-wise spend</h3>
          {dayData.length === 0 ? (
            <p className="empty mt-3">No expenses yet.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer>
                <BarChart data={dayData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#d8c8b4" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip formatter={(v) => `₹${Number(v ?? 0).toFixed(2)}`} />
                  <Bar dataKey="value" fill="#1b6460" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="card p-4">
        <h3 className="display text-2xl">Minimised settlement</h3>
        <p className="mt-1 text-sm text-muted">
          Circular debts are netted first, then we match largest debtor to largest creditor.
        </p>
        {analysis.payments.length === 0 ? (
          <p className="empty mt-3">Everyone is already even.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {analysis.payments.map((p, i) => (
              <li key={i} className="rounded-xl bg-[#f6eee3] px-4 py-3">
                <strong>{p.fromName}</strong> pays <strong>{p.toName}</strong>{" "}
                {formatMoney(p.amountPaise, trip.currency)}
              </li>
            ))}
          </ul>
        )}
        <button
          className="btn btn-ghost mt-4"
          onClick={() => {
            const text = analysis.payments
              .map((p) => `${p.fromName} pays ${p.toName} ${formatMoney(p.amountPaise, trip.currency)}`)
              .join("\n");
            navigator.clipboard.writeText(text || "Everyone is even.");
          }}
        >
          Copy settlement
        </button>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
      <p className="display mt-1 text-2xl">{value}</p>
    </div>
  );
}
