"use client";

import { useState, useRef, useCallback } from "react";

type Status = "idle" | "uploading" | "running" | "completed" | "failed";

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState(0);
  const [outputUrl, setOutputUrl] = useState("");
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((f: File) => {
    if (!f.type.match(/^image\/(jpeg|png)$/)) {
      setError("Only JPG and PNG files are supported.");
      return;
    }
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setStatus("idle");
    setError("");
    setOutputUrl("");
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const f = e.dataTransfer.files[0];
      if (f) handleFile(f);
    },
    [handleFile]
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;

    setStatus("uploading");
    setError("");
    setOutputUrl("");

    const form = new FormData();
    form.append("file", file);
    const uploadRes = await fetch("/api/upload", { method: "POST", body: form });
    const uploaded = await uploadRes.json();

    if (!uploadRes.ok) {
      setStatus("failed");
      setError(uploaded.error ?? "Upload failed");
      return;
    }

    const { url: imageUrl, fileId } = uploaded;

    const cleanup = () =>
      fetch("/api/delete", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileId }),
      });

    setStatus("running");
    setProgress(0);

    const runRes = await fetch("/api/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageUrl }),
    });
    const run = await runRes.json();

    if (!runRes.ok) {
      setStatus("failed");
      setError(run.error?.message ?? JSON.stringify(run));
      cleanup();
      return;
    }

    const { runId } = run;
    pollRef.current = setInterval(async () => {
      const pollRes = await fetch(`/api/poll?runId=${runId}`);
      const poll = await pollRes.json();

      setProgress(poll.progress ?? 0);

      if (poll.status === "completed") {
        clearInterval(pollRef.current!);
        setStatus("completed");
        setProgress(100);
        setOutputUrl(poll.outputs?.[0]?.url ?? "");
        cleanup();
      } else if (poll.status === "failed") {
        clearInterval(pollRef.current!);
        setStatus("failed");
        setError(poll.errorMessage ?? "Run failed");
        cleanup();
      }
    }, 3000);
  }

  const isProcessing = status === "uploading" || status === "running";

  const buttonLabel =
    status === "uploading" ? "Uploading…"
    : status === "running" ? "Processing…"
    : "Generate Studio Shot";

  return (
    <main className="min-h-screen bg-neutral-950 text-white flex flex-col items-center justify-center px-4 gap-10">
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-4xl font-bold tracking-tight">Studio Shot</h1>
        <p className="text-neutral-400 text-sm max-w-sm">
          Drop a product photo and FLORA will turn it into a studio-lit shoot.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="w-full max-w-lg flex flex-col gap-4">
        <div
          onClick={() => !isProcessing && inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={onDrop}
          className={[
            "relative w-full rounded-xl border-2 border-dashed transition-colors overflow-hidden",
            isDragging ? "border-white bg-white/5" : "border-neutral-700 hover:border-neutral-500",
            isProcessing ? "cursor-not-allowed opacity-50" : "cursor-pointer",
          ].join(" ")}
          style={{ minHeight: "240px" }}
        >
          {preview ? (
            <img
              src={preview}
              alt="Preview"
              className="w-full max-h-72 object-contain"
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-3 p-10 text-center h-60">
              <svg className="w-10 h-10 text-neutral-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
              </svg>
              <p className="text-sm text-neutral-400">Drop your image here, or click to browse</p>
              <p className="text-xs text-neutral-600">JPG, JPEG, PNG</p>
            </div>
          )}
        </div>

        <input
          ref={inputRef}
          type="file"
          accept=".jpg,.jpeg,.png,image/jpeg,image/png"
          className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
        />

        <button
          type="submit"
          disabled={isProcessing || !file}
          className="rounded-lg bg-white text-black font-semibold py-3 text-sm hover:bg-neutral-200 transition disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {buttonLabel}
        </button>
      </form>

      {status === "running" && (
        <div className="w-full max-w-lg flex flex-col gap-2">
          <div className="w-full bg-neutral-800 rounded-full h-2 overflow-hidden">
            <div
              className="bg-white h-2 rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-neutral-500 text-center">{progress}%</p>
        </div>
      )}

      {status === "completed" && outputUrl && (
        <div className="flex flex-col items-center gap-4">
          <img
            src={outputUrl}
            alt="Studio shot output"
            className="rounded-xl max-w-lg w-full shadow-2xl"
          />
          <a
            href={outputUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-neutral-400 hover:text-white underline underline-offset-2 transition"
          >
            Download full resolution
          </a>
        </div>
      )}

      {status === "failed" && error && (
        <p className="text-red-400 text-sm text-center max-w-sm">{error}</p>
      )}
    </main>
  );
}
