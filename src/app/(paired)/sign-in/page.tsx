"use client";

import { useEffect, useState, type FormEvent } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cardVariants } from "@/components/ui/card";
import { MAX_CODE_ATTEMPTS, RESEND_COOLDOWN_SECONDS } from "@/lib/auth/code-limits";
import type { ReminderPreferenceBody } from "@/lib/backend-types";
import { de } from "@/lib/strings/de";
import Link from "next/link";

const t = de.signIn;

/**
 * "Gerät koppeln", not "Anmelden" (C71) -- pairs a device with an
 * address; there is no account, no password and no session to end.
 * Every string on this screen lives in the string resource.
 *
 * Two steps, one screen, no magic link (task 4.1): request a code,
 * then enter it in this same tab. The reminder opt-in (4.3) is offered
 * only after a successful sign-in, and defaults to off -- signing in
 * itself never touches /api/reminders.
 *
 * The server's limits (src/lib/auth/code-limits.ts) never say which of
 * them refused a request, since that would reveal whether the address
 * has a code pending. So this page tracks them for its own requests:
 * it counts its own failed attempts, says the code is locked once they
 * reach the limit, and holds back "send" until the resend cooldown has
 * passed -- otherwise that request would be silently ignored.
 */

type Step = "email" | "code" | "reminder-optin" | "done";

export default function SignInPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lastRequest, setLastRequest] = useState<{ email: string; at: number } | null>(null);
  // Only read once lastRequest is set, which also sets this.
  const [now, setNow] = useState(0);

  const cooldownLeft =
    lastRequest && lastRequest.email === email.trim().toLowerCase()
      ? Math.max(0, Math.ceil((lastRequest.at + RESEND_COOLDOWN_SECONDS * 1000 - now) / 1000))
      : 0;
  const locked = failedAttempts >= MAX_CODE_ATTEMPTS;

  useEffect(() => {
    if (cooldownLeft === 0) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [cooldownLeft]);

  async function sendCode(): Promise<boolean> {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const res = await fetch("/api/sign-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      // The server has a code on file for this address from here on,
      // even if sending it failed, so the cooldown starts -- except for
      // a 400: the request was refused before anything was saved, and
      // the tenant has to be able to correct the address straight away.
      if (res.status !== 400) {
        const at = Date.now();
        setLastRequest({ email: email.trim().toLowerCase(), at });
        setNow(at);
      }
      if (res.status === 429) {
        // Vercel's per-IP firewall limit
        // (scripts/vercel-firewall-sign-in-rate-limit.sh), answered at
        // the edge with its own body, so there's no error field to show.
        setError(t.tooManyRequests);
        return false;
      }
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(body?.error ?? t.codeSendFailed);
        return false;
      }
      setFailedAttempts(0);
      setCode("");
      return true;
    } catch {
      // task 4.4: no network reaches here as a thrown fetch failure,
      // never a silent no-op.
      setError(de.common.networkRequired);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function requestCode(e: FormEvent) {
    e.preventDefault();
    if (await sendCode()) setStep("code");
  }

  async function requestNewCode() {
    if (await sendCode()) setNotice(t.newCodeSent);
  }

  async function verifyCode(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const result = await signIn("credentials", { email, code, redirect: false });
      if (!result || result.error) {
        const attempts = failedAttempts + 1;
        setFailedAttempts(attempts);
        // Deliberately the same message whether the code was wrong,
        // expired, already used, or locked by someone else's guesses
        // (platform-storage/spec.md: doesn't reveal whether the address
        // is known). Only this tab's own count decides the second one.
        setError(attempts >= MAX_CODE_ATTEMPTS ? t.codeLocked : t.codeInvalid);
        return;
      }
      setStep("reminder-optin");
    } catch {
      setError(de.common.networkRequired);
    } finally {
      setBusy(false);
    }
  }

  function finishOptIn(optedIn: boolean) {
    if (optedIn) {
      // No address in the body: the route takes it from the session
      // signIn() just established. A failed opt-in isn't sign-in's
      // problem to solve, so it fails quietly here.
      const body: ReminderPreferenceBody = { optedIn: true, dailySendTime: "08:00" };
      fetch("/api/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }).catch(() => {});
    }
    setStep("done");
    router.push("/");
  }

  if (step === "reminder-optin") {
    return (
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-4 px-4 py-6">
        <div className={`${cardVariants()} flex flex-col gap-3`}>
          <p className="font-heading text-lg font-semibold">{t.reminderQuestion}</p>
          <p className="text-muted-foreground text-sm">{t.reminderExplanation}</p>
          <div className="flex gap-3">
            <Button onClick={() => finishOptIn(true)}>{t.reminderYes}</Button>
            <Button variant="outline" onClick={() => finishOptIn(false)}>
              {t.reminderNo}
            </Button>
          </div>
        </div>
      </main>
    );
  }

  const cooldownHint =
    cooldownLeft > 0 ? <p className="text-muted-foreground text-sm">{t.newCodeIn(cooldownLeft)}</p> : null;

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-4 px-4 py-6">
      <h1 className="text-gradient mt-4 text-4xl leading-tight font-bold">{t.heading}</h1>
      <p className="text-muted-foreground">{t.intro}</p>

      {step === "email" && (
        <form onSubmit={requestCode} className={`${cardVariants()} flex flex-col gap-3`}>
          <label htmlFor="email">{t.emailLabel}</label>
          <Input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
          <p className="text-muted-foreground text-sm">{de.common.networkRequired}</p>
          <Button type="submit" size="pill" disabled={busy || cooldownLeft > 0}>
            {t.sendCode}
          </Button>
          {cooldownHint}
        </form>
      )}

      {step === "code" && (
        <form onSubmit={verifyCode} className={`${cardVariants()} flex flex-col gap-3`}>
          <label htmlFor="code">{t.codeLabel}</label>
          <Input
            id="code"
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            disabled={locked}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoComplete="one-time-code"
            className="font-heading h-14 text-center text-2xl tracking-[0.5em] tabular-nums"
          />
          <Button type="submit" size="pill" disabled={busy || locked}>
            {t.confirmCode}
          </Button>
          <Button
            type="button"
            size="pill"
            variant={locked ? "default" : "outline"}
            disabled={busy || cooldownLeft > 0}
            onClick={requestNewCode}
          >
            {t.newCode}
          </Button>
          {cooldownHint}
        </form>
      )}

      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm">
          {notice}
        </p>
      )}
      {step === "email" && (
        <div className="glass-solid flex flex-col gap-3 rounded-3xl p-5">
          <p className="text-muted-foreground text-sm">{de.demo.buttonHint}</p>
          <Link
            href="/demo"
            className="border-input bg-input/30 hover:bg-input/50 inline-flex h-10 items-center justify-center rounded-full border px-4 text-sm font-medium transition-colors"
          >
            {de.demo.button}
          </Link>
        </div>
      )}
    </main>
  );
}
