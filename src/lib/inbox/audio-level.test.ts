import { describe, expect, it } from "vitest";
import { isSilentTake, peakOf } from "./audio-level";

describe("audio level", () => {
  it("takes the loudest absolute sample", () => {
    expect(peakOf([0, -0.4, 0.2])).toBeCloseTo(0.4);
    expect(peakOf(new Float32Array(8))).toBe(0);
  });

  it("flags digital silence but not room noise", () => {
    expect(isSilentTake(0)).toBe(true);
    expect(isSilentTake(0.00001)).toBe(true);
    expect(isSilentTake(0.02)).toBe(false);
  });
});
