import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  if (!privateKey) return NextResponse.json({ error: "Missing ImageKit key" }, { status: 500 });

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });

  const upload = new FormData();
  upload.append("file", file);
  upload.append("fileName", file.name);

  const auth = Buffer.from(`${privateKey}:`).toString("base64");
  const res = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
    method: "POST",
    headers: { Authorization: `Basic ${auth}` },
    body: upload,
  });

  const data = await res.json();
  if (!res.ok) return NextResponse.json({ error: data.message ?? "Upload failed" }, { status: res.status });
  return NextResponse.json({ url: data.url, fileId: data.fileId });
}
