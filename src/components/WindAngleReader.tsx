"use client";

import { useEffect, useRef, useState } from "react";
import { windFromCompassDeg } from "@/lib/clubs";
import { pangyaAngleLabel } from "./WindArrow3D";
import {
  bottomRightCrop,
  detectWindDialDeg,
  imageDataFromBitmap,
  type WindDialDetectResult,
} from "@/lib/wind-dial-detect";

type Props = {
  open: boolean;
  onClose: () => void;
  windSpeed: number;
  onApply: (compassDeg: number) => void;
  /** panel = embed inside floating HUD; modal = full-screen sheet */
  variant?: "modal" | "panel";
};

type Mode = "idle" | "paste" | "share";

export function WindAngleReader({
  open,
  onClose,
  windSpeed,
  onApply,
  variant = "modal",
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [mode, setMode] = useState<Mode>("idle");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<WindDialDetectResult | null>(null);
  const [deg, setDeg] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function stopShare() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }

  useEffect(() => {
    if (!open) {
      stopShare();
      setMode("idle");
      setPreviewUrl(null);
      setResult(null);
      setError(null);
      setBusy(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPaste = (e: ClipboardEvent) => {
      const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith("image/"));
      if (!item) return;
      const file = item.getAsFile();
      if (file) void ingestFile(file);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [open]);

  async function analyzeImageSource(src: CanvasImageSource, cropBottomRight: boolean) {
    setBusy(true);
    setError(null);
    try {
      let data = imageDataFromBitmap(src as HTMLImageElement, 640);
      if (cropBottomRight) data = bottomRightCrop(data, 0.24);

      const canvas = document.createElement("canvas");
      canvas.width = data.width;
      canvas.height = data.height;
      canvas.getContext("2d")!.putImageData(data, 0, 0);
      setPreviewUrl(canvas.toDataURL("image/png"));

      const detected = detectWindDialDeg(data);
      if (!detected) {
        setResult(null);
        setError("หาลูกศรฟ้าไม่เจอ — ครอปให้เหลือแค่วงลม หรือจับเฟรมใหม่");
        return;
      }
      setResult(detected);
      setDeg(detected.compassDeg);
    } catch {
      setError("อ่านรูปไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  async function ingestFile(file: File) {
    stopShare();
    setMode("paste");
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      void analyzeImageSource(img, false);
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      setError("เปิดไฟล์รูปไม่ได้");
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  async function startShare() {
    setError(null);
    setBusy(true);
    stopShare();
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 15 },
        audio: false,
      });
      streamRef.current = stream;
      setMode("share");
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      await video.play();
      // wait one frame
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await analyzeImageSource(video, true);
    } catch {
      setError("แชร์จอถูกยกเลิก หรือเบราว์เซอร์ไม่รองรับ");
      setMode("idle");
    } finally {
      setBusy(false);
    }
  }

  async function recaptureShare() {
    const video = videoRef.current;
    if (!video || !streamRef.current) {
      await startShare();
      return;
    }
    await analyzeImageSource(video, true);
  }

  if (!open) return null;

  const label = Math.round(pangyaAngleLabel(deg));
  const mapped = windFromCompassDeg(deg);
  const mappedText = `${mapped.windVertical === "tail" ? "ตามลม" : "ทวนลม"}เฉียง${mapped.windHorizontal === "left" ? "ซ้าย" : "ขวา"} (${mapped.windAngle90}°)`;
  const isPanel = variant === "panel";

  const body = (
    <>
      {!isPanel && (
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-py-cyan-deep">อ่านองศาลม</h2>
            <p className="text-[11px] text-py-muted">วางรูปวงลม หรือแชร์แท็บเกมแล้วจับเฟรม</p>
          </div>
          <button type="button" className="py-chip px-2 py-1 text-xs" onClick={onClose}>
            ✕
          </button>
        </div>
      )}

      <div className={`grid grid-cols-2 gap-2 ${isPanel ? "mb-2" : "mb-3"}`}>
        <button
          type="button"
          className="py-btn-sky py-2 text-xs"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
        >
          เลือกรูป / แคป
        </button>
        <button type="button" className="py-btn-sky py-2 text-xs" disabled={busy} onClick={startShare}>
          แชร์จอเกม
        </button>
      </div>
      <p className={`text-[11px] text-py-muted ${isPanel ? "mb-2" : "mb-3"}`}>
        Ctrl+V วางรูป · แชร์จอครอปมุมขวาล่างให้อัตโนมัติ
      </p>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void ingestFile(f);
          e.target.value = "";
        }}
      />

      <video ref={videoRef} className="hidden" muted playsInline />

      {mode === "share" && (
        <button
          type="button"
          className={`py-chip w-full py-1.5 text-xs ${isPanel ? "mb-2" : "mb-3"}`}
          disabled={busy}
          onClick={recaptureShare}
        >
          จับเฟรมใหม่จากจอที่แชร์
        </button>
      )}

      {previewUrl && (
        <div className={`overflow-hidden rounded-xl border border-py-cyan/20 bg-slate-900 ${isPanel ? "mb-2" : "mb-3"}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="wind dial crop"
            className={`mx-auto object-contain ${isPanel ? "max-h-28" : "max-h-48"}`}
          />
        </div>
      )}

      {error && <p className="mb-2 text-xs font-semibold text-rose-600">{error}</p>}
      {busy && <p className="mb-2 text-xs text-py-muted">กำลังวิเคราะห์…</p>}

      {result && (
        <div className="rounded-xl border border-py-cyan/20 bg-sky-50/80 p-2.5">
          <div className="mb-1 flex items-baseline justify-between">
            <span className="text-xs text-py-muted">องศาที่อ่านได้</span>
            <span className="font-mono text-xl font-black text-py-cyan-deep">{label}°</span>
          </div>
          <p className="mb-1.5 text-xs font-semibold text-py-ink">{mappedText}</p>
          <p className="mb-2 font-mono text-[10px] text-py-muted">
            compass {deg}° · conf {(result.confidence * 100).toFixed(0)}% · ลม {windSpeed}m
          </p>
          <div className="mb-2 flex gap-1">
            <button type="button" className="py-chip flex-1" onClick={() => setDeg((d) => (((d - 5) % 360) + 360) % 360)}>
              −5
            </button>
            <button type="button" className="py-chip flex-1" onClick={() => setDeg((d) => (((d - 1) % 360) + 360) % 360)}>
              −1
            </button>
            <button type="button" className="py-chip flex-1" onClick={() => setDeg((d) => (d + 1) % 360)}>
              +1
            </button>
            <button type="button" className="py-chip flex-1" onClick={() => setDeg((d) => (d + 5) % 360)}>
              +5
            </button>
          </div>
          <button
            type="button"
            className="py-btn-primary w-full py-2 text-xs"
            onClick={() => {
              onApply(deg);
              onClose();
            }}
          >
            ใช้องศานี้
          </button>
        </div>
      )}
    </>
  );

  if (isPanel) {
    return <div className="py-card max-h-[50vh] space-y-0 overflow-auto p-2.5">{body}</div>;
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/35 p-3 sm:items-center">
      <div className="py-panel flex max-h-[92vh] w-full max-w-md flex-col overflow-auto p-4 shadow-2xl">
        {body}
      </div>
    </div>
  );
}
