/** A six-digit numeric code, zero-padded (platform-storage/spec.md). */
export function generateSixDigitCode(): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
  return n.toString().padStart(6, "0");
}

export const CODE_TTL_MINUTES = 10;
