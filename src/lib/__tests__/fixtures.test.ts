import { describe, expect, it } from "vitest";

import { PoseFrameSchema, ShotCaptureSchema } from "@/lib/contracts";
import { buildCapture } from "@/lib/vision/buildCapture";
import sampleShot from "../../../fixtures/sample-shot.json";
import goodForm from "../../../fixtures/reference/good-form.json";

describe("fixtures", () => {
  it("sample shot matches the ShotCapture contract", () => {
    expect(() => ShotCaptureSchema.parse(sampleShot)).not.toThrow();
  });

  it("reference frames match the PoseFrame contract", () => {
    expect(() => PoseFrameSchema.array().min(1).parse(goodForm)).not.toThrow();
  });

  it("buildCapture output from the sample frames is contract-valid", () => {
    const parsed = ShotCaptureSchema.parse(sampleShot);
    const built = buildCapture(parsed.frames, { view: "side" });
    expect(() => ShotCaptureSchema.parse(built)).not.toThrow();
    expect(built.frames.length).toBeGreaterThan(0);
  });
});
