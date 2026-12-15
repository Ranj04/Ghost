"use server";

// Live-capture analysis runs server-side: analyzeShot is pure pose math, but
// coachFlaw reads You.com/Tavily/Nebius keys from the environment, so the whole
// step must run on the server (keys never reach the client).
import { analyzeShot, coachFlaw } from "@/lib/core";
import {
  ShotCaptureSchema,
  type AnalysisResult,
  type CoachingResult,
  type ShotCapture,
} from "@/lib/contracts";
import { clientIpFrom, createRateLimiter } from "@/lib/rateLimit";
import { headers } from "next/headers";

const RATE_LIMIT_ERROR =
  "Too many analyses right now. Please wait a minute and try again.";
const INVALID_CAPTURE_ERROR = "That capture is too large or malformed.";

const perIpLimiter = createRateLimiter({ limit: 10, windowMs: 60_000 });
const globalLimiter = createRateLimiter({ limit: 120, windowMs: 60_000 });

type AnalyzeAndCoachResult =
  | {
      ok: true;
      analysis: AnalysisResult;
      coaching: CoachingResult;
    }
  | { ok: false; error: string };

export async function analyzeAndCoach(
  capture: ShotCapture,
): Promise<AnalyzeAndCoachResult> {
  const ip = clientIpFrom(await headers());
  const ipLimit = perIpLimiter.check(ip);
  if (!ipLimit.allowed) {
    return { ok: false, error: RATE_LIMIT_ERROR };
  }

  const globalLimit = globalLimiter.check("global");
  if (!globalLimit.allowed) {
    return { ok: false, error: RATE_LIMIT_ERROR };
  }

  const parsed = ShotCaptureSchema.safeParse(capture);
  if (!parsed.success) {
    return { ok: false, error: INVALID_CAPTURE_ERROR };
  }

  const analysis = await analyzeShot(parsed.data);
  const coaching = await coachFlaw(analysis.topFlaw);
  return { ok: true, analysis, coaching };
}
