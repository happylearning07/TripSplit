"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";
import { identityForName, loadIdentity, tripsApi } from "@/lib/client";

function JoinForm() {
  const router = useRouter();
  const params = useSearchParams();
  const existing = loadIdentity();
  const [name, setName] = useState("");
  const [code, setCode] = useState((params.get("code") || "").toUpperCase());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function enter(identName: string) {
    setBusy(true);
    setError("");
    const ident = identityForName(identName, true);
    try {
      await tripsApi.join(code.trim().toUpperCase(), ident);
      router.push(`/t/${code.trim().toUpperCase()}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join");
      setBusy(false);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await enter(name);
  }

  return (
    <form onSubmit={onSubmit} className="card mt-6 space-y-3 p-5">
      <label className="block text-sm font-medium">Your name</label>
      <input className="field" value={name} onChange={(e) => setName(e.target.value)} required />
      <label className="block text-sm font-medium">Join code</label>
      <input
        className="field uppercase tracking-[0.2em]"
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        required
        placeholder="RAJASTHAN"
      />
      {existing?.name ? (
        <button
          type="button"
          className="btn btn-ghost w-full"
          disabled={busy || !code}
          onClick={() => {
            setBusy(true);
            setError("");
            const ident = identityForName(existing.name, false);
            tripsApi
              .join(code.trim().toUpperCase(), ident)
              .then(() => router.push(`/t/${code.trim().toUpperCase()}`))
              .catch((err) => {
                setError(err instanceof Error ? err.message : "Could not join");
                setBusy(false);
              });
          }}
        >
          Continue as {existing.name}
        </button>
      ) : null}
      {error ? <p className="text-sm text-terracotta">{error}</p> : null}
      <button className="btn btn-primary w-full" disabled={busy}>
        {busy ? "Joining…" : "Join as a new person"}
      </button>
    </form>
  );
}

export default function JoinPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <Link href="/" className="text-sm text-muted">
        ← Home
      </Link>
      <h1 className="display mt-4 text-4xl">Join a trip</h1>
      <p className="mt-2 text-muted">
        Your join time is stored. You will not be auto-included in earlier expenses. Use a{" "}
        <strong>new browser window or Incognito</strong> for each person so they are not mixed up.
      </p>
      <Suspense>
        <JoinForm />
      </Suspense>
    </div>
  );
}
