import { NextResponse } from "next/server";
import { reminderStore } from "@/lib/reminders/store";
import { de } from "@/lib/strings/de";

/**
 * Task 11.2: one-click unsubscribe. Accepts both GET (a tenant
 * manually following the link) and POST (RFC 8058's
 * List-Unsubscribe-Post -- what Gmail/Outlook's own "Unsubscribe"
 * button actually sends, without ever opening this page). Neither
 * touches the auth code store or the session: unsubscribing SHALL NOT
 * prevent signing in again.
 */
async function unsubscribe(request: Request): Promise<Response> {
  const email = new URL(request.url).searchParams.get("email");
  if (!email) {
    return NextResponse.json({ error: "email is required" }, { status: 400 });
  }

  await reminderStore.remove(email);
  return new NextResponse(de.mail.unsubscribed, {
    status: 200,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

export async function GET(request: Request) {
  return unsubscribe(request);
}

export async function POST(request: Request) {
  return unsubscribe(request);
}
