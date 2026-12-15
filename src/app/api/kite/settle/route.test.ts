import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/payments", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/payments")>();
  return { ...actual, probeKiteTestnet: vi.fn(async () => null) };
});

const player = (id: string, score: number) => ({
  id,
  name: id,
  score,
  passportId: `passport-${id}`,
  spendingLimit: 5,
});

function post(body: string, ip: string) {
  return new Request("http://localhost/api/kite/settle", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body,
  });
}

describe("POST /api/kite/settle", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("settles a decided battle without calling the network", async () => {
    const { POST } = await import("./route");
    const res = await POST(
      post(JSON.stringify({ stake: 1, players: [player("a", 80), player("b", 60)] }), "10.0.0.1"),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.receipt.winnerId).toBe("a");
  });

  it("returns 400 with a clear message for a tie", async () => {
    const { POST } = await import("./route");
    const res = await POST(
      post(JSON.stringify({ stake: 1, players: [player("a", 70), player("b", 70)] }), "10.0.0.2"),
    );
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("A tied battle cannot settle a winner.");
  });

  it("returns 400 for malformed JSON", async () => {
    const { POST } = await import("./route");
    const res = await POST(post("{not json", "10.0.0.3"));
    expect(res.status).toBe(400);
  });

  it("returns 429 with Retry-After after 20 requests from one IP", async () => {
    const { POST } = await import("./route");
    for (let i = 0; i < 20; i++) {
      await POST(post("{}", "10.0.0.4"));
    }
    const res = await POST(post("{}", "10.0.0.4"));
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("Retry-After"))).toBeGreaterThan(0);
  });
});
