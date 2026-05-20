import { NextRequest, NextResponse } from "next/server";

export async function DELETE(req: NextRequest) {
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  if (!privateKey) return NextResponse.json({ error: "Missing ImageKit key" }, { status: 500 });

  const { fileId } = await req.json();
  if (!fileId) return NextResponse.json({ error: "fileId required" }, { status: 400 });

  const auth = Buffer.from(`${privateKey}:`).toString("base64");
  const res = await fetch(`https://api.imagekit.io/v1/files/${fileId}`, {
    method: "DELETE",
    headers: { Authorization: `Basic ${auth}` },
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    return NextResponse.json({ error: data.message ?? "Delete failed" }, { status: res.status });
  }

  return new NextResponse(null, { status: 204 });
}
