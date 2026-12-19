import { describe, expect, it } from "vitest";
import { checkRotorMount } from "./rotor-mount";

describe("checkRotorMount", () => {
  it("is ok when hub and rotor mounts match", () => {
    expect(
      checkRotorMount(
        { brakeType: "disc", rotorMount: "centerlock" },
        { brakeType: "disc", rotorMount: "centerlock" },
      ),
    ).toEqual({ status: "ok", code: "rotor-mount-match" });
  });

  it("warns and lists an adapter for 6-bolt rotors on a centerlock hub", () => {
    expect(
      checkRotorMount(
        { brakeType: "disc", rotorMount: "centerlock" },
        { brakeType: "disc", rotorMount: "6-bolt" },
      ),
    ).toEqual({
      status: "warning",
      code: "rotor-mount-adapter-needed",
      extraParts: ["rotor-adapter:centerlock-to-6-bolt"],
    });
  });

  it("warns and lists 6-bolt rotors for centerlock rotors on a 6-bolt hub", () => {
    expect(
      checkRotorMount(
        { brakeType: "disc", rotorMount: "6-bolt" },
        { brakeType: "disc", rotorMount: "centerlock" },
      ),
    ).toEqual({
      status: "warning",
      code: "rotor-mount-rotors-needed",
      extraParts: ["rotors:6-bolt"],
    });
  });

  it("does not apply when either side is rim brake", () => {
    expect(
      checkRotorMount({ brakeType: "rim" }, { brakeType: "disc", rotorMount: "6-bolt" }),
    ).toEqual({ status: "ok", code: "rotor-mount-not-applicable" });
    expect(
      checkRotorMount({ brakeType: "disc", rotorMount: "6-bolt" }, { brakeType: "rim" }).status,
    ).toBe("ok");
  });

  it("is unknown when a part or a disc mount is missing", () => {
    expect(checkRotorMount(undefined, { brakeType: "disc", rotorMount: "6-bolt" })).toEqual({
      status: "unknown",
      code: "rotor-mount-unknown",
    });
    expect(
      checkRotorMount({ brakeType: "disc" }, { brakeType: "disc", rotorMount: "6-bolt" }).status,
    ).toBe("unknown");
    expect(
      checkRotorMount({ brakeType: "disc", rotorMount: "6-bolt" }, { brakeType: "disc" }).status,
    ).toBe("unknown");
  });
});
