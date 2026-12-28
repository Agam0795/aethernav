import React from 'react';
import { useNavigation } from '../../context/NavigationContext';
import { PlaceCategory } from '../../types/navigation';
import {
  X,
  Sparkles,
  Star,
  Plus,
  Coffee,
  Utensils,
  Fuel,
  Hotel,
  Landmark,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';

export const PlaceDiscoveryDrawer: React.FC = () => {
  const {
    isPlacesPanelOpen,
    setIsPlacesPanelOpen,
    places,
    selectedCategory,
    setSelectedCategory,
    setSelectedPlace,
    addPlaceAsStop,
    isSearchingPlaces,
    triggerGoogleMapsGrounding,
    groundedSummary,
    activeRoute,
    isNavigating,
  } = useNavigation();

  if (!isPlacesPanelOpen || isNavigating) return null;

  const categories: { id: PlaceCategory; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'cafe', label: 'Cafes', icon: Coffee },
    { id: 'restaurant', label: 'Food', icon: Utensils },
    { id: 'gas_station', label: 'Fuel & EV', icon: Fuel },
    { id: 'hotel', label: 'Hotels', icon: Hotel },
    { id: 'attraction', label: 'Sights', icon: Landmark },
  ];

  return (
    <aside
      aria-label="Discover places along route"
      className="fixed right-4 top-[114px] bottom-[72px] z-30 w-[calc(100%-2rem)] max-w-[372px] pointer-events-auto flex flex-col animate-in slide-in-from-right"
    >
      <div className="flex-1 flex flex-col rounded-2xl an-card overflow-hidden">
        {/* Drawer Header */}
        <div className="px-4 py-3 flex items-center justify-between border-b border-slate-100 an-header-tint shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[13px] font-extrabold text-slate-900 tracking-[-0.015em] leading-none">
                Discover Nearby
              </h2>
              <p className="text-[10px] text-slate-500 font-medium mt-1 leading-none truncate">
                {activeRoute ? 'Verified places along your corridor' : 'Top local recommendations'}
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsPlacesPanelOpen(false)}
            className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close places drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Categories Bar */}
        <div className="px-3 py-2 bg-slate-50/70 border-b border-slate-100 flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0">
          <button
            onClick={() => setSelectedCategory(null)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all shrink-0 cursor-pointer ${
              selectedCategory === null
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200/70'
            }`}
          >
            All
          </button>
          {categories.map((c) => {
            const Icon = c.icon;
            const isSel = selectedCategory === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setSelectedCategory(c.id)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all shrink-0 cursor-pointer ${
                  isSel
                    ? 'bg-cyan-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200/70'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{c.label}</span>
              </button>
            );
          })}
        </div>

        {/* Grounding Banner */}
        <div className="px-3.5 py-2.5 bg-cyan-50/60 border-b border-cyan-100/70 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-cyan-900">
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-600" />
              <span>Maps Grounding</span>
            </span>
            <button
              onClick={() => triggerGoogleMapsGrounding()}
              disabled={isSearchingPlaces}
              className="text-[10px] font-bold text-cyan-700 hover:text-cyan-900 flex items-center gap-1 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${isSearchingPlaces ? 'animate-spin' : ''}`} />
              <span>{isSearchingPlaces ? 'Verifying...' : 'Refresh'}</span>
            </button>
          </div>
          {groundedSummary && (
            <p className="text-[11px] text-cyan-900/75 mt-1 line-clamp-2 leading-relaxed">
              {groundedSummary}
            </p>
          )}
        </div>

        {/* Places List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {places.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs font-medium">
              No places found in this category nearby.
            </div>
          ) : (
            places.map((place) => (
              <div
                key={place.id}
                onClick={() => setSelectedPlace(place)}
                className="group p-2.5 rounded-xl bg-white border border-slate-200/70 hover:border-cyan-400 hover:shadow-md transition-all cursor-pointer flex gap-2.5"
              >
                <div className="w-18 h-18 rounded-lg overflow-hidden bg-slate-100 shrink-0 relative">
                  <img
                    src={place.photoUrl}
                    alt={place.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {place.groundedWithGoogleMaps && (
                    <span className="absolute top-1 left-1 bg-slate-900/85 text-[9px] text-cyan-300 font-bold px-1.5 py-0.5 rounded">
                      Verified
                    </span>
                  )}
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-1">
                      <h4 className="text-xs font-bold text-slate-900 group-hover:text-cyan-700 truncate">
                        {place.name}
                      </h4>
                      <span className="text-[10px] text-slate-400 font-semibold shrink-0">
                        {place.priceLevel}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 mt-0.5 text-[11px] text-amber-600 font-bold tabular-nums">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      <span>{place.rating}</span>
                      <span className="text-slate-400 font-normal text-[10px]">
                        ({place.reviewsCount})
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {place.address}
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-1.5 pt-1.5 border-t border-slate-100 text-[10px]">
                    <span className="font-semibold text-cyan-700 tabular-nums">
                      {place.distanceFromRouteKm !== undefined
                        ? `${place.distanceFromRouteKm} km off route`
                        : 'Nearby'}
                    </span>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        addPlaceAsStop(place);
                      }}
                      className="px-2 py-0.5 rounded-md bg-slate-100 group-hover:bg-cyan-600 group-hover:text-white text-slate-700 font-bold flex items-center gap-0.5 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </aside>
  );
};
