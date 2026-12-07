"use client";

import { nanoid } from "nanoid";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { MODE_LABELS } from "@/lib/labels";
import { suggestionsFor } from "@/lib/suggestions";
import { TRAVEL_MODES, type Leg, type Stop, type TravelMode } from "@/lib/types";
import { RouteMap } from "./RouteMap";

export function RouteEditor({
  stops,
  legs,
  readOnly,
  onChange,
  onSave,
  saving,
}: {
  stops: Stop[];
  legs: Leg[];
  readOnly: boolean;
  onChange: (stops: Stop[], legs: Leg[]) => void;
  onSave: () => void;
  saving: boolean;
}) {
  const ordered = [...stops].sort((a, b) => a.order - b.order);

  function rebuildLegs(nextStops: Stop[], prevLegs: Leg[]): Leg[] {
    const sorted = [...nextStops].sort((a, b) => a.order - b.order);
    return sorted.slice(0, -1).map((from, i) => {
      const to = sorted[i + 1];
      const existing = prevLegs.find((l) => l.fromStopId === from.id && l.toStopId === to.id);
      return { fromStopId: from.id, toStopId: to.id, mode: existing?.mode ?? "car" };
    });
  }

  function updateStop(id: string, patch: Partial<Stop>) {
    const next = ordered.map((s) => (s.id === id ? { ...s, ...patch } : s));
    onChange(next, rebuildLegs(next, legs));
  }

  function move(id: string, dir: -1 | 1) {
    const idx = ordered.findIndex((s) => s.id === id);
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= ordered.length) return;
    const next = [...ordered];
    const [item] = next.splice(idx, 1);
    next.splice(nextIdx, 0, item);
    const numbered = next.map((s, i) => ({ ...s, order: i }));
    onChange(numbered, rebuildLegs(numbered, legs));
  }

  function insertAfter(index: number) {
    const next = [...ordered];
    next.splice(index + 1, 0, {
      id: nanoid(10),
      name: "New stop",
      order: index + 1,
      arrivalAt: null,
      departureAt: null,
      stayHours: null,
      notes: "",
    });
    const numbered = next.map((s, i) => ({ ...s, order: i }));
    onChange(numbered, rebuildLegs(numbered, legs));
  }

  function remove(id: string) {
    if (ordered.length <= 2) return;
    const numbered = ordered.filter((s) => s.id !== id).map((s, i) => ({ ...s, order: i }));
    onChange(numbered, rebuildLegs(numbered, legs));
  }

  function setMode(fromId: string, toId: string, mode: TravelMode) {
    const nextLegs = legs.map((l) =>
      l.fromStopId === fromId && l.toStopId === toId ? { ...l, mode } : l,
    );
    onChange(ordered, nextLegs);
  }

  return (
    <div className="space-y-4">
      <RouteMap stops={ordered} legs={legs} />
      {ordered.map((stop, i) => {
        const next = ordered[i + 1];
        const leg = next ? legs.find((l) => l.fromStopId === stop.id && l.toStopId === next.id) : null;
        const tips = suggestionsFor(stop.name);
        return (
          <div key={stop.id}>
            <div className="card p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                    {i === 0 ? "Origin" : i === ordered.length - 1 ? "Destination" : `Stop ${i}`}
                  </p>
                  <input
                    className="field mt-1"
                    value={stop.name}
                    disabled={readOnly}
                    onChange={(e) => updateStop(stop.id, { name: e.target.value })}
                    placeholder="City or place"
                  />
                </div>
                {!readOnly ? (
                  <div className="flex gap-1">
                    <button type="button" className="btn btn-ghost px-2" onClick={() => move(stop.id, -1)}>
                      <ArrowUp size={16} />
                    </button>
                    <button type="button" className="btn btn-ghost px-2" onClick={() => move(stop.id, 1)}>
                      <ArrowDown size={16} />
                    </button>
                    <button type="button" className="btn btn-ghost px-2" onClick={() => remove(stop.id)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                ) : null}
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <label className="text-sm">
                  Arrival
                  <input
                    className="field mt-1"
                    type="datetime-local"
                    disabled={readOnly}
                    value={toLocal(stop.arrivalAt)}
                    onChange={(e) => updateStop(stop.id, { arrivalAt: fromLocal(e.target.value) })}
                  />
                </label>
                <label className="text-sm">
                  Departure
                  <input
                    className="field mt-1"
                    type="datetime-local"
                    disabled={readOnly}
                    value={toLocal(stop.departureAt)}
                    onChange={(e) => updateStop(stop.id, { departureAt: fromLocal(e.target.value) })}
                  />
                </label>
                <label className="text-sm">
                  Stay (hours)
                  <input
                    className="field mt-1"
                    type="number"
                    min={0}
                    disabled={readOnly}
                    value={stop.stayHours ?? ""}
                    onChange={(e) =>
                      updateStop(stop.id, {
                        stayHours: e.target.value === "" ? null : Number(e.target.value),
                      })
                    }
                  />
                </label>
              </div>
              <label className="mt-3 block text-sm">
                Notes
                <textarea
                  className="field mt-1 min-h-16"
                  disabled={readOnly}
                  value={stop.notes}
                  onChange={(e) => updateStop(stop.id, { notes: e.target.value })}
                />
              </label>
              {stop.name ? (
                <div className="mt-3 rounded-xl bg-[#f6eee3] p-3 text-sm">
                  <p className="font-semibold">Local ideas</p>
                  <p className="text-muted">Places: {tips.places.join(" · ")}</p>
                  <p className="text-muted">Food: {tips.food.join(" · ")}</p>
                  <p className="mt-1">{tips.tip}</p>
                </div>
              ) : null}
            </div>
            {next ? (
              <div className="my-2 flex items-center justify-between gap-3 px-2">
                <select
                  className="field max-w-56"
                  disabled={readOnly}
                  value={leg?.mode ?? "car"}
                  onChange={(e) => setMode(stop.id, next.id, e.target.value as TravelMode)}
                >
                  {TRAVEL_MODES.map((m) => (
                    <option key={m} value={m}>
                      {MODE_LABELS[m]}
                    </option>
                  ))}
                </select>
                {!readOnly ? (
                  <button type="button" className="btn btn-ghost" onClick={() => insertAfter(i)}>
                    <Plus size={16} /> Add stop in between
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        );
      })}
      {!readOnly ? (
        <button className="btn btn-teal" onClick={onSave} disabled={saving}>
          {saving ? "Saving route…" : "Save route for everyone"}
        </button>
      ) : null}
    </div>
  );
}

function toLocal(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16);
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocal(value: string): string | null {
  if (!value) return null;
  return new Date(value).toISOString();
}
