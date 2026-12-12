/**
 * Request/response shapes for the backend's one job: sign-in codes and
 * the reminder opt-in. Per platform-storage/spec.md and reminders/spec.md,
 * the backend SHALL NOT receive or store any obligation, due time,
 * schedule, defect type or case content — so these types intentionally
 * carry nothing beyond an address, a code, and reminder scheduling
 * preferences. Adding a field here that isn't one of those is the kind
 * of change that should stop and ask, not just compile.
 */

export interface SignInRequestCodeBody {
  email: string;
}

export interface SignInVerifyCodeBody {
  email: string;
  code: string;
}

// No email: the route takes the address from the signed-in session.
export interface ReminderPreferenceBody {
  optedIn: boolean;
  dailySendTime?: string; // e.g. "08:00", local to the tenant; required when optedIn
}
