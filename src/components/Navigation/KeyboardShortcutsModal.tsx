import React from 'react';
import { useNavigation } from '../../context/NavigationContext';
import {
  Keyboard,
  X,
  Navigation,
  Plane,
  Ruler,
  Sparkles,
  MapPin,
  Box,
  Compass,
  LocateFixed,
  Share2,
  Maximize2,
  Command,
} from 'lucide-react';

interface ShortcutItem {
  key: string;
  label: string;
  description: string;
  icon: React.ReactNode;
}

const SHORTCUTS: ShortcutItem[] = [
  {
    key: 'R',
    label: 'Route Planner',
    description: 'Toggle the origin/destination route search panel',
    icon: <Navigation className="w-3.5 h-3.5 text-cyan-600" />,
  },
  {
    key: 'T',
    label: 'City Teleport',
    description: 'Jump camera instantly to top Indian & global city hubs',
    icon: <Plane className="w-3.5 h-3.5 text-blue-600" />,
  },
  {
    key: 'M',
    label: 'Distance Ruler',
    description: 'Click on the map to measure real-world distances',
    icon: <Ruler className="w-3.5 h-3.5 text-teal-600" />,
  },
  {
    key: 'D',
    label: 'Discover POIs',
    description: 'Open the cafes, restaurants, fuel & hotels discovery drawer',
    icon: <Sparkles className="w-3.5 h-3.5 text-amber-600" />,
  },
  {
    key: 'I',
    label: 'Travel Planner',
    description: 'Open multi-route itinerary, rest stops & fuel plan',
    icon: <Command className="w-3.5 h-3.5 text-indigo-600" />,
  },
  {
    key: 'P',
    label: 'Pin Drop / Inspect',
    description: 'Activate pointer crosshair to inspect or drop custom pins',
    icon: <MapPin className="w-3.5 h-3.5 text-rose-600" />,
  },
  {
    key: '3',
    label: '3D Perspective Tilt',
    description: 'Switch between flat 2D and 55° aerial perspective',
    icon: <Box className="w-3.5 h-3.5 text-purple-600" />,
  },
  {
    key: 'N',
    label: 'Orient North',
    description: 'Reset camera bearing angle back to 0° North',
    icon: <Compass className="w-3.5 h-3.5 text-cyan-600" />,
  },
  {
    key: 'C',
    label: 'Center on Me',
    description: 'Fly camera back to your live GPS device location',
    icon: <LocateFixed className="w-3.5 h-3.5 text-emerald-600" />,
  },
  {
    key: 'S',
    label: 'Export Route',
    description: 'Download GPX file or copy turn-by-turn itinerary',
    icon: <Share2 className="w-3.5 h-3.5 text-pink-600" />,
  },
  {
    key: 'F',
    label: 'Fullscreen',
    description: 'Toggle full-window immersive map display',
    icon: <Maximize2 className="w-3.5 h-3.5 text-slate-600" />,
  },
  {
    key: '?',
    label: 'Help & Shortcuts',
    description: 'Open or close this quick keyboard shortcuts guide',
    icon: <Keyboard className="w-3.5 h-3.5 text-slate-600" />,
  },
  {
    key: 'Esc',
    label: 'Dismiss Overlay',
    description: 'Close open modals, drawers, or reset pointer modes',
    icon: <X className="w-3.5 h-3.5 text-slate-600" />,
  },
];

export const KeyboardShortcutsModal: React.FC = () => {
  const { activeModal, setActiveModal } = useNavigation();

  if (activeModal !== 'shortcuts') return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl rounded-3xl glass-panel bg-white/98 text-slate-900 border border-slate-200/90 shadow-2xl p-6 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-600 to-blue-600 text-white flex items-center justify-center shadow-lg shadow-cyan-600/30">
              <Keyboard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
                Keyboard Shortcuts
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Speed up navigation with single-key power commands
              </p>
            </div>
          </div>

          <button
            onClick={() => setActiveModal(null)}
            className="w-9 h-9 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Shortcuts Grid */}
        <div className="my-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[58vh] overflow-y-auto pr-1">
          {SHORTCUTS.map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between p-2.5 rounded-2xl bg-slate-50 hover:bg-cyan-50/40 border border-slate-200/80 transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-xl bg-white shadow-2xs border border-slate-200 flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <div className="min-w-0">
                  <span className="font-extrabold text-xs text-slate-900 block truncate">
                    {item.label}
                  </span>
                  <span className="text-[10px] text-slate-500 block truncate">
                    {item.description}
                  </span>
                </div>
              </div>

              <kbd className="ml-2 px-2.5 py-1 rounded-xl bg-white shadow-sm border border-slate-200 text-slate-900 font-mono font-bold text-xs shrink-0">
                {item.key}
              </kbd>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-500">
          <span>Tip: Press <kbd className="font-mono font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded">?</kbd> anytime to toggle this modal</span>
          <button
            onClick={() => setActiveModal(null)}
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
