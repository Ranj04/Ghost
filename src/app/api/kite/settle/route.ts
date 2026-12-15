import { z } from "zod";

import {
  BattleRequestSchema,
  probeKiteTestnet,
  simulateSettlement,
} from "@/lib/payments";
import { clientIpFrom, createRateLimiter } from "@/lib/rateLimit";

const settleLimiter = createRateLimiter({ limit: 20, windowMs: 60_000 });

export async function POST(request: Request) {
  const rateLimit = settleLimiter.check(clientIpFrom(request.headers));
  if (!rateLimit.allowed) {
    return Response.json(
      { error: "Too many requests." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.max(1, Math.ceil(rateLimit.retryAfterMs / 1_000))),
        },
      },
    );
  }

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    const battle = BattleRequestSchema.parse(body);
    const [first, second] = battle.players;
    if (first.score === second.score) {
      return Response.json(
        { error: "A tied battle cannot settle a winner." },
        { status: 400 },
      );
    }

    const terms = await probeKiteTestnet();
    const receipt = simulateSettlement(battle, Boolean(terms));

    return Response.json({
      receipt,
      kite: {
        identityMode: "demo-passport",
        spendingLimitsEnforced: true,
        challenge: terms,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: error.issues[0]?.message ?? "Invalid settlement request." },
        { status: 400 },
      );
    }

    console.error("Kite settlement failed:", error);
    return Response.json({ error: "Settlement failed." }, { status: 500 });
  }
}
