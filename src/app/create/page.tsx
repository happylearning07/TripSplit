"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { identityForName, loadIdentity, tripsApi } from "@/lib/client";

export default function CreateTripPage() {
  const router = useRouter();
  const existing = loadIdentity();
  const [name, setName] = useState(existing?.name ?? "");
  const [tripName, setTripName] = useState("");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const ident = identityForName(name);
    try {
      const { trip } = await tripsApi.create(
        { name: tripName, origin, destination, startDate, endDate, currency },
        ident,
      );
      router.push(`/t/${trip.joinCode}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create trip");
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <Link href="/" className="text-sm text-muted">
        ← Home
      </Link>
      <h1 className="display mt-4 text-4xl">Create a trip</h1>
      <p className="mt-2 text-muted">You become the trip admin. Share the join code after you save.</p>
      <form onSubmit={onSubmit} className="card mt-6 space-y-3 p-5">
        <label className="block text-sm font-medium">Your name</label>
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} required />
        <label className="block text-sm font-medium">Trip name</label>
        <input className="field" value={tripName} onChange={(e) => setTripName(e.target.value)} required placeholder="Rajasthan Trip" />
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium">Origin</label>
            <input className="field mt-1" value={origin} onChange={(e) => setOrigin(e.target.value)} required />
          </div>
          <div>
            <label className="block text-sm font-medium">Destination</label>
            <input className="field mt-1" value={destination} onChange={(e) => setDestination(e.target.value)} required />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium">Start</label>
            <input className="field mt-1" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
          </div>
          <div>
            <label className="block text-sm font-medium">End</label>
            <input className="field mt-1" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
          </div>
        </div>
        <label className="block text-sm font-medium">Base currency</label>
        <select className="field" value={currency} onChange={(e) => setCurrency(e.target.value)}>
          <option value="INR">INR · ₹</option>
          <option value="USD">USD · $</option>
          <option value="EUR">EUR · €</option>
        </select>
        {error ? <p className="text-sm text-terracotta">{error}</p> : null}
        <button className="btn btn-primary w-full" disabled={busy}>
          {busy ? "Creating…" : "Create trip"}
        </button>
      </form>
    </div>
  );
}
