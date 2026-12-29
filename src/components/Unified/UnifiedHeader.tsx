import React, { useState } from 'react';
import { UnifiedTab, useUnifiedTrip } from '../../context/UnifiedTripContext';
import {
  Bookmark,
  Calendar,
  Check,
  Compass,
  GitCompare,
  Map as MapIcon,
  Navigation,
  Route,
  Share2,
  Wallet,
} from 'lucide-react';

const TABS: Array<{
  id: Exclude<UnifiedTab, 'live'>;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  needsPlan?: boolean;
}> = [
  { id: 'routes', label: 'Routes', icon: Route },
  { id: 'compare', label: 'Compare', icon: GitCompare, needsPlan: true },
  { id: 'itinerary', label: 'Itinerary', icon: Calendar, needsPlan: true },
  { id: 'explore', label: 'Explore', icon: Compass, needsPlan: true },
  { id: 'budget', label: 'Budget', icon: Wallet, needsPlan: true },
  { id: 'saved', label: 'Saved', icon: Bookmark },
];

export const UnifiedHeader: React.FC = () => {
  const {
    activeTab,
    setTab,
    plan,
    isRecalculating,
    saveCurrentTrip,
    sendToLiveNav,
    buildMarkdownExport,
    dbConnected,
  } = useUnifiedTrip();

  const [savedFlash, setSavedFlash] = useState(false);
  const [sharedFlash, setSharedFlash] = useState(false);

  const handleSave = () => {
    saveCurrentTrip();
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1800);
  };

  const handleShare = async () => {
    try {
      const md = buildMarkdownExport();
      await navigator.clipboard.writeText(md || window.location.href);
      setSharedFlash(true);
      setTimeout(() => setSharedFlash(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <header className="h-[60px] px-3 sm:px-5 bg-white border-b border-slate-200/90 flex items-center justify-between gap-2 shrink-0 z-40">
      {/* Brand */}
      <button
        type="button"
        onClick={() => setTab('routes')}
        className="flex items-center gap-2.5 shrink-0 cursor-pointer group"
      >
        <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center shadow-sm shadow-blue-600/20">
          <Navigation className="w-4 h-4 fill-white" />
        </span>
        <span className="text-[17px] font-extrabold tracking-[-0.03em] text-slate-900 hidden sm:inline">
          Aether<span className="text-blue-600">Nav</span>
        </span>
      </button>

      {/* Unified Route Tabs */}
      <nav
        aria-label="Primary navigation"
        className="flex items-center h-full gap-1 sm:gap-4 lg:gap-6 overflow-x-auto no-scrollbar"
      >
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          const disabled = t.needsPlan && !plan;
          return (
            <button
              key={t.id}
              type="button"
              disabled={disabled}
              onClick={() => setTab(t.id)}
              title={disabled ? 'Find a route first to unlock this view' : t.label}
              className={`relative h-full px-2 sm:px-1 flex items-center gap-1.5 text-[13px] font-bold whitespace-nowrap transition-colors shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                active ? 'text-blue-600' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="hidden md:inline">{t.label}</span>
              {active && (
                <span className="absolute bottom-0 left-0 right-0 h-[3px] rounded-t-full bg-blue-600" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Right Utility Actions */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {isRecalculating && (
          <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-bold">
            <span className="w-2.5 h-2.5 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
            Updating
          </span>
        )}

        {dbConnected === true && (
          <span
            className="hidden xl:inline-flex items-center gap-1 px-2 h-8 rounded-lg bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200/70"
            title="MongoDB Atlas connected"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Cloud
          </span>
        )}

        <button
          type="button"
          disabled={!plan}
          onClick={handleShare}
          title="Copy trip summary Markdown"
          className="h-9 px-2.5 sm:px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          {sharedFlash ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
          <span className="hidden lg:inline">{sharedFlash ? 'Copied' : 'Share'}</span>
        </button>

        <button
          type="button"
          disabled={!plan}
          onClick={handleSave}
          title="Save trip"
          className="h-9 px-2.5 sm:px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-blue-600/20 cursor-pointer transition-colors"
        >
          {savedFlash ? <Check className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{savedFlash ? 'Saved' : 'Save'}</span>
        </button>

        <button
          type="button"
          onClick={sendToLiveNav}
          title="Open Live Turn-by-Turn Map"
          className="h-9 px-2.5 sm:px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <MapIcon className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden sm:inline">Live Map</span>
        </button>
      </div>
    </header>
  );
};
