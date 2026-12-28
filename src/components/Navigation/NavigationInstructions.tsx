import React from 'react';
import { RouteStep } from '../../types/navigation';
import { formatDistance, formatDuration } from '../../services/routingService';
import {
  CornerUpRight,
  CornerUpLeft,
  ArrowUp,
  CircleDot,
  RotateCw,
  Compass,
  MapPin,
  Flag,
} from 'lucide-react';

interface Props {
  steps: RouteStep[];
  onSelectStep?: (step: RouteStep) => void;
  imperial?: boolean;
}

export const NavigationInstructions: React.FC<Props> = ({ steps, onSelectStep, imperial }) => {
  const getManeuverIcon = (type: string, modifier?: string) => {
    const mod = modifier?.toLowerCase() || '';
    if (type === 'depart') return <CircleDot className="w-4 h-4 text-emerald-500" />;
    if (type === 'arrive') return <Flag className="w-4 h-4 text-rose-500" />;
    if (type === 'roundabout') return <RotateCw className="w-4 h-4 text-indigo-500" />;
    if (mod.includes('left')) return <CornerUpLeft className="w-4 h-4 text-cyan-600" />;
    if (mod.includes('right')) return <CornerUpRight className="w-4 h-4 text-cyan-600" />;
    return <ArrowUp className="w-4 h-4 text-cyan-600" />;
  };

  return (
    <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
      {steps.map((step, idx) => (
        <button
          key={step.id || idx}
          onClick={() => onSelectStep?.(step)}
          className="w-full px-4 py-3 flex items-start gap-3 hover:bg-slate-50 transition-colors text-left group"
        >
          <div className="w-8 h-8 rounded-xl bg-slate-100 group-hover:bg-cyan-50 group-hover:text-cyan-700 flex items-center justify-center shrink-0 mt-0.5 transition-colors">
            {getManeuverIcon(step.maneuverType, step.modifier)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold text-slate-900 group-hover:text-cyan-900">
              {idx + 1}. {step.instruction}
            </div>
            <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500 font-medium">
              <span>{formatDistance(step.distanceMeters, imperial)}</span>
              <span>•</span>
              <span>{formatDuration(step.durationSeconds)}</span>
              {step.streetName && (
                <>
                  <span>•</span>
                  <span className="text-slate-400 truncate">{step.streetName}</span>
                </>
              )}
            </div>
          </div>
        </button>
      ))}
    </div>
  );
};
