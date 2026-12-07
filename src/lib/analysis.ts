import { computeBreakdown, minimiseSettlement } from "./settlement";
import type { ExpenseCategory, Trip, TripAnalysis } from "./types";

export function analyseTrip(trip: Trip): TripAnalysis {
  const totalPaise = trip.expenses.reduce((s, e) => s + e.amountPaise, 0);
  const perPerson = computeBreakdown(trip.members, trip.expenses);
  const catMap = new Map<ExpenseCategory, number>();
  const dayMap = new Map<string, number>();
  for (const e of trip.expenses) {
    catMap.set(e.category, (catMap.get(e.category) ?? 0) + e.amountPaise);
    const day = e.date.slice(0, 10);
    dayMap.set(day, (dayMap.get(day) ?? 0) + e.amountPaise);
  }
  const byCategory = [...catMap.entries()]
    .map(([category, amountPaise]) => ({ category, amountPaise }))
    .sort((a, b) => b.amountPaise - a.amountPaise);
  const byDay = [...dayMap.entries()]
    .map(([date, amountPaise]) => ({ date, amountPaise }))
    .sort((a, b) => a.date.localeCompare(b.date));
  return {
    totalPaise,
    perPerson,
    byCategory,
    byDay,
    payments: minimiseSettlement(perPerson),
  };
}
