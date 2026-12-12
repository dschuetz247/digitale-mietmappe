import { NextResponse } from "next/server";
import { sendDueReminders } from "@/lib/reminders/send";

/**
 * Task 11.1: what an external scheduler calls to run the daily sender
 * (there is no cron inside this codebase -- see send.ts's own
 * comment). Requires a bearer token matching REMINDERS_CRON_SECRET;
 * without one configured, every request is refused rather than
 * defaulting open -- an unauthenticated mass-send endpoint would let
 * anyone on the internet spend the email quota and spam every
 * participant.
 */
export async function POST(request: Request) {
  const secret = process.env.REMINDERS_CRON_SECRET;
  const provided = request.headers.get("authorization");
  if (!secret || provided !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const result = await sendDueReminders();
  return NextResponse.json(result);
}
