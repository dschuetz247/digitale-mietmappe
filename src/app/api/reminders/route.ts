import { NextResponse } from "next/server";
import { auth } from "@/auth";
import type { ReminderPreferenceBody } from "@/lib/backend-types";
import { reminderStore } from "@/lib/reminders/store";

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Registers or clears the daily-reminder opt-in (task 4.3's sign-in
 * step calls this). Declining is the same request shape as opting in
 * turned off (`optedIn: false`) -- treated as a removal rather than a
 * stored "no", since holding an address for someone who isn't a
 * participant is exactly the retention reminders/spec.md rules out.
 *
 * The address comes from the signed-in session, never the request
 * body: accepting it from the body let anyone sign strangers up for
 * daily mail they never consented to, and mail nobody asked for is
 * what gets a sending domain marked as spam -- the domain the sign-in
 * code also depends on (design.md D7).
 */
export async function POST(request: Request) {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return NextResponse.json({ error: "sign-in required" }, { status: 401 });
  }

  const body = (await request.json()) as ReminderPreferenceBody;

  if (!body?.optedIn) {
    await reminderStore.remove(email);
    return NextResponse.json({ ok: true });
  }

  if (!body.dailySendTime || !HHMM.test(body.dailySendTime)) {
    return NextResponse.json({ error: "dailySendTime must be HH:MM" }, { status: 400 });
  }

  await reminderStore.upsert({ email, optedIn: true, dailySendTime: body.dailySendTime });
  return NextResponse.json({ ok: true });
}
