import { describe, expect, it } from "vitest";
import { checkDrivetrainSpeeds } from "./drivetrain-speeds";

describe("checkDrivetrainSpeeds", () => {
  it("is ok when speeds match", () => {
    expect(checkDrivetrainSpeeds(12, 12)).toEqual({ status: "ok", code: "speeds-match" });
  });

  it("is incompatible when speeds differ", () => {
    expect(checkDrivetrainSpeeds(11, 12)).toEqual({
      status: "incompatible",
      code: "speeds-mismatch",
    });
  });

  it.each([
    [undefined, 12],
    [12, undefined],
    [undefined, undefined],
  ])("is unknown when a speed count is missing (%s, %s)", (a, b) => {
    expect(checkDrivetrainSpeeds(a, b)).toEqual({ status: "unknown", code: "speeds-unknown" });
  });
});
