import React, { useState } from 'react';
import { PlannerPageId } from '../../types/planner';
import { usePlannerStore } from './usePlannerStore';
import { useNavigation } from '../../context/NavigationContext';
import { PlannerHomePage } from './PlannerHomePage';
import { PlannerComparePage } from './PlannerComparePage';
import { PlannerMapPage } from './PlannerMapPage';
import { PlannerAttractionsPage } from './PlannerAttractionsPage';
import { PlannerDayPlannerPage } from './PlannerDayPlannerPage';
import { PlannerHotelsPage } from './PlannerHotelsPage';
import { PlannerBudgetPage } from './PlannerBudgetPage';
import { PlannerSavedTripsPage } from './PlannerSavedTripsPage';
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  Compass,
  GitCompare,
  Home,
  Hotel,
  Landmark,
  Map as MapIcon,
  Sparkles,
  Wallet,
  Check,
} from 'lucide-react';

interface Props {
  onExitToLiveMap: () => void;
}

const NAV_ITEMS: Array<{ id: PlannerPageId; label: string; icon: React.ComponentType<{ className?: string }>; requiresPlan?: boolean }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'compare', label: 'Compare Routes', icon: GitCompare, requiresPlan: true },
  { id: 'map', label: 'Interactive Map', icon: MapIcon, requiresPlan: true },
  { id: 'attractions', label: 'Attractions', icon: Landmark, requiresPlan: true },
  { id: 'day-planner', label: 'Day Planner', icon: Calendar, requiresPlan: true },
  { id: 'hotels', label: 'Hotels', icon: Hotel, requiresPlan: true },
  { id: 'budget', label: 'Budget', icon: Wallet, requiresPlan: true },
  { id: 'saved', label: 'Saved Trips', icon: Bookmark },
];

export const PlannerStudio: React.FC<Props> = ({ onExitToLiveMap }) => {
  const store = usePlannerStore();
  const { setOrigin, setDestination, addWaypoint, clearRoute, setIsRoutePanelOpen } = useNavigation();
  const [page, setPage] = useState<PlannerPageId>(store.plan ? 'map' : 'home');
  const [savedToast, setSavedToast] = useState(false);

  const handleGenerateAndOpen = async (overrideReq?: typeof store.request) => {
    const res = await store.generatePlan(overrideReq);
    if (res) setPage('compare');
  };

  const handleSaveCurrent = () => {
    store.saveCurrentTrip();
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const handleSendToLiveNav = () => {
    if (!store.selectedRoute) return;
    clearRoute();
    setOrigin({
      id: 'planner-origin',
      name: store.request.origin.name,
      address: store.request.origin.address || store.request.origin.name,
      coordinates: [store.request.origin.lng, store.request.origin.lat],
    });
    setDestination({
      id: 'planner-dest',
      name: store.request.destination.name,
      address: store.request.destination.address || store.request.destination.name,
      coordinates: [store.request.destination.lng, store.request.destination.lat],
    });
    store.selectedRoute.selectedAttractions.slice(0, 8).forEach((p) => {
      addWaypoint({
        id: p.id,
        name: p.name,
        address: `${p.category} · ${p.detourKm}km detour`,
        coordinates: [p.lng, p.lat],
      });
    });
    setIsRoutePanelOpen(true);
    onExitToLiveMap();
  };

  return (
    <div className="w-screen h-screen flex flex-col bg-[#f5f7fa] text-slate-900 overflow-hidden select-text">
      {/* Top Workspace Bar */}
      <header className="h-14 px-3 sm:px-4 bg-white border-b border-slate-200 flex items-center justify-between gap-2 shrink-0 z-40">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onExitToLiveMap}
            className="h-8 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Live Map</span>
          </button>

          <div className="h-5 w-px bg-slate-200 hidden sm:block" />

          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-500 text-white flex items-center justify-center shadow-xs">
              <Compass className="w-3.5 h-3.5" />
            </div>
            <div className="leading-none hidden md:block">
              <span className="font-extrabold text-[13px] tracking-[-0.02em] text-slate-900 block">
                AetherNav Studio
              </span>
              <span className="text-[9px] font-bold uppercase tracking-wider text-indigo-600">
                Multi-Route Optimizer
              </span>
            </div>
          </div>
        </div>

        {/* 8-Page Navigation Bar */}
        <nav
          aria-label="Planner pages"
          className="flex items-center gap-0.5 bg-slate-100 p-1 rounded-xl border border-slate-200/70 overflow-x-auto no-scrollbar max-w-full"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const disabled = item.requiresPlan && !store.plan;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() => setPage(item.id)}
                className={`flex items-center gap-1.5 px-2.5 h-7 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all shrink-0 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-indigo-600' : ''}`} />
                <span className="hidden lg:inline">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          {store.isRecalculating && (
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[10px] font-bold">
              <span className="w-2.5 h-2.5 border-2 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
              Optimizing
            </span>
          )}
          {store.plan && (
            <button
              type="button"
              onClick={handleSaveCurrent}
              className="h-8 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
            >
              {savedToast ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Bookmark className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{savedToast ? 'Saved' : 'Save'}</span>
            </button>
          )}
        </div>
      </header>

      {/* Honest Data / Error Notice Bar */}
      {store.error && (
        <div className="px-4 py-2 bg-rose-50 border-b border-rose-200 text-xs font-semibold text-rose-800 shrink-0">
          {store.error}
        </div>
      )}

      {/* Active Page Body */}
      {page === 'home' && (
        <PlannerHomePage
          request={store.request}
          algorithms={store.algorithms}
          isGenerating={store.isGenerating}
          onUpdateRequest={store.updateRequest}
          onGenerate={handleGenerateAndOpen}
        />
      )}

      {page === 'compare' && store.plan && (
        <PlannerComparePage
          plan={store.plan}
          routes={store.scoredRoutes}
          selectedRouteId={store.selectedRouteId}
          weights={store.weights}
          onSelectRoute={store.setSelectedRouteId}
          onChangeWeights={store.setWeights}
          onOpenMap={() => setPage('map')}
          onOpenDayPlanner={() => setPage('day-planner')}
          onEditJourney={() => setPage('home')}
        />
      )}

      {page === 'map' && store.plan && store.selectedRoute && (
        <PlannerMapPage
          plan={store.plan}
          routes={store.scoredRoutes}
          selectedRoute={store.selectedRoute}
          onSelectRoute={store.setSelectedRouteId}
          onTogglePoi={store.togglePoi}
          onSendToLiveNav={handleSendToLiveNav}
          onOpenDayPlanner={() => setPage('day-planner')}
        />
      )}

      {page === 'attractions' && store.plan && store.selectedRoute && (
        <PlannerAttractionsPage
          route={store.selectedRoute}
          currency={store.request.currency}
          onTogglePoi={store.togglePoi}
          onOpenMap={() => setPage('map')}
        />
      )}

      {page === 'day-planner' && store.plan && store.selectedRoute && (
        <PlannerDayPlannerPage
          route={store.selectedRoute}
          request={store.request}
          onOpenHotels={() => setPage('hotels')}
          onOpenMap={() => setPage('map')}
          onSetCustomOvernight={store.setCustomOvernight}
        />
      )}

      {page === 'hotels' && store.plan && store.selectedRoute && (
        <PlannerHotelsPage
          route={store.selectedRoute}
          currency={store.request.currency}
          onSelectHotel={store.selectHotelForDay}
          onOpenDayPlanner={() => setPage('day-planner')}
        />
      )}

      {page === 'budget' && store.plan && store.selectedRoute && (
        <PlannerBudgetPage
          request={store.request}
          route={store.selectedRoute}
          onUpdateRequest={store.updateRequest}
          onRegenerate={() => store.generatePlan()}
          isGenerating={store.isGenerating}
        />
      )}

      {page === 'saved' && (
        <PlannerSavedTripsPage
          savedTrips={store.savedTrips}
          currentPlan={store.plan}
          onSaveCurrent={handleSaveCurrent}
          onLoad={(trip) => {
            store.loadSavedTrip(trip);
            setPage('map');
          }}
          onDuplicate={store.duplicateSavedTrip}
          onRename={store.renameSavedTrip}
          onDelete={store.deleteSavedTrip}
        />
      )}

      {/* Subtle footer badge showing algorithmic engine status */}
      {store.plan && page !== 'map' && (
        <footer className="h-8 px-4 bg-white border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500 shrink-0">
          <span className="inline-flex items-center gap-1.5 truncate">
            <Sparkles className="w-3 h-3 text-indigo-500 shrink-0" />
            <span className="truncate">
              {store.plan.notices[0] || 'Multi-objective routes computed via Dijkstra, A*, Yen’s K-Paths, DBSCAN, OP, DP & Pareto.'}
            </span>
          </span>
          <span className="font-mono shrink-0 ml-2">
            {store.plan.paretoFrontierIds.length} Pareto-optimal
          </span>
        </footer>
      )}
    </div>
  );
};
