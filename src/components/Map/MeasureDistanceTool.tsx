import React, { useState, useMemo } from 'react';
import { useNavigation } from '../../context/NavigationContext';
import { calculateDistanceKm } from '../../services/routingService';
import {
  Ruler,
  X,
  RotateCcw,
  Trash2,
  Copy,
  Check,
  ChevronRight,
  Info,
} from 'lucide-react';

export const MeasureDistanceTool: React.FC = () => {
  const {
    isMeasureToolActive,
    setIsMeasureToolActive,
    measurementPoints,
    setMeasurementPoints,
    clearMeasurement,
    settings,
    isRoutePanelOpen,
    isNavigating,
  } = useNavigation();

  const [isCopied, setIsCopied] = useState(false);
  const [useMiles, setUseMiles] = useState(settings.imperialUnits);

  const { segments, totalKm } = useMemo(() => {
    if (measurementPoints.length < 2) {
      return { segments: [], totalKm: 0 };
    }

    const segs: { fromIndex: number; toIndex: number; distanceKm: number }[] = [];
    let sum = 0;

    for (let i = 0; i < measurementPoints.length - 1; i++) {
      const d = calculateDistanceKm(measurementPoints[i], measurementPoints[i + 1]);
      segs.push({ fromIndex: i + 1, toIndex: i + 2, distanceKm: d });
      sum += d;
    }

    return { segments: segs, totalKm: sum };
  }, [measurementPoints]);

  if (!isMeasureToolActive || isNavigating) return null;

  const handleUndo = () => setMeasurementPoints((prev) => prev.slice(0, -1));

  const handleCopy = () => {
    const text = useMiles
      ? `${(totalKm * 0.621371).toFixed(2)} miles (${measurementPoints.length} points)`
      : `${totalKm.toFixed(2)} km (${measurementPoints.length} points)`;
    navigator.clipboard.writeText(text);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const formattedTotal = useMiles
    ? `${(totalKm * 0.621371).toFixed(2)} mi`
    : totalKm < 1
    ? `${Math.round(totalKm * 1000)} m`
    : `${totalKm.toFixed(2)} km`;

  return (
    <div
      className={`fixed top-[114px] z-35 w-[calc(100%-2rem)] max-w-xs pointer-events-auto transition-all duration-300 animate-in slide-in-from-top-3 ${
        isRoutePanelOpen ? 'left-4 md:left-[388px]' : 'left-4'
      }`}
    >
      <div className="rounded-2xl an-card p-3.5 space-y-3 select-none">
        {/* Header */}
        <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-slate-900 flex items-center justify-center text-cyan-400">
              <Ruler className="w-3.5 h-3.5" />
            </div>
            <div>
              <h3 className="font-extrabold text-xs text-slate-900 leading-none">
                Measure Distance
              </h3>
              <p className="text-[10px] text-slate-500 mt-1 leading-none">
                Tap map to drop reference pins
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              setIsMeasureToolActive(false);
              clearMeasurement();
            }}
            className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer"
            title="Close Measure Tool (Esc)"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Distance Readout */}
        <div className="p-3 rounded-xl bg-slate-950 text-white flex items-center justify-between gap-2">
          <div>
            <span className="text-[9px] font-bold text-cyan-400 uppercase tracking-wider block">
              Total Distance
            </span>
            <div className="text-xl font-extrabold tracking-tight tabular-nums leading-tight mt-0.5">
              {formattedTotal}
            </div>
            <span className="text-[10px] text-slate-400 tabular-nums">
              {measurementPoints.length} {measurementPoints.length === 1 ? 'pin' : 'pins'}
            </span>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <button
              onClick={() => setUseMiles(!useMiles)}
              className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-[10px] font-bold text-slate-200 transition-colors cursor-pointer"
            >
              {useMiles ? 'Imperial (mi)' : 'Metric (km)'}
            </button>

            {measurementPoints.length >= 2 && (
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 text-[10px] text-cyan-300 hover:text-cyan-200 font-semibold cursor-pointer"
              >
                {isCopied ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Leg Breakdown */}
        {segments.length > 0 ? (
          <div className="space-y-1 max-h-32 overflow-y-auto pr-0.5">
            {segments.map((s, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between text-[11px] px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200/70"
              >
                <div className="flex items-center gap-1.5 text-slate-600 font-semibold">
                  <span className="w-4 h-4 rounded-full bg-cyan-100 text-cyan-800 text-[9px] font-bold flex items-center justify-center">
                    {s.fromIndex}
                  </span>
                  <ChevronRight className="w-3 h-3 text-slate-400" />
                  <span className="w-4 h-4 rounded-full bg-cyan-100 text-cyan-800 text-[9px] font-bold flex items-center justify-center">
                    {s.toIndex}
                  </span>
                </div>
                <span className="font-bold text-slate-900 tabular-nums">
                  {useMiles
                    ? `${(s.distanceKm * 0.621371).toFixed(2)} mi`
                    : s.distanceKm < 1
                    ? `${Math.round(s.distanceKm * 1000)} m`
                    : `${s.distanceKm.toFixed(2)} km`}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-start gap-2 p-2.5 rounded-xl bg-cyan-50/70 border border-cyan-100 text-[11px] text-cyan-900">
            <Info className="w-3.5 h-3.5 text-cyan-600 shrink-0 mt-0.5" />
            <p className="leading-snug">
              {measurementPoints.length === 0
                ? 'Click anywhere on the map to place the first pin.'
                : 'Click a second location to compute distance.'}
            </p>
          </div>
        )}

        {/* Controls */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={handleUndo}
            disabled={measurementPoints.length === 0}
            className="flex-1 h-8 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 font-bold text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Undo</span>
          </button>
          <button
            onClick={clearMeasurement}
            disabled={measurementPoints.length === 0}
            className="flex-1 h-8 px-2.5 rounded-lg bg-slate-100 hover:bg-rose-50 disabled:opacity-40 text-slate-700 hover:text-rose-700 font-bold text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            <span>Clear</span>
          </button>
          <button
            onClick={() => setIsMeasureToolActive(false)}
            className="flex-1 h-8 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
