/**
 * Guesses allowed against one code before it stops verifying, even with
 * the right digits. Without a limit, all million codes can be tried
 * within the TTL. Five leaves room for typos and gives an attacker a
 * 1-in-200,000 chance per code.
 */
export const MAX_CODE_ATTEMPTS = 5;

/**
 * How long after a code is issued before another can be requested for
 * the same address. Stops the request endpoint being used to flood a
 * stranger's inbox, and stops a locked code being swapped for a fresh
 * one (and five fresh guesses) straight away. The sign-in page imports
 * this too, and disables its buttons for the same time.
 */
export const RESEND_COOLDOWN_SECONDS = 60;

export interface CodeStoreLimits {
  maxAttempts: number;
  resendCooldownMs: number;
}

export const defaultCodeStoreLimits: CodeStoreLimits = {
  maxAttempts: MAX_CODE_ATTEMPTS,
  resendCooldownMs: RESEND_COOLDOWN_SECONDS * 1000,
};
