"use client";

import { estimateTravelHours, haversineKm, lookupCity } from "@/lib/cities";
import { MODE_EMOJI, MODE_LABELS } from "@/lib/labels";
import type { Leg, Stop, TravelMode } from "@/lib/types";

export function RouteMap({ stops, legs }: { stops: Stop[]; legs: Leg[] }) {
  const ordered = [...stops].sort((a, b) => a.order - b.order);
  const points = ordered.map((s) => ({ stop: s, city: lookupCity(s.name) }));
  const known = points.filter((p) => p.city);
  const width = 640;
  const height = 280;
  const pad = 36;

  let path = "";
  if (known.length >= 2) {
    const lats = known.map((p) => p.city!.lat);
    const lngs = known.map((p) => p.city!.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const dx = Math.max(0.08, maxLng - minLng);
    const dy = Math.max(0.08, maxLat - minLat);
    const coords = known.map((p) => {
      const x = pad + ((p.city!.lng - minLng) / dx) * (width - pad * 2);
      const y = pad + ((maxLat - p.city!.lat) / dy) * (height - pad * 2);
      return { ...p, x, y };
    });
    path = coords.map((c, i) => `${i === 0 ? "M" : "L"} ${c.x} ${c.y}`).join(" ");
    return (
      <div className="card overflow-hidden p-3">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full">
          <rect width={width} height={height} fill="#efe4d3" rx="18" />
          <path d={path} fill="none" stroke="#1b6460" strokeWidth="4" strokeLinecap="round" />
          {coords.map((c) => (
            <g key={c.stop.id}>
              <circle cx={c.x} cy={c.y} r="8" fill="#c24d1f" />
              <text x={c.x} y={c.y - 14} textAnchor="middle" fontSize="12" fill="#1c1612">
                {c.stop.name}
              </text>
            </g>
          ))}
        </svg>
        <LegHints ordered={ordered} legs={legs} />
      </div>
    );
  }

  return (
    <div className="card p-4">
      <p className="text-sm text-muted">
        Drop known city names (Jaipur, Udaipur, Delhi…) to plot the route. Unknown stops still sit
        on the timeline below.
      </p>
      <LegHints ordered={ordered} legs={legs} />
    </div>
  );
}

function LegHints({ ordered, legs }: { ordered: Stop[]; legs: Leg[] }) {
  return (
    <div className="mt-3 space-y-2">
      {ordered.slice(0, -1).map((from, i) => {
        const to = ordered[i + 1];
        const leg = legs.find((l) => l.fromStopId === from.id && l.toStopId === to.id);
        const mode = (leg?.mode ?? "car") as TravelMode;
        const a = lookupCity(from.name);
        const b = lookupCity(to.name);
        const km = a && b ? Math.round(haversineKm(a, b)) : null;
        const hours = km !== null ? estimateTravelHours(km, mode) : null;
        return (
          <div key={`${from.id}-${to.id}`} className="flex items-center justify-between text-sm">
            <span>
              {MODE_EMOJI[mode]} {from.name} → {to.name}
              <span className="text-muted"> · {MODE_LABELS[mode]}</span>
            </span>
            <span className="text-muted">
              {km !== null ? `${km} km` : "distance n/a"}
              {hours !== null ? ` · ~${hours}h` : ""}
            </span>
          </div>
        );
      })}
    </div>
  );
}
