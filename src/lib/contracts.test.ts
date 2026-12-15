import { describe, expect, it } from "vitest";

import {
  MAX_CAPTURE_FRAMES,
  MAX_KEYPOINTS_PER_FRAME,
  ShotCaptureSchema,
} from "@/lib/contracts";
import sampleShot from "../../fixtures/sample-shot.json";

describe("ShotCaptureSchema payload limits", () => {
  it("accepts the sample shot fixture", () => {
    expect(ShotCaptureSchema.safeParse(sampleShot).success).toBe(true);
  });

  it("rejects 601 frames", () => {
    const capture = {
      ...sampleShot,
      frames: Array.from(
        { length: MAX_CAPTURE_FRAMES + 1 },
        () => sampleShot.frames[0],
      ),
    };

    expect(ShotCaptureSchema.safeParse(capture).success).toBe(false);
  });

  it("rejects 65 keypoints in one frame", () => {
    const capture = {
      ...sampleShot,
      frames: [
        {
          ...sampleShot.frames[0],
          keypoints: Array.from(
            { length: MAX_KEYPOINTS_PER_FRAME + 1 },
            () => sampleShot.frames[0].keypoints[0],
          ),
        },
      ],
    };

    expect(ShotCaptureSchema.safeParse(capture).success).toBe(false);
  });
});
