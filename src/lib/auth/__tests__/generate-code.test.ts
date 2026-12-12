import { generateSixDigitCode } from "@/lib/auth/generate-code";

describe("generateSixDigitCode", () => {
  it("always produces exactly six digits, zero-padded", () => {
    for (let i = 0; i < 200; i++) {
      const code = generateSixDigitCode();
      expect(code).toMatch(/^\d{6}$/);
    }
  });
});
