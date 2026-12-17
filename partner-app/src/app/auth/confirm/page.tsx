import { confirmToken } from "./actions";

// Verify-on-click confirmation landing. Invite / recovery emails link here
// with token_hash + type (see SETUP.md's "Invite user" template + the
// redirectTo in inviteDirector / inviteTeamPartner). We deliberately do NOT
// verify on GET: Supabase one-time tokens are single-use, and email link
// scanners (Gmail especially) pre-fetch the URL to scan it, which consumes
// the token before the real user ever clicks — the user then lands on a
// dead link. Rendering a button and verifying only inside confirmToken()
// (a POST, which scanners don't trigger) keeps the token intact until the
// human clicks. Replaces the old route.ts GET handler.
export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const tokenHash = typeof sp.token_hash === "string" ? sp.token_hash : "";
  const type = typeof sp.type === "string" ? sp.type : "";
  const next = typeof sp.next === "string" ? sp.next : "/dashboard";
  const missing = !tokenHash || !type;

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center p-8">
      <h1 className="brand-heading mb-2 text-xl font-semibold">Confirm your account</h1>
      {missing ? (
        <p className="text-sm text-red-600">
          This link is missing information. Please open the most recent link from your email, or
          request a new one.
        </p>
      ) : (
        <>
          <p className="text-muted mb-6 text-sm">
            For your security, click below to continue. This quick step keeps your one-time link
            from being used up by automated email scanners.
          </p>
          <form action={confirmToken}>
            <input type="hidden" name="token_hash" value={tokenHash} />
            <input type="hidden" name="type" value={type} />
            <input type="hidden" name="next" value={next} />
            <button type="submit" className="btn-primary w-full">
              Confirm &amp; continue
            </button>
          </form>
        </>
      )}
    </main>
  );
}
