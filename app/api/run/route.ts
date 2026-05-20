import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";

const BASE = "https://app.flora.ai";
const SLUG = process.env.FLORA_TECHNIQUE_SLUG ?? "studio-shot";

export async function POST(req: NextRequest) {
  const apiKey = process.env.FLORA_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Missing API key" }, { status: 500 });

  const { imageUrl } = await req.json();
  if (!imageUrl || typeof imageUrl !== "string") {
    return NextResponse.json({ error: "imageUrl required" }, { status: 400 });
  }

  const res = await fetch(`${BASE}/api/v1/techniques/${SLUG}/runs`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      inputs: [{ id: "image", type: "imageUrl", value: imageUrl }],
      mode: "async",
      idempotency_key: uuidv4(),
    }),
  });

  const data = await res.json();
  if (!res.ok) return NextResponse.json(data, { status: res.status });
  return NextResponse.json(data, { status: 201 });
}
