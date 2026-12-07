"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, MapPinned, Receipt, Users, Wallet } from "lucide-react";
import { nanoid } from "nanoid";
import { saveIdentity, tripsApi } from "@/lib/client";
import { DEMO_JOIN_CODE, DEMO_PERSONAS } from "@/lib/seed";

export default function Home() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function openDemo(id: string, name: string) {
    setBusy(id);
    setError("");
    saveIdentity({ id, name });
    try {
      await tripsApi.join(DEMO_JOIN_CODE, { id, name });
      router.push(`/t/${DEMO_JOIN_CODE}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open demo");
      setBusy(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:pt-12">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-terracotta text-white display text-lg">
            TS
          </div>
          <span className="display text-2xl">TripSplit</span>
        </div>
        <div className="flex gap-2">
          <Link href="/join" className="btn btn-ghost">
            Join a trip
          </Link>
          <Link href="/create" className="btn btn-primary">
            Create trip
          </Link>
        </div>
      </header>

      <section className="mt-12 grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="chip">GDG IIT Patna · group travel, settled properly</p>
          <h1 className="display mt-4 text-4xl leading-tight sm:text-6xl">
            Plan the stops.
            <br />
            Split the spend.
            <br />
            <span className="text-terracotta">Nobody does maths at midnight.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted">
            A collaborative trip board for routes with many stops, friends who join late or leave
            early, and a fair settlement that uses as few payments as possible.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/create" className="btn btn-primary">
              Start a trip <ArrowRight size={16} />
            </Link>
            <Link href="/join" className="btn btn-ghost">
              I have a join code
            </Link>
          </div>
          {error ? <p className="mt-3 text-sm text-terracotta">{error}</p> : null}
        </div>

        <div className="card p-5">
          <p className="text-sm font-semibold uppercase tracking-wide text-muted">Pre-filled demo</p>
          <h2 className="display mt-1 text-2xl">Rajasthan Trip</h2>
          <p className="mt-1 text-sm text-muted">
            Delhi → Jaipur → Ajmer → Pushkar → Udaipur · join code{" "}
            <strong>{DEMO_JOIN_CODE}</strong>
          </p>
          <p className="mt-3 text-sm text-muted">
            Open as a persona to see the same live trip. Neha joined on Day 4, so she is not billed
            for the hotel or Day 2 dinner.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {DEMO_PERSONAS.map((p) => (
              <button
                key={p.id}
                className="btn btn-ghost justify-between"
                disabled={busy !== null}
                onClick={() => openDemo(p.id, p.name)}
              >
                <span>
                  <span className="block">{busy === p.id ? "Opening…" : p.name}</span>
                  <span className="block text-xs font-normal text-muted">{p.hint}</span>
                </span>
              </button>
            ))}
          </div>
          <button
            className="btn btn-teal mt-3 w-full"
            disabled={busy !== null}
            onClick={() => {
              const guest = { id: `guest_${nanoid(8)}`, name: "Guest" };
              saveIdentity(guest);
              openDemo(guest.id, guest.name);
            }}
          >
            Join demo as a new guest
          </button>
        </div>
      </section>

      <section className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            icon: MapPinned,
            title: "Multi-stop routes",
            body: "Origin, destination, and as many stops as you like — reorder and change travel modes anytime.",
          },
          {
            icon: Users,
            title: "Late joiners",
            body: "Join time is recorded. People are only in expenses while they are actually on the trip.",
          },
          {
            icon: Receipt,
            title: "Honest splits",
            body: "Equal or exact amounts. Rounding always adds up to the rupee. Fixed costs can be added early.",
          },
          {
            icon: Wallet,
            title: "Clean settlement",
            body: "Net balances, category charts, day-wise spend, and a minimised who-pays-whom plan.",
          },
        ].map((item) => (
          <div key={item.title} className="card p-5">
            <item.icon className="text-teal" size={22} />
            <h3 className="display mt-3 text-xl">{item.title}</h3>
            <p className="mt-2 text-sm text-muted">{item.body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
