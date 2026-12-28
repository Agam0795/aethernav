import React, { useState } from 'react';
import { useNavigation } from '../../context/NavigationContext';
import { formatDistance, formatDuration, getEstimatedArrivalTime } from '../../services/routingService';
import { voiceNavigator } from '../../services/audioNavigationService';
import {
  CornerUpRight,
  CornerUpLeft,
  ArrowUp,
  CircleDot,
  RotateCw,
  Flag,
  Volume2,
  VolumeX,
  Pause,
  Play,
  X,
  Gauge,
  Compass,
  FastForward,
} from 'lucide-react';

export const LiveNavigationHUD: React.FC = () => {
  const {
    isNavigating,
    stopNavigation,
    isSimulating,
    toggleSimulationPause,
    simulationProgress,
    settings,
    updateSetting,
    destination,
    activeRoute,
  } = useNavigation();

  const [simSpeed, setSimSpeed] = useState<number>(1);

  if (!isNavigating) return null;

  const getManeuverIcon = (type: string, modifier?: string) => {
    if (type === 'depart') return <CircleDot className="w-8 h-8 text-emerald-400" />;
    if (type === 'arrive') return <Flag className="w-8 h-8 text-rose-400" />;
    if (type === 'roundabout' || type === 'rotary') return <RotateCw className="w-8 h-8 text-indigo-400" />;
    if (modifier?.includes('left') || type.includes('left')) return <CornerUpLeft className="w-8 h-8 text-white" />;
    if (modifier?.includes('right') || type.includes('right')) return <CornerUpRight className="w-8 h-8 text-white" />;
    return <ArrowUp className="w-8 h-8 text-white" />;
  };

  const remainingDist = formatDistance(simulationProgress.distanceRemainingMeters, settings.imperialUnits);
  const remainingDur = formatDuration(simulationProgress.durationRemainingSeconds);
  const arrival = getEstimatedArrivalTime(simulationProgress.durationRemainingSeconds);

  // Calculate percentage of route completed
  const totalMeters = activeRoute?.distanceMeters || 1;
  const completedMeters = Math.max(0, totalMeters - simulationProgress.distanceRemainingMeters);
  const progressPercent = Math.min(100, Math.max(0, Math.round((completedMeters / totalMeters) * 100)));

  return (
    <div className="absolute inset-0 pointer-events-none z-50 flex flex-col justify-between p-4 md:p-6 select-none">
      {/* Top Turn-by-Turn Guidance Banner */}
      <div className="w-full max-w-xl mx-auto pointer-events-auto">
        <div className="rounded-3xl glass-panel-dark text-white p-4 shadow-2xl border border-white/20 animate-in slide-in-from-top duration-300">
          <div className="flex items-center gap-4">
            {/* Maneuver Arrow Container */}
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-600 via-cyan-500 to-blue-600 flex items-center justify-center shrink-0 shadow-xl shadow-cyan-500/30">
              {getManeuverIcon(simulationProgress.maneuverType, simulationProgress.nextInstruction)}
            </div>

            {/* Instruction Details */}
            <div className="flex-1 min-w-0">
              <div className="text-[11px] font-black text-cyan-400 uppercase tracking-widest flex items-center gap-2">
                <span>Next Maneuver</span>
                <span className="w-1 h-1 rounded-full bg-cyan-400" />
                <span className="text-white">{remainingDist} to destination</span>
              </div>
              <div className="text-lg md:text-xl font-black text-white tracking-tight truncate mt-0.5">
                {simulationProgress.currentInstruction}
              </div>
              {simulationProgress.nextInstruction && (
                <div className="text-xs text-slate-300 truncate mt-1 flex items-center gap-1.5 opacity-90">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Then:</span>
                  <span>{simulationProgress.nextInstruction}</span>
                </div>
              )}
            </div>

            {/* Audio Voice Guidance Toggle */}
            <button
              onClick={() => updateSetting('voiceGuidance', !settings.voiceGuidance)}
              title={settings.voiceGuidance ? 'Mute Voice' : 'Unmute Voice'}
              className="p-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white transition-colors shrink-0 cursor-pointer"
            >
              {settings.voiceGuidance ? (
                <Volume2 className="w-5 h-5 text-cyan-300" />
              ) : (
                <VolumeX className="w-5 h-5 text-slate-400" />
              )}
            </button>
          </div>

          {/* Trip Progress Bar */}
          <div className="w-full h-1.5 rounded-full bg-white/15 mt-3.5 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 via-blue-400 to-emerald-400 rounded-full transition-all duration-700"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Bottom Navigation Dashboard HUD */}
      <div className="w-full max-w-2xl mx-auto pointer-events-auto">
        <div className="rounded-3xl glass-panel-dark text-white p-4 shadow-2xl border border-white/20 flex flex-col sm:flex-row items-center justify-between gap-4 animate-in slide-in-from-bottom duration-300">
          {/* Metrics: Time, Distance, Arrival & Speed */}
          <div className="flex items-center gap-5 sm:gap-6 w-full sm:w-auto justify-around sm:justify-start">
            {/* Speed Gauge */}
            <div className="flex items-center gap-2">
              <div className="w-13 h-13 rounded-2xl bg-white/10 flex flex-col items-center justify-center border border-white/10 shadow-inner">
                <span className="text-lg font-black text-cyan-300 leading-none tabular-nums">
                  {simulationProgress.currentSpeedKmh}
                </span>
                <span className="text-[9px] uppercase font-bold text-slate-400 mt-0.5">
                  {settings.imperialUnits ? 'mph' : 'km/h'}
                </span>
              </div>
            </div>

            {/* Time Remaining */}
            <div>
              <div className="text-xl sm:text-2xl font-black text-white tracking-tight">
                {remainingDur}
              </div>
              <div className="text-xs font-semibold text-slate-300 flex items-center gap-1.5 mt-0.5">
                <span>{remainingDist}</span>
                <span>•</span>
                <span className="text-cyan-400 font-bold">{arrival} ETA</span>
                <span>•</span>
                <span className="text-emerald-400 font-semibold">{progressPercent}% done</span>
              </div>
            </div>
          </div>

          {/* Action Buttons: Pause/Resume, Exit Navigation */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              onClick={toggleSimulationPause}
              className="px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {isSimulating ? (
                <>
                  <Pause className="w-3.5 h-3.5 text-amber-400" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Resume</span>
                </>
              )}
            </button>

            <button
              onClick={stopNavigation}
              className="px-5 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs shadow-lg shadow-rose-600/30 transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
            >
              <X className="w-4 h-4" />
              <span>Exit Drive</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
