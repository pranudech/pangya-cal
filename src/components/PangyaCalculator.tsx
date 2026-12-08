"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { calculate } from "@/lib/calculate";
import { cloneClubs, compassDegFromWind, PRESET_KEYS, windFromCompassDeg } from "@/lib/clubs";
import { COURSES, getCourse } from "@/lib/courses";
import {
  clampCaliperBarPx,
  clampPowerBias,
  clampPxPerGrid,
  loadCaliperBarPx,
  loadCaliperOpacity,
  loadGuideOpacity,
  loadPowerBias,
  loadPxPerGrid,
  saveCaliperBarPx,
  saveCaliperOpacity,
  saveGuideOpacity,
  savePowerBias,
  savePxPerGrid,
} from "@/lib/guide-cal";
import {
  closePipWindow,
  openPipAimPb,
  openPipCaliper,
  openPipHud,
  syncPipAimPb,
  syncPipCaliper,
  syncPipWindow,
} from "@/lib/pip-hud";
import type {
  Club,
  PresetKey,
  ShotType,
  WindHorizontal,
  WindVertical,
} from "@/lib/types";
import { AimPbRuler } from "./AimPbRuler";
import { DistanceRuler } from "./DistanceRuler";
import { FloatingHud } from "./FloatingHud";
import { StancePanel } from "./StancePanel";
import { WindDialMini } from "./WindArrow3D";
import { WindDialLoupe } from "./WindDialLoupe";
import { WindAngleReader } from "./WindAngleReader";

const SHOTS: { id: ShotType; title: string; sub: string }[] = [
  { id: "normal", title: "Normal / Dunk", sub: "ตีปกติ / ดังก์" },
  { id: "bs", title: "Backspin (BS)", sub: "สปินถอยหลัง" },
  { id: "toma", title: "Tomahawk", sub: "โทมาฮอว์ค" },
  { id: "cobra", title: "Cobra", sub: "คอบร้า (เลียดพื้น)" },
  { id: "spike", title: "Spike", sub: "สไปค์ (พุ่งลง)" },
];

function signed(n: number, unit: string) {
  return `${n >= 0 ? "+" : ""}${n.toFixed(2)} ${unit}`;
}

function aimWord(pb: number) {
  if (Math.abs(pb) < 0.01) return `${Math.abs(pb).toFixed(2)} PB`;
  return `${pb < 0 ? "ซ้าย " : "ขวา "}${Math.abs(pb).toFixed(2)} PB`;
}

function aimSideThai(arrow: string) {
  if (arrow === "←") return "ซ้าย";
  if (arrow === "→") return "ขวา";
  return "";
}

export function PangyaCalculator() {
  const [preset, setPreset] = useState<PresetKey>(280);
  const [clubs, setClubs] = useState<Club[]>(() => cloneClubs(280));
  const [selectedClubId, setSelectedClubId] = useState("1W");
  const [shotType, setShotType] = useState<ShotType>("normal");
  const [courseId, setCourseId] = useState(COURSES[0].id);
  const [holeN, setHoleN] = useState(2);
  const [pinIdx, setPinIdx] = useState(0);
  const [distance, setDistance] = useState(245.5);
  const [elevation, setElevation] = useState(0);
  const [terrain, setTerrain] = useState(100);
  const [windSpeed, setWindSpeed] = useState(5);
  const [windAngle90, setWindAngle90] = useState(45);
  const [windVertical, setWindVertical] = useState<WindVertical>("tail");
  const [windHorizontal, setWindHorizontal] = useState<WindHorizontal>("right");
  const [slope, setSlope] = useState(0);
  const [spin, setSpin] = useState(9);
  const [curve, setCurve] = useState(0);
  const [hwiMult, setHwiMult] = useState(1);
  const [elevMult, setElevMult] = useState(1);
  const [slopeMult, setSlopeMult] = useState(0.25);
  const [powerBiasYards, setPowerBiasState] = useState(17);
  const [advOpen, setAdvOpen] = useState(false);
  const [hudOpen, setHudOpen] = useState(false);
  const [hudFallback, setHudFallback] = useState(false);
  const [rulerOpen, setRulerOpen] = useState(false);
  const [rulerScale, setRulerScale] = useState(100);
  const [caliperBarPx, setCaliperBarPxState] = useState(560);
  const [caliperOpacity, setCaliperOpacityState] = useState(92);
  const [aimPbOpen, setAimPbOpen] = useState(false);
  const [windReaderOpen, setWindReaderOpen] = useState(false);
  const [pxPerGrid, setPxPerGridState] = useState(36);
  const [aimPbOpacity, setAimPbOpacityState] = useState(78);
  /** null = show committed club.dist; string = mid-edit so empty/partial typing works */
  const [clubDistDraft, setClubDistDraft] = useState<string | null>(null);

  useEffect(() => {
    setPxPerGridState(loadPxPerGrid());
    setAimPbOpacityState(loadGuideOpacity());
    setCaliperBarPxState(loadCaliperBarPx());
    setCaliperOpacityState(loadCaliperOpacity());
    setPowerBiasState(loadPowerBias(shotType));
  }, [shotType]);

  function setPowerBiasYards(next: number) {
    const n = clampPowerBias(next);
    setPowerBiasState(n);
    savePowerBias(shotType, n);
  }

  function setPxPerGrid(next: number) {
    const px = clampPxPerGrid(next);
    setPxPerGridState(px);
    savePxPerGrid(px);
  }

  function setAimPbOpacity(next: number) {
    const n = Math.max(35, Math.min(100, Math.round(next)));
    setAimPbOpacityState(n);
    saveGuideOpacity(n);
  }

  function setCaliperBarPx(next: number) {
    const px = clampCaliperBarPx(next);
    setCaliperBarPxState(px);
    saveCaliperBarPx(px);
  }

  function setCaliperOpacity(next: number) {
    const n = Math.max(45, Math.min(100, Math.round(next)));
    setCaliperOpacityState(n);
    saveCaliperOpacity(n);
  }
  const [toast, setToast] = useState<string | null>(null);
  const [copyFlash, setCopyFlash] = useState(false);

  const pipRef = useRef<Window | null>(null);
  const caliperPipRef = useRef<Window | null>(null);
  const aimPbPipRef = useRef<Window | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const compassRef = useRef<HTMLDivElement>(null);

  const club = clubs.find((c) => c.id === selectedClubId) ?? clubs[0];
  const course = getCourse(courseId) ?? COURSES[0];
  const hole = course.holes.find((x) => x.n === holeN) ?? course.holes[0];

  function applyPin(nextHoleN: number, nextPinIdx: number, nextCourseId = courseId) {
    const c = getCourse(nextCourseId) ?? COURSES[0];
    const hol = c.holes.find((x) => x.n === nextHoleN) ?? c.holes[0];
    const pin = hol.pins[Math.max(0, Math.min(nextPinIdx, hol.pins.length - 1))];
    setCourseId(c.id);
    setHoleN(hol.n);
    setPinIdx(Math.max(0, Math.min(nextPinIdx, hol.pins.length - 1)));
    setDistance(pin.yards);
    if (pin.elev != null) setElevation(pin.elev);
  }

  const result = useMemo(
    () =>
      calculate({
        club,
        shotType,
        distance,
        elevation,
        terrainPct: terrain,
        windSpeed,
        windAngle90,
        windVertical,
        windHorizontal,
        slope,
        spin,
        curve,
        hwiMult,
        elevMult,
        slopeMult,
        powerBiasYards,
      }),
    [
      club,
      shotType,
      distance,
      elevation,
      terrain,
      windSpeed,
      windAngle90,
      windVertical,
      windHorizontal,
      slope,
      spin,
      curve,
      hwiMult,
      elevMult,
      slopeMult,
      powerBiasYards,
    ],
  );

  const compassDeg = compassDegFromWind(windAngle90, windVertical, windHorizontal);
  const windLabel = `${windVertical === "tail" ? "ตามลม" : "ทวนลม"}เฉียง${windHorizontal === "left" ? "ซ้าย" : "ขวา"} (${windAngle90}°)`;
  const targetSvgX = Math.max(24, Math.min(336, 180 + result.totalAimPb * 60));

  function showToast(message: string) {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4500);
  }

  function applyPreset(key: PresetKey) {
    setPreset(key);
    setClubs(cloneClubs(key));
    setClubDistDraft(null);
  }

  function updateClubDist(raw: string) {
    setClubDistDraft(raw);
    const parsed = parseFloat(raw);
    if (Number.isNaN(parsed) || parsed < 20) return;
    setClubs((prev) =>
      prev.map((c) => (c.id === selectedClubId ? { ...c, dist: parsed } : c)),
    );
  }

  function changeShot(type: ShotType) {
    setShotType(type);
    setPowerBiasState(loadPowerBias(type));
    if (type === "bs") setSpin(9);
    else if (type === "toma" || type === "cobra" || type === "spike") setSpin(30);
  }

  function resetInputs() {
    setDistance(245.5);
    setElevation(0);
    setTerrain(100);
    setWindSpeed(5);
    setSlope(0);
    setSpin(9);
    setCurve(0);
    setWindAngle90(45);
    setWindVertical("tail");
    setWindHorizontal("right");
    setShotType("normal");
    showToast("รีเซ็ตค่าทั้งหมดกลับสู่ค่าเริ่มต้นแล้ว");
  }

  function syncFromHud(field: "dist" | "elev" | "wind" | "angle", value: string) {
    const n = parseFloat(value);
    if (field === "dist") setDistance(Number.isNaN(n) ? 0 : n);
    else if (field === "elev") setElevation(Number.isNaN(n) ? 0 : n);
    else if (field === "wind") setWindSpeed(Number.isNaN(n) ? 0 : n);
    else {
      const deg = Number.isNaN(n) ? 0 : Math.max(0, Math.min(90, n));
      setWindAngle90(deg);
    }
  }

  /** Chrome Document PiP = 1 window only — close siblings before opening. */
  function releasePipSlot(keep?: "hud" | "caliper" | "aim") {
    if (keep !== "hud") {
      closePipWindow(pipRef.current);
      pipRef.current = null;
    }
    if (keep !== "caliper") {
      closePipWindow(caliperPipRef.current);
      caliperPipRef.current = null;
    }
    if (keep !== "aim") {
      closePipWindow(aimPbPipRef.current);
      aimPbPipRef.current = null;
    }
  }

  function applyWindFromCompass(deg: number) {
    const w = windFromCompassDeg(deg);
    setWindAngle90(w.windAngle90);
    setWindVertical(w.windVertical);
    setWindHorizontal(w.windHorizontal);
    showToast(
      `ตั้งลม ${w.windAngle90}° · ${w.windVertical === "tail" ? "ตาม" : "ทวน"} · ${w.windHorizontal === "left" ? "ซ้าย" : "ขวา"}`,
    );
  }

  async function handleOpenPip() {
    if (pipRef.current && !pipRef.current.closed) {
      pipRef.current.focus();
      return;
    }
    releasePipSlot("hud");
    const { win, usedFallback } = await openPipHud(syncFromHud);
    if (win) {
      pipRef.current = win;
      win.addEventListener("pagehide", () => {
        pipRef.current = null;
      });
      showToast("เปิดหน้าต่างลอย (Picture-in-Picture) สำเร็จ!");
      return;
    }
    if (usedFallback) {
      setHudFallback(true);
      setHudOpen(true);
      showToast("เปิดโหมด HUD ลอยในหน้านี้ให้แล้ว (สามารถลากย้ายและปรับสเกลได้)");
    }
  }

  async function copySummary() {
    const summary = `[Pangya Calc] ${club.name} • ${result.shotLabel} | ระยะตี: ${result.effectiveYards.toFixed(1)}y (${result.powerPct.toFixed(1)}%) | เล็ง: ${result.aimAngleDeg.toFixed(2)}° ${aimSideThai(result.aimArrow)} | ห่างพินด้านข้าง ${result.absAimYards.toFixed(1)}y (${result.absAimPb.toFixed(2)} PB)`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopyFlash(true);
      showToast("คัดลอกผลลัพธ์ลงคลิปบอร์ดเรียบร้อยแล้ว!");
      setTimeout(() => setCopyFlash(false), 1500);
    } catch {
      showToast("ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาคัดลอกด้วยตนเอง");
    }
  }

  useEffect(() => {
    const pip = pipRef.current;
    if (pip && !pip.closed) {
      syncPipWindow(pip, {
        clubName: club.name,
        distance,
        elevation,
        windSpeed,
        windAngle90,
        result,
      });
    }
    const cal = caliperPipRef.current;
    if (cal && !cal.closed) {
      syncPipCaliper(cal, {
        clubName: club.name,
        clubDist: club.dist,
        powerPct: result.powerPct,
        effectiveYards: result.effectiveYards,
        barPx: caliperBarPx,
      });
    }
    const aim = aimPbPipRef.current;
    if (aim && !aim.closed) {
      syncPipAimPb(aim, {
        totalAimPb: result.totalAimPb,
        absAimPb: result.absAimPb,
        absAimGrids: result.absAimGrids,
        absAimYards: result.absAimYards,
        aimAngleDeg: result.aimAngleDeg,
        aimArrow: result.aimArrow,
        aimDirText: result.aimDirText,
        windSpeed,
        windAngle90,
        compassDeg,
        windLabel,
        pxPerGrid,
      });
    }
  }, [
    club.name,
    club.dist,
    distance,
    elevation,
    windSpeed,
    windAngle90,
    compassDeg,
    windLabel,
    pxPerGrid,
    caliperBarPx,
    result,
  ]);

  async function handleOpenCaliperPip() {
    if (caliperPipRef.current && !caliperPipRef.current.closed) {
      caliperPipRef.current.focus();
      return;
    }
    releasePipSlot("caliper");
    const { win, usedFallback } = await openPipCaliper({
      barPx: caliperBarPx,
      onBarPxChange: setCaliperBarPx,
    });
    if (win) {
      caliperPipRef.current = win;
      win.addEventListener("pagehide", () => {
        caliperPipRef.current = null;
      });
      syncPipCaliper(win, {
        clubName: club.name,
        clubDist: club.dist,
        powerPct: result.powerPct,
        effectiveYards: result.effectiveYards,
        barPx: caliperBarPx,
      });
      showToast(`Caliper ลอยแล้ว · ล็อกแถบ ${caliperBarPx}px (กด −/+ ปรับครั้งเดียว จำค่าไว้)`);
      return;
    }
    if (usedFallback) {
      setRulerOpen(true);
      showToast("เบราว์เซอร์ไม่รองรับ PiP — เปิดไม้บรรทัดลอยในหน้านี้แทน");
    }
  }

  async function handleOpenAimPbPip() {
    if (aimPbPipRef.current && !aimPbPipRef.current.closed) {
      aimPbPipRef.current.focus();
      return;
    }
    releasePipSlot("aim");
    const { win, usedFallback } = await openPipAimPb({
      pxPerGrid,
      onPxChange: setPxPerGrid,
    });
    if (win) {
      aimPbPipRef.current = win;
      win.addEventListener("pagehide", () => {
        aimPbPipRef.current = null;
      });
      syncPipAimPb(win, {
        totalAimPb: result.totalAimPb,
        absAimPb: result.absAimPb,
        absAimGrids: result.absAimGrids,
        absAimYards: result.absAimYards,
        aimAngleDeg: result.aimAngleDeg,
        aimArrow: result.aimArrow,
        aimDirText: result.aimDirText,
        windSpeed,
        windAngle90,
        compassDeg,
        windLabel,
        pxPerGrid,
      });
      showToast(`ไกด์ลอยแล้ว · ล็อก 1 ช่อง = ${pxPerGrid}px (กด −/+ ปรับครั้งเดียว จำค่าไว้)`);
      return;
    }
    if (usedFallback) {
      setAimPbOpen(true);
      showToast("ใช้ Chrome/Edge สำหรับลอยเหนือเกม — เปิดไกด์ในหน้านี้แทน");
    }
  }

  useEffect(() => {
    const container = compassRef.current;
    if (!container) return;
    let dragging = false;

    function handlePointer(clientX: number, clientY: number) {
      const rect = container!.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      let deg360 = (Math.atan2(dx, -dy) * 180) / Math.PI;
      if (deg360 < 0) deg360 += 360;
      deg360 = Math.round(deg360);

      if (deg360 <= 90) {
        setWindVertical("tail");
        setWindHorizontal("right");
        setWindAngle90(deg360);
      } else if (deg360 <= 180) {
        setWindVertical("head");
        setWindHorizontal("right");
        setWindAngle90(180 - deg360);
      } else if (deg360 <= 270) {
        setWindVertical("head");
        setWindHorizontal("left");
        setWindAngle90(deg360 - 180);
      } else {
        setWindVertical("tail");
        setWindHorizontal("left");
        setWindAngle90(360 - deg360);
      }
    }

    const onDown = (e: MouseEvent) => {
      dragging = true;
      handlePointer(e.clientX, e.clientY);
    };
    const onMove = (e: MouseEvent) => {
      if (dragging) handlePointer(e.clientX, e.clientY);
    };
    const onUp = () => {
      dragging = false;
    };
    const onTouchStart = (e: TouchEvent) => {
      dragging = true;
      if (e.touches[0]) handlePointer(e.touches[0].clientX, e.touches[0].clientY);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (dragging && e.touches[0]) handlePointer(e.touches[0].clientX, e.touches[0].clientY);
    };

    container.addEventListener("mousedown", onDown);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    container.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onUp);

    return () => {
      container.removeEventListener("mousedown", onDown);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      container.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onUp);
    };
  }, []);

  const elevBadge =
    elevation > 0.05
      ? { text: "ตีขึ้นเนิน (+)", cls: "py-badge-rose" }
      : elevation < -0.05
        ? { text: "ตีลงเนิน (-)", cls: "py-badge-mint" }
        : { text: "ระดับเดียวกับพื้น", cls: "py-badge" };

  return (
    <div className="min-h-screen pb-14 font-sans text-py-ink antialiased selection:bg-py-cyan selection:text-white">
      {toast && (
        <div className="py-toast fixed top-4 right-4 z-[60] max-w-sm rounded-2xl px-4 py-3 text-xs backdrop-blur-md">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-py-cyan" />
            <p className="leading-relaxed">{toast}</p>
          </div>
        </div>
      )}

      <header className="py-header sticky top-0 z-30 px-4 py-3">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="py-bob flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-py-cyan to-py-mint shadow-lg shadow-py-cyan/30">
              <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="py-title text-lg sm:text-xl">
                  PANGYA CALCULATOR PRO
                </h1>
                <span className="py-badge-mint px-2 py-0.5 font-mono text-[10px] uppercase">
                  v2.7 HUD Ready
                </span>
              </div>
              <p className="text-xs py-muted">
                คำนวณแรงตี (Power), จุดเล็ง (PB / ช่องกรีน), ลม (HWI) และไม้บรรทัดลอยทาบหน้าจอ
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="py-card flex items-center p-1 text-xs">
              <span className="hidden px-2 py-label sm:inline">ระยะ 1W:</span>
              {PRESET_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => applyPreset(key)}
                  className={`rounded-lg px-2.5 py-1.5 font-mono font-semibold transition ${
                    preset === key
                      ? "py-chip-sky-active"
                      : "py-chip hover:brightness-105"
                  }`}
                >
                  {key === 316 ? "316y+" : `${key}y`}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setRulerOpen(true);
                showToast(`เปิด Caliper — ล็อกแถบ ${caliperBarPx}px (จำในเครื่องแล้ว)`);
              }}
              className="py-btn-gold flex items-center gap-1.5 px-3.5 py-2 text-xs transition active:scale-95"
            >
              ไม้บรรทัดวัดระยะ
            </button>
            <button
              type="button"
              onClick={handleOpenCaliperPip}
              className="py-btn-sky flex items-center gap-1.5 px-3 py-2 text-xs transition active:scale-95"
            >
              Caliper ลอยเหนือเกม
            </button>
            <button
              type="button"
              onClick={() => {
                setAimPbOpen(true);
                showToast(`เปิดไกด์ — ขนาดล็อก 1 ช่อง = ${pxPerGrid}px (จำในเครื่องแล้ว)`);
              }}
              className="py-btn-sky flex items-center gap-1.5 px-3 py-2 text-xs transition active:scale-95"
            >
              ไกด์ลายช่อง+ลม
            </button>
            <button
              type="button"
              onClick={handleOpenAimPbPip}
              className="py-chip flex items-center gap-1.5 px-3 py-2 text-xs transition active:scale-95"
            >
              ไกด์ลอยเหนือเกม
            </button>
            <button
              type="button"
              onClick={() => setWindReaderOpen(true)}
              className="py-btn-sky flex items-center gap-1.5 px-3 py-2 text-xs transition active:scale-95"
            >
              อ่านองศาลม
            </button>
            <button
              type="button"
              onClick={handleOpenPip}
              className="py-chip flex items-center gap-1.5 px-3 py-2 text-xs transition active:scale-95"
            >
              HUD เต็ม
            </button>
            <button
              type="button"
              onClick={() => setHudOpen((v) => !v)}
              className="py-chip flex items-center gap-1.5 px-3 py-2 text-xs transition active:scale-95"
            >
              HUD ในหน้า
            </button>
            <button
              type="button"
              onClick={resetInputs}
              className="py-btn-rose flex items-center gap-1.5 px-3.5 py-2 text-xs transition active:scale-95"
            >
              รีเซ็ต
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-5 px-4 pt-5 lg:grid-cols-12">
        <section className="space-y-4 lg:col-span-7">
          <div className="py-panel p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="py-section-title flex items-center gap-2 text-sm uppercase">
                <span className="h-2 w-2 rounded-full bg-py-cyan" />
                1. เลือกไม้กอล์ฟและท่าตี (Club & Shot Type)
              </h2>
              <div className="flex items-center gap-2 text-xs py-muted">
                <span>ระยะไม้ปัจจุบัน:</span>
                <div className="py-card flex items-center px-2 py-0.5">
                  <input
                    type="number"
                    value={clubDistDraft ?? club.dist}
                    step={1}
                    min={50}
                    max={450}
                    onChange={(e) => updateClubDist(e.target.value)}
                    onBlur={() => setClubDistDraft(null)}
                    className="w-12 bg-transparent text-right font-mono font-bold text-py-mint-deep focus:outline-none"
                  />
                  <span className="ml-1 font-mono py-muted">y</span>
                </div>
              </div>
            </div>

            <div className="mb-4 grid grid-cols-5 gap-1.5 sm:grid-cols-7">
              {clubs.map((c) => {
                const selected = c.id === selectedClubId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedClubId(c.id);
                      setClubDistDraft(null);
                    }}
                    className={`px-1 py-1.5 text-center transition ${
                      selected
                        ? "py-chip-sky-active font-bold"
                        : "py-chip"
                    }`}
                  >
                    <div className="font-mono text-xs font-bold">{c.name}</div>
                    <div className={`font-mono text-[10px] ${selected ? "font-semibold text-white/90" : "py-muted"}`}>
                      {c.dist}y
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {SHOTS.map((s) => {
                const selected = shotType === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => changeShot(s.id)}
                    className={`flex flex-col items-center justify-center px-3 py-2 text-xs font-semibold transition ${
                      s.id === "spike" ? "col-span-2 sm:col-span-1" : ""
                    } ${
                      selected
                        ? "py-chip-mint-active shadow-sm"
                        : "py-chip"
                    }`}
                  >
                    <span>{s.title}</span>
                    <span className="text-[10px] font-normal opacity-75">{s.sub}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="py-panel p-4 sm:p-5">
            <h2 className="py-section-title--mint mb-3 flex items-center gap-2 text-sm font-bold uppercase">
              <span className="h-2 w-2 rounded-full bg-py-mint" />
              2. ด่าน / หลุม / พิน + ระยะ (Course & Pin)
            </h2>

            <div className="mb-3 space-y-2">
              <label className="text-xs py-muted">Course</label>
              <div className="flex flex-wrap gap-1.5">
                {COURSES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      const first = c.holes[0];
                      applyPin(first.n, 0, c.id);
                    }}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                      courseId === c.id ? "py-chip-sky-active" : "py-chip"
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <label className="text-xs py-muted">
                  Hole · {course.name} · Par {hole.par}
                </label>
                <span className="text-[10px] py-muted">tee → pin (edit yards for approach)</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {course.holes.map((hol) => (
                  <button
                    key={hol.n}
                    type="button"
                    onClick={() => applyPin(hol.n, 0)}
                    className={`min-w-8 rounded-md px-2 py-1 font-mono text-[11px] font-bold transition ${
                      holeN === hol.n ? "bg-py-mint text-white" : "py-chip"
                    }`}
                    title={`Par ${hol.par}`}
                  >
                    {hol.n}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                {hole.pins.map((pin, i) => {
                  const active = pinIdx === i;
                  const elevTxt =
                    pin.elev == null ? "elev ?" : `${pin.elev >= 0 ? "+" : ""}${pin.elev.toFixed(2)}m`;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => applyPin(holeN, i)}
                      className={`rounded-xl border-2 px-3 py-3 text-center transition ${
                        active
                          ? "border-py-cyan bg-py-cyan/15 shadow-[0_0_0_1px_rgba(20,144,200,0.35)]"
                          : "border-py-cyan/25 bg-white/70 hover:border-py-cyan/50"
                      }`}
                    >
                      <span
                        className={`block font-mono text-2xl font-black leading-none tracking-tight sm:text-3xl ${
                          active ? "text-py-cyan-deep" : "text-py-ink"
                        }`}
                      >
                        {pin.yards}
                        <span className="ml-0.5 text-base font-bold opacity-70">y</span>
                      </span>
                      <span
                        className={`mt-1.5 block font-mono text-xs font-semibold ${
                          pin.elev == null
                            ? "py-muted"
                            : pin.elev > 0
                              ? "text-rose-600"
                              : pin.elev < 0
                                ? "text-py-mint-deep"
                                : "py-muted"
                        }`}
                      >
                        {elevTxt}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <NumCard
                label="ระยะหลุม (Distance)"
                value={distance}
                unit="Yards"
                unitCls="py-unit bg-sky-500/15 text-py-sky"
                step={0.1}
                onChange={setDistance}
                textCls="text-py-ink"
                actions={[
                  { label: "-1", delta: -1 },
                  { label: "-0.1", delta: -0.1 },
                  { label: "+0.1", delta: 0.1 },
                  { label: "+1", delta: 1 },
                ]}
              />
              <div className="py-card p-3">
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs py-muted">ความสูง-ต่ำ (Elevation)</label>
                  <span className={`px-1.5 py-0.5 text-[10px] ${elevBadge.cls}`.trim()}>
                    {elevBadge.text}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <input
                    type="number"
                    value={elevation}
                    step={0.1}
                    onChange={(e) => setElevation(parseFloat(e.target.value) || 0)}
                    className="w-full bg-transparent font-mono text-2xl font-bold text-py-gold-deep focus:outline-none"
                  />
                  <span className="py-unit bg-amber-500/15 text-py-gold-deep">m</span>
                </div>
                <div className="mt-2 flex gap-1">
                  <button
                    type="button"
                    onClick={() => setElevation((v) => Number((-v).toFixed(1)))}
                    className="py-chip flex-[1.5] py-1 text-xs"
                  >
                    + / -
                  </button>
                  <button type="button" onClick={() => setElevation((v) => Number((v - 0.5).toFixed(1)))} className="py-chip flex-1 py-1 font-mono text-xs">
                    -0.5
                  </button>
                  <button type="button" onClick={() => setElevation((v) => Number((v + 0.5).toFixed(1)))} className="py-chip flex-1 py-1 font-mono text-xs">
                    +0.5
                  </button>
                </div>
              </div>
              <div className="py-card p-3">
                <label className="mb-1 block text-xs py-muted">เปอร์เซ็นต์พื้น (Terrain %)</label>
                <div className="flex items-center justify-between">
                  <input
                    type="number"
                    value={terrain}
                    step={1}
                    min={50}
                    max={100}
                    onChange={(e) => setTerrain(parseFloat(e.target.value) || 100)}
                    className="w-full bg-transparent font-mono text-2xl font-bold text-py-mint-deep focus:outline-none"
                  />
                  <span className="py-unit bg-emerald-500/15 text-py-mint-deep">%</span>
                </div>
                <div className="mt-2 grid grid-cols-4 gap-1">
                  {[100, 95, 90, 85].map((p) => (
                    <button key={p} type="button" onClick={() => setTerrain(p)} className="py-chip py-1 font-mono text-[11px]">
                      {p}%
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="py-panel p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="py-section-title--sky flex items-center gap-2 text-sm font-bold uppercase">
                <span className="h-2 w-2 rounded-full bg-py-sky" />
                3. แรงลมและทิศทางลม (Wind & Angle Compass)
              </h2>
              <span className="text-xs py-muted">คลิกหรือลากบนวงกลมเพื่อปรับองศาลม</span>
            </div>
            <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-12">
              <div className="py-card flex flex-col items-center justify-center p-3 md:col-span-5">
                <WindDialLoupe ref={compassRef} deg={compassDeg} windSpeed={windSpeed} />
                <p className="mt-1 text-[10px] py-muted">เอาเมาส์วางบนเข็มทิศเพื่อซูมแบบแว่นขยาย</p>
                <span
                  className={`mt-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    windVertical === "tail"
                      ? "py-badge-mint"
                      : "py-badge-rose"
                  }`}
                >
                  {windLabel}
                </span>
              </div>

              <div className="space-y-3 md:col-span-7">
                <div className="grid grid-cols-2 gap-3">
                  <div className="py-card p-3">
                    <label className="mb-1 block text-xs py-muted">ความแรงลม (Wind)</label>
                    <div className="flex items-center justify-between">
                      <input
                        type="number"
                        value={windSpeed}
                        step={1}
                        min={0}
                        max={15}
                        onChange={(e) => setWindSpeed(parseFloat(e.target.value) || 0)}
                        className="w-full bg-transparent font-mono text-2xl font-bold text-py-sky focus:outline-none"
                      />
                      <span className="py-unit bg-sky-500/15 text-py-sky">m</span>
                    </div>
                    <div className="mt-2 grid grid-cols-5 gap-1">
                      {[1, 3, 5, 7, 9].map((s) => (
                        <button key={s} type="button" onClick={() => setWindSpeed(s)} className="py-chip py-1 font-mono text-[11px]">
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="py-card p-3">
                    <label className="mb-1 block text-xs py-muted">องศาลม (0° - 90°)</label>
                    <div className="flex items-center justify-between">
                      <input
                        type="number"
                        value={windAngle90}
                        step={1}
                        min={0}
                        max={90}
                        onChange={(e) => {
                          const raw = parseFloat(e.target.value);
                          setWindAngle90(Number.isNaN(raw) ? 0 : Math.max(0, Math.min(90, raw)));
                        }}
                        className="w-full bg-transparent font-mono text-2xl font-bold text-py-sky focus:outline-none"
                      />
                      <span className="py-unit bg-sky-500/15 text-py-sky">deg</span>
                    </div>
                    <div className="mt-2 grid grid-cols-5 gap-1">
                      {[0, 30, 45, 60, 90].map((d) => (
                        <button key={d} type="button" onClick={() => setWindAngle90(d)} className="py-chip py-1 font-mono text-[11px]">
                          {d}°
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="py-track grid grid-cols-2 p-1">
                    <button
                      type="button"
                      onClick={() => setWindVertical("tail")}
                      className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                        windVertical === "tail" ? "py-chip-mint-active" : "py-chip"
                      }`}
                    >
                      ↑ ตามลม (ส่ง)
                    </button>
                    <button
                      type="button"
                      onClick={() => setWindVertical("head")}
                      className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                        windVertical === "head" ? "py-chip-active" : "py-chip"
                      }`}
                    >
                      ↓ ทวนลม (ต้าน)
                    </button>
                  </div>
                  <div className="py-track grid grid-cols-2 p-1">
                    <button
                      type="button"
                      onClick={() => setWindHorizontal("left")}
                      className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                        windHorizontal === "left" ? "py-chip-sky-active" : "py-chip"
                      }`}
                    >
                      ← พัดไปซ้าย
                    </button>
                    <button
                      type="button"
                      onClick={() => setWindHorizontal("right")}
                      className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                        windHorizontal === "right" ? "py-chip-sky-active" : "py-chip"
                      }`}
                    >
                      พัดไปขวา →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <StancePanel
            slope={slope}
            spin={spin}
            curve={curve}
            slopeAimPb={result.slopeAimPb}
            onSlope={setSlope}
            onSpin={setSpin}
            onCurve={setCurve}
          />

          <div className="py-panel overflow-hidden">
            <button
              type="button"
              onClick={() => setAdvOpen((v) => !v)}
              className="flex w-full items-center justify-between px-5 py-3.5 text-left transition hover:bg-py-cyan-wash/60"
            >
              <span className="text-xs font-semibold tracking-wider text-py-ink-soft uppercase">
                ตั้งค่าขั้นสูง (Advanced HWI & Calibration สำหรับ play.pangyaxlab.com)
              </span>
              <span className="text-xs py-muted">{advOpen ? "▲ ซ่อน" : "▼ แสดง"}</span>
            </button>
            {advOpen && (
              <div className="space-y-3 border-t border-py-cyan/30 px-5 pt-2 pb-4 text-xs">
                <p className="py-muted">
                  ปรับจูนตัวคูณให้ตรงกับฟิสิกส์ของเซิร์ฟเวอร์{" "}
                  <span className="font-mono text-py-sky">play.pangyaxlab.com</span> หรือไม้กอล์ฟที่คุณใช้:
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <CalibSlider
                    label="ตัวคูณ HWI (แรงลมด้านข้าง)"
                    value={hwiMult}
                    min={0.7}
                    max={1.3}
                    step={0.01}
                    display={`${hwiMult.toFixed(2)}x`}
                    displayCls="text-py-sky"
                    onChange={setHwiMult}
                  />
                  <CalibSlider
                    label="ตัวคูณความสูง (Elevation)"
                    value={elevMult}
                    min={0.7}
                    max={1.3}
                    step={0.01}
                    display={`${elevMult.toFixed(2)}x`}
                    displayCls="text-py-gold-deep"
                    onChange={setElevMult}
                  />
                  <CalibSlider
                    label="ตัวคูณสโลป (Slope Factor)"
                    value={slopeMult}
                    min={0.1}
                    max={0.5}
                    step={0.01}
                    display={`${slopeMult.toFixed(2)}×`}
                    displayCls="text-violet-300"
                    onChange={setSlopeMult}
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="space-y-4 lg:col-span-5">
          <div className="py-panel-hero relative overflow-hidden p-5">
            <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-py-cyan via-py-gold to-py-mint" />
            <div className="mb-4 flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wider py-muted uppercase">
                ผลลัพธ์การคำนวณ (Calculation Result)
              </span>
              <span className="py-badge-sky px-2.5 py-1 font-mono text-xs">
                {club.name} • {result.shotLabel}
              </span>
            </div>

            <div className="py-card mb-3 flex flex-wrap items-center gap-2 p-2.5 text-[11px]">
              <span className="font-semibold text-py-ink">
                ชดเชยแรง · {result.shotLabel} เท่านั้น (y)
              </span>
              <button
                type="button"
                className="py-chip px-2 py-0.5 font-mono"
                onClick={() => setPowerBiasYards(powerBiasYards - 1)}
              >
                −
              </button>
              <input
                type="number"
                step={0.5}
                value={powerBiasYards}
                onChange={(e) => setPowerBiasYards(Number(e.target.value) || 0)}
                className="w-14 rounded border border-py-cyan/30 bg-white px-1.5 py-0.5 text-center font-mono text-py-mint-deep"
              />
              <button
                type="button"
                className="py-chip px-2 py-0.5 font-mono"
                onClick={() => setPowerBiasYards(powerBiasYards + 1)}
              >
                +
              </button>
              <span className="py-muted">
                ดังก์/โทมา คนละค่า · สั้น→เพิ่ม ยาว→ลด · จำแยกท่า
              </span>
            </div>

            <div className="mb-4 grid grid-cols-2 gap-3">
              <div className="py-card p-3.5">
                <div className="mb-1 flex items-center justify-between text-xs py-muted">
                  <span>ระยะตี · {result.shotLabel}</span>
                  <span
                    className={`px-1.5 py-0.5 text-[10px] ${
                      result.overClub
                        ? "py-badge-rose"
                        : "py-badge-mint"
                    }`}
                  >
                    {result.overClub ? "เกินระยะไม้!" : "ถึงหลุม"}
                  </span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="font-mono text-3xl font-extrabold tracking-tight text-py-mint-deep sm:text-4xl">
                    {result.effectiveYards.toFixed(1)}
                  </span>
                  <span className="font-mono text-lg font-bold text-py-mint-deep">y</span>
                </div>
                <div className="mt-1 font-mono text-xs text-py-ink-soft">
                  แถบพลัง: <span className="font-bold text-py-ink">{result.powerPct.toFixed(1)}</span>
                  <span className="py-muted">%</span>
                </div>
              </div>
              <div className="py-card p-3.5">
                <div className="mb-1 text-xs py-muted">การเล็งซ้าย/ขวา (Aim)</div>
                <div className="flex items-center gap-1.5">
                  <span className="text-2xl font-bold text-py-sky">{result.aimArrow}</span>
                  <span className="font-mono text-3xl font-extrabold tracking-tight text-py-sky sm:text-4xl">
                    {result.absAimPb.toFixed(2)}
                  </span>
                  <span className="font-mono text-sm font-bold text-py-sky">PB</span>
                </div>
                <div className="mt-1 flex items-center justify-between font-mono text-xs">
                  <span className="font-semibold text-py-sky">
                    {result.aimAngleDeg.toFixed(2)}° {aimSideThai(result.aimArrow)}
                  </span>
                  <span className="font-bold text-py-gold-deep">
                    {result.absAimGrids.toFixed(1)} ช่อง
                  </span>
                </div>
                <div className="mt-0.5 font-mono text-xs font-bold text-py-ink">
                  ห่างพินด้านข้าง {result.absAimYards.toFixed(1)}y
                </div>
              </div>
            </div>

            <div className="py-card mb-4 p-3">
              <div className="mb-1.5 flex items-center justify-between text-[11px] py-muted">
                <span>แถบพลังปังย่า (Power Bar & Caliper)</span>
                <span className="font-mono text-py-mint-deep">
                  ระยะตี: <strong>{result.effectiveYards.toFixed(1)}y</strong>
                </span>
              </div>
              <div className="relative h-7 overflow-hidden rounded-lg border-2 border-py-cyan/35 bg-white">
                <div
                  className="pangya-bar-gradient h-full transition-all duration-200"
                  style={{ width: `${result.clampedBarPct}%` }}
                />
                <div className="pointer-events-none absolute inset-0 flex justify-between px-0">
                  {Array.from({ length: 11 }).map((_, i) => (
                    <div
                      key={i}
                      className={`w-px ${i === 5 ? "my-auto h-2/3 bg-white/70" : "h-full bg-black/10"}`}
                    />
                  ))}
                </div>
                <div
                  className="absolute top-0 bottom-0 w-1 bg-py-danger shadow-[0_0_10px_#3ec8ff] transition-all duration-200"
                  style={{ left: `${result.clampedBarPct}%` }}
                />
              </div>
              <div className="mt-1 flex justify-between font-mono text-[10px] py-muted">
                <span>0%</span>
                <span>20%</span>
                <span>40%</span>
                <span>60%</span>
                <span>80%</span>
                <span>100%</span>
              </div>
            </div>

            <div className="py-card mb-4 p-3">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-medium text-py-ink-soft">จำลองจุดเล็งบนกรีน (Visual Aiming Guide)</span>
                <span className="text-[11px] py-muted">1 ช่องกรีน = 0.4 PB</span>
              </div>
              <div className="py-fairway relative h-44 w-full overflow-hidden rounded-lg">
                <svg viewBox="0 0 360 170" className="h-full w-full">
                  <defs>
                    <pattern id="greenGrid" width="24" height="24" patternUnits="userSpaceOnUse">
                      <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
                    </pattern>
                  </defs>
                  <rect width="360" height="170" fill="url(#greenGrid)" />
                  <line x1="180" y1="0" x2="180" y2="170" stroke="rgba(255,255,255,0.55)" strokeWidth="1" strokeDasharray="4 3" />
                  <line x1="0" y1="85" x2="360" y2="85" stroke="rgba(255,255,255,0.4)" strokeWidth="1" />
                  <g stroke="rgba(255,255,255,0.7)" strokeWidth="1.5" fontFamily="monospace" fontSize="9" fill="#ffffff" textAnchor="middle">
                    <line x1="60" y1="80" x2="60" y2="90" />
                    <text x="60" y="102">-2 PB</text>
                    <line x1="120" y1="80" x2="120" y2="90" />
                    <text x="120" y="102">-1 PB</text>
                    <line x1="240" y1="80" x2="240" y2="90" />
                    <text x="240" y="102">+1 PB</text>
                    <line x1="300" y1="80" x2="300" y2="90" />
                    <text x="300" y="102">+2 PB</text>
                  </g>
                  <circle cx="180" cy="85" r="7" fill="#fff" stroke="#3ec8ff" strokeWidth="2" />
                  <line x1="180" y1="85" x2="180" y2="52" stroke="#ffffff" strokeWidth="2" />
                  <polygon points="180,52 196,58 180,64" fill="#ff5a5a" />
                  <line x1="180" y1="85" x2={targetSvgX} y2="85" stroke="#4db8e8" strokeWidth="2.5" />
                  <g transform={`translate(${targetSvgX}, 85)`}>
                    <circle cx="0" cy="0" r="10" fill="rgba(56, 189, 248, 0.2)" stroke="#4db8e8" strokeWidth="2" />
                    <line x1="-14" y1="0" x2="14" y2="0" stroke="#4db8e8" strokeWidth="1.5" />
                    <line x1="0" y1="-14" x2="0" y2="14" stroke="#4db8e8" strokeWidth="1.5" />
                    <text x="0" y="-17" textAnchor="middle" fill="#ffffff" fontFamily="monospace" fontSize="11" fontWeight="bold">
                      {result.absAimPb.toFixed(2)} PB
                    </text>
                  </g>
                  <g transform="translate(325, 32)">
                    <WindDialMini deg={compassDeg} />
                  </g>
                </svg>
              </div>
            </div>

            <div className="py-card space-y-2 p-3 text-xs">
              <div className="flex justify-between border-b border-py-cyan/30 pb-1.5 font-semibold text-py-ink">
                <span>รายละเอียดการชดเชยระยะและจุดเล็ง (Breakdown)</span>
                <span className="font-mono py-muted">
                  HWI: <span className="text-py-sky">{result.effectiveHwi.toFixed(2)}</span>
                  <span className="mx-1 opacity-40">|</span>
                  pin: <span className="text-py-sky">{result.pinHwi.toFixed(2)}</span>
                </span>
              </div>
              <div className="grid grid-cols-2 gap-y-1.5 py-muted">
                <span>• ระยะชดเชยความสูง (Elevation):</span>
                <span className="text-right font-mono text-py-ink">{signed(result.elevAdjYards, "y")}</span>
                <span>• ระยะชดเชยลมตาม/ทวน (cos×wind×HWI):</span>
                <span className="text-right font-mono text-py-ink">{signed(result.windAdjYards, "y")}</span>
                <span>• ระยะชดเชยพื้น (Terrain +4y/5%):</span>
                <span className="text-right font-mono text-py-ink">{signed(result.terrainAdjYards, "y")}</span>
                <span>• ระยะชดเชยท่าตี/สปิน (Shot/Spin):</span>
                <span className="text-right font-mono text-py-ink">{signed(result.shotAdjYards, "y")}</span>
                <span>• ชดเชยแรงเซิร์ฟ (bias):</span>
                <span className="text-right font-mono text-py-ink">{signed(powerBiasYards, "y")}</span>
                <span>• จุดเล็งจากลม (sin×wind×HWI):</span>
                <span className="text-right font-mono text-py-sky">{aimWord(result.windAimPb)}</span>
                <span>• จุดเล็งจากสโลป/เคิร์ฟ (Slope/Curve):</span>
                <span className="text-right font-mono text-violet-600">
                  {aimWord(result.slopeAimPb + result.curveAimPb)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={copySummary}
              className="py-btn-primary mt-4 flex w-full items-center justify-center gap-2 px-4 py-2.5 text-xs transition active:scale-[0.99] sm:text-sm"
            >
              {copyFlash ? "คัดลอกแล้ว!" : "คัดลอกค่าที่คำนวณได้ (Copy Result)"}
            </button>
          </div>

          <div className="py-panel space-y-2 rounded-2xl p-4 text-xs py-muted">
            <div className="flex items-center gap-1.5 font-semibold text-py-mint-deep">
              <span>วิธีใช้งานร่วมกับ play.pangyaxlab.com</span>
            </div>
            <ul className="list-inside list-disc space-y-1 text-[11px] leading-relaxed">
              <li>
                <strong className="text-py-ink">ไม้บรรทัดเกจพลัง (HUD):</strong> ปรับแถบเลื่อนขยายสเกลให้ความยาว
                0%–100% ตรงกับเกจตีในเกม แล้วกดหยุดให้ตรงเส้นสีแดง
              </li>
              <li>
                <strong className="text-py-ink">1 PB (Power Bar):</strong> เท่ากับระยะจาก 0% ถึงขีด 10% แรก
                (ประมาณ 2.5 ช่องกรีนมาตรฐาน)
              </li>
              <li>
                <strong className="text-py-ink">Caliper (ระยะตี):</strong> คาลิเบรตความกว้างแถบเป็น{" "}
                <em>px คงที่</em> ให้ตรงเกจในเกมครั้งเดียว (จำในเครื่อง) — ไม่ยืดตามหน้าต่าง
              </li>
              <li>
                <strong className="text-py-ink">ไกด์ลายช่อง+ลม:</strong> คาลิเบรต{" "}
                <em>1 ช่อง = กี่ px</em> ครั้งเดียว (จำในเครื่อง) แถบไม่ยืดตามหน้าต่าง —
                ทาบเส้นแดงที่ PIN แล้ววางตีตรงเข็มฟ้า
              </li>
            </ul>
          </div>
        </section>
      </main>

      <FloatingHud
        open={hudOpen}
        showFallbackNotice={hudFallback}
        onClose={() => setHudOpen(false)}
        onOpenPip={handleOpenPip}
        distance={distance}
        elevation={elevation}
        windSpeed={windSpeed}
        windAngle90={windAngle90}
        clubName={club.name}
        result={result}
        rulerScale={rulerScale}
        onRulerScale={setRulerScale}
        onSync={syncFromHud}
      />

      <AimPbRuler
        open={aimPbOpen}
        onClose={() => setAimPbOpen(false)}
        onOpenPip={handleOpenAimPbPip}
        totalAimPb={result.totalAimPb}
        absAimPb={result.absAimPb}
        absAimGrids={result.absAimGrids}
        absAimYards={result.absAimYards}
        aimAngleDeg={result.aimAngleDeg}
        aimArrow={result.aimArrow}
        aimDirText={result.aimDirText}
        windSpeed={windSpeed}
        windAngle90={windAngle90}
        compassDeg={compassDeg}
        windLabel={windLabel}
        pxPerGrid={pxPerGrid}
        onPxPerGrid={setPxPerGrid}
        opacity={aimPbOpacity}
        onOpacity={setAimPbOpacity}
      />

      <DistanceRuler
        open={rulerOpen}
        onClose={() => setRulerOpen(false)}
        onOpenPip={handleOpenCaliperPip}
        clubName={club.name}
        clubDist={club.dist}
        powerPct={result.powerPct}
        effectiveYards={result.effectiveYards}
        barPx={caliperBarPx}
        onBarPx={setCaliperBarPx}
        opacity={caliperOpacity}
        onOpacity={setCaliperOpacity}
      />

      <WindAngleReader
        open={windReaderOpen}
        onClose={() => setWindReaderOpen(false)}
        windSpeed={windSpeed}
        onApply={applyWindFromCompass}
      />
    </div>
  );
}

function NumCard({
  label,
  value,
  unit,
  unitCls,
  step,
  onChange,
  textCls,
  actions,
}: {
  label: string;
  value: number;
  unit: string;
  unitCls: string;
  step: number;
  onChange: (n: number) => void;
  textCls: string;
  actions: { label: string; delta: number }[];
}) {
  return (
    <div className="py-card p-3">
      <label className="mb-1 block text-xs py-muted">{label}</label>
      <div className="flex items-center justify-between">
        <input
          type="number"
          value={value}
          step={step}
          onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
          className={`w-full bg-transparent font-mono text-2xl font-bold focus:outline-none ${textCls}`}
        />
        <span className={`rounded-md px-2 py-1 font-mono text-xs ${unitCls}`}>{unit}</span>
      </div>
      <div className="mt-2 flex gap-1">
        {actions.map((a) => (
          <button
            key={a.label}
            type="button"
            onClick={() => {
              const decimals = String(a.delta).includes(".") ? 1 : 0;
              onChange(Number((value + a.delta).toFixed(decimals)));
            }}
            className="py-chip flex-1 py-1 font-mono text-xs"
          >
            {a.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function CalibSlider({
  label,
  value,
  min,
  max,
  step,
  display,
  displayCls,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  displayCls: string;
  onChange: (n: number) => void;
}) {
  return (
    <div className="py-card p-3">
      <div className="mb-1 flex justify-between">
        <span className="text-py-ink-soft">{label}</span>
        <span className={`font-mono font-bold ${displayCls}`}>{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full"
      />
    </div>
  );
}
