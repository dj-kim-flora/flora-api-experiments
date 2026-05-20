import { NextRequest, NextResponse } from "next/server";

const BASE = "https://app.flora.ai";
const SLUG = process.env.FLORA_TECHNIQUE_SLUG ?? "studio-shot";

export async function GET(req: NextRequest) {
  const apiKey = process.env.FLORA_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Missing API key" }, { status: 500 });

  const runId = req.nextUrl.searchParams.get("runId");
  if (!runId) return NextResponse.json({ error: "runId required" }, { status: 400 });

  const res = await fetch(`${BASE}/api/v1/techniques/${SLUG}/runs/${runId}`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });

  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}
