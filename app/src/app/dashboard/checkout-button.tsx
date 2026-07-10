"use client";

import { useState } from "react";

// Not a server-action form like the other dashboard buttons — this has to
// call the Checkout API route directly and follow the redirect URL Stripe
// returns, which useActionState/form actions have no way to express.
export function CheckoutButton({ planId, label }: { planId: string; label: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      });
      const data = (await res.json()) as { url?: string; redeemed?: boolean; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not start checkout");
      // A partner-gifted credit skips Stripe entirely (see api/stripe/checkout)
      // and finalizes the plan server-side — nothing to redirect to but the
      // dashboard itself.
      if (data.redeemed) {
        window.location.href = "/dashboard?checkout=success";
        return;
      }
      if (!data.url) throw new Error(data.error ?? "Could not start checkout");
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout");
      setPending(false);
    }
  }

  return (
    <div className="mt-4 flex items-center gap-3">
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        className="btn-primary disabled:cursor-not-allowed"
      >
        {pending ? "Redirecting…" : label}
      </button>
      {error && <span className="text-sm text-red-600">{error}</span>}
    </div>
  );
}
