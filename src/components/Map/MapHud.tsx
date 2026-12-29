import React, { useState } from 'react';
import { useNavigation } from '../../context/NavigationContext';
import { Compass, Copy, Check, Box } from 'lucide-react';

export const MapHud: React.FC = () => {
  const {
    mapCenter,
    mapZoom,
    mapPitch,
    mapBearing,
    resetNorth,
    setMapPitch,
    isNavigating,
  } = useNavigation();

  const [copied, setCopied] = useState(false);

  if (isNavigating) return null;

  const handleCopyCoords = () => {
    const text = `${mapCenter[1].toFixed(5)}, ${mapCenter[0].toFixed(5)}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const latLabel = `${Math.abs(mapCenter[1]).toFixed(4)}°${mapCenter[1] >= 0 ? 'N' : 'S'}`;
  const lonLabel = `${Math.abs(mapCenter[0]).toFixed(4)}°${mapCenter[0] >= 0 ? 'E' : 'W'}`;

  return (
    <div className="hidden xl:flex absolute bottom-4 left-4 z-20 pointer-events-auto select-none">
      <div className="flex items-center gap-1 px-1.5 h-10 rounded-xl an-dock text-[11px] font-mono tabular-nums">
        <button
          onClick={handleCopyCoords}
          className="flex items-center gap-1.5 px-2 h-7 rounded-lg hover:bg-white/10 text-slate-200 transition-colors cursor-pointer group"
          title="Copy map center coordinates"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />
          <span>{latLabel}, {lonLabel}</span>
          {copied ? (
            <Check className="w-3 h-3 text-emerald-400" />
          ) : (
            <Copy className="w-3 h-3 text-slate-400 group-hover:text-white transition-colors" />
          )}
        </button>

        <span className="w-px h-3.5 bg-white/12" />

        <div className="px-2 text-slate-300" title="Zoom level">
          <span className="text-slate-500 mr-1">Z</span>
          <span className="text-white font-semibold">{mapZoom.toFixed(1)}</span>
        </div>

        <button
          onClick={() => setMapPitch(mapPitch > 20 ? 0 : 55)}
          className={`flex items-center gap-1 px-2 h-7 rounded-lg transition-colors cursor-pointer ${
            mapPitch > 20
              ? 'bg-cyan-500/20 text-cyan-300 font-semibold'
              : 'hover:bg-white/10 text-slate-300 hover:text-white'
          }`}
          title="Toggle 3D tilt"
        >
          <Box className="w-3 h-3" />
          <span>{Math.round(mapPitch)}°</span>
        </button>

        {Math.abs(mapBearing) > 1 && (
          <button
            onClick={resetNorth}
            className="flex items-center gap-1 px-2 h-7 rounded-lg bg-white/10 text-cyan-300 hover:bg-white/15 transition-colors cursor-pointer"
            title="Reset North"
          >
            <Compass className="w-3 h-3" />
            <span>{Math.round(mapBearing)}°</span>
          </button>
        )}
      </div>
    </div>
  );
};
