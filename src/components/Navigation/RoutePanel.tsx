import React, { useState } from 'react';
import { useNavigation } from '../../context/NavigationContext';
import { LocationPoint } from '../../types/navigation';
import { searchLocations, reverseGeocode } from '../../services/geocodingService';
import {
  Car,
  Footprints,
  Bike,
  Train,
  ArrowUpDown,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Navigation,
  MapPin,
  X,
  Compass,
  Crosshair,
  Share2,
  Calendar,
  ArrowRight,
  Route,
} from 'lucide-react';

export const RoutePanel: React.FC = () => {
  const {
    origin,
    destination,
    waypoints,
    setOrigin,
    setDestination,
    addWaypoint,
    removeWaypoint,
    moveWaypoint,
    swapOriginDestination,
    clearRoute,
    transportMode,
    setTransportMode,
    preferences,
    setPreferences,
    isCalculatingRoute,
    calculateCurrentRoute,
    activeRoute,
    setActiveModal,
    isRoutePanelOpen,
    setIsRoutePanelOpen,
    currentLocation,
    isPointerSelectionMode,
    setIsPointerSelectionMode,
    pointerTargetField,
    setPointerTargetField,
    isNavigating,
    tripPlans,
    loadTripIntoRoute,
    setIsTravelPlannerOpen,
  } = useNavigation();

  const [showPreferences, setShowPreferences] = useState(false);
  const [activeEditingField, setActiveEditingField] = useState<'origin' | 'destination' | number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<LocationPoint[]>([]);

  if (!isRoutePanelOpen || isNavigating) return null;

  const handleSearchLocations = async (text: string) => {
    setSearchQuery(text);
    const results = await searchLocations(text, currentLocation);
    setSearchResults(results);
  };

  const openFieldSearch = async (field: 'origin' | 'destination' | number, currentVal: string) => {
    setActiveEditingField(field);
    setSearchQuery(currentVal);
    const results = await searchLocations(currentVal, currentLocation);
    setSearchResults(results);
  };

  const selectSearchedLocation = (loc: LocationPoint) => {
    if (activeEditingField === 'origin') {
      setOrigin(loc);
    } else if (activeEditingField === 'destination') {
      setDestination(loc);
    } else if (typeof activeEditingField === 'number') {
      const existing = waypoints[activeEditingField];
      if (existing) {
        removeWaypoint(existing.id);
        addWaypoint(loc);
      }
    }
    setActiveEditingField(null);
    setSearchQuery('');
    setSearchResults([]);
  };

  const handleUseCurrentLocation = async () => {
    try {
      const rev = await reverseGeocode(currentLocation);
      const loc: LocationPoint = {
        id: 'current-user-gps',
        name: `Current Location (${rev.name})`,
        address: rev.address,
        coordinates: currentLocation,
      };
      if (activeEditingField === 'destination') {
        setDestination(loc);
      } else {
        setOrigin(loc);
      }
    } catch {
      const loc: LocationPoint = {
        id: 'current-user-gps',
        name: 'My Current Location',
        address: `${currentLocation[1].toFixed(4)}, ${currentLocation[0].toFixed(4)}`,
        coordinates: currentLocation,
      };
      if (activeEditingField === 'destination') setDestination(loc);
      else setOrigin(loc);
    }
    setActiveEditingField(null);
  };

  const handleAddStopPlaceholder = () => {
    addWaypoint({
      id: `wp-${Date.now()}`,
      name: 'Select intermediate stop',
      address: 'Search or pick on map',
      coordinates: origin?.coordinates || [77.2090, 28.6139],
    });
    setActiveEditingField(waypoints.length);
    setSearchQuery('');
    searchLocations('', currentLocation).then(setSearchResults);
  };

  const isIndiaLoc = (item: LocationPoint) =>
    item.country?.toLowerCase() === 'india' ||
    item.countrycode === 'IN' ||
    item.address.toLowerCase().includes('india') ||
    item.id.startsWith('ind-');

  const activePrefCount = [
    preferences.avoidTolls,
    preferences.avoidHighways,
    preferences.ecoFriendly,
    !preferences.fastest,
  ].filter(Boolean).length;

  return (
    <aside
      aria-label="Route Planner"
      className="fixed left-4 top-[114px] z-30 w-[calc(100%-2rem)] max-w-[356px] max-h-[calc(100vh-11.5rem)] pointer-events-auto flex flex-col animate-in slide-in-from-left"
    >
      <div className="flex flex-col rounded-2xl an-card overflow-hidden max-h-full">
        {/* Compact Header */}
        <div className="px-4 py-3 flex items-center justify-between border-b border-slate-100 an-header-tint shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Route className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[13px] font-extrabold text-slate-900 tracking-[-0.015em] leading-none">
                Plan Route
              </h2>
              <p className="text-[10px] text-slate-500 font-medium mt-1 leading-none truncate">
                Multi-stop routing &amp; live telemetry
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsRoutePanelOpen(false)}
            className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
            title="Minimize panel (R)"
            aria-label="Minimize route panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto flex-1">
          {/* Segmented Transport Mode Selector */}
          <div className="px-3.5 pt-3 pb-2">
            <div className="grid grid-cols-4 gap-0.5 p-1 bg-slate-100/90 rounded-xl border border-slate-200/60">
              {(
                [
                  { mode: 'driving', label: 'Drive', icon: Car },
                  { mode: 'transit', label: 'Transit', icon: Train },
                  { mode: 'cycling', label: 'Bike', icon: Bike },
                  { mode: 'walking', label: 'Walk', icon: Footprints },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const isSelected = transportMode === item.mode;
                return (
                  <button
                    key={item.mode}
                    onClick={() => setTransportMode(item.mode)}
                    className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-cyan-600' : ''}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Connected Stops Input Timeline */}
          <div className="px-3.5 pt-1.5 pb-2">
            <div className="relative space-y-2">
              {/* Vertical connector line */}
              <div
                aria-hidden="true"
                className="absolute left-[11px] top-5 bottom-5 w-px border-l border-dashed border-slate-300 pointer-events-none"
              />

              {/* Origin */}
              <div className="relative flex items-center gap-2">
                <div className="w-6 flex items-center justify-center shrink-0 z-10">
                  <div className="w-3 h-3 rounded-full border-2 border-emerald-500 bg-white shadow-xs" />
                </div>
                <input
                  type="text"
                  readOnly={activeEditingField !== 'origin'}
                  value={activeEditingField === 'origin' ? searchQuery : origin?.name || ''}
                  placeholder="Starting point..."
                  onClick={() => openFieldSearch('origin', origin?.name || '')}
                  onChange={(e) => handleSearchLocations(e.target.value)}
                  className={`flex-1 min-w-0 text-xs font-semibold text-slate-900 placeholder:text-slate-400 rounded-xl px-3 py-2 outline-none border transition-all cursor-pointer ${
                    activeEditingField === 'origin'
                      ? 'bg-white border-cyan-500 ring-2 ring-cyan-500/15'
                      : 'bg-slate-50 hover:bg-slate-100/90 border-slate-200/70'
                  }`}
                />
                <button
                  onClick={() => {
                    setPointerTargetField('origin');
                    setIsPointerSelectionMode(true);
                    setActiveEditingField(null);
                  }}
                  title="Pick origin on map"
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                    isPointerSelectionMode && pointerTargetField === 'origin'
                      ? 'text-emerald-700 bg-emerald-50 ring-1 ring-emerald-400'
                      : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'
                  }`}
                >
                  <Crosshair className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Waypoints */}
              {waypoints.map((wp, idx) => (
                <div key={wp.id} className="relative flex items-center gap-2">
                  <div className="w-6 flex items-center justify-center shrink-0 z-10">
                    <div className="w-4 h-4 rounded-full bg-amber-500 text-white text-[9px] font-bold flex items-center justify-center shadow-xs">
                      {idx + 1}
                    </div>
                  </div>
                  <input
                    type="text"
                    readOnly={activeEditingField !== idx}
                    value={activeEditingField === idx ? searchQuery : wp.name}
                    onClick={() => openFieldSearch(idx, wp.name)}
                    onChange={(e) => handleSearchLocations(e.target.value)}
                    className={`flex-1 min-w-0 text-xs font-semibold text-slate-900 rounded-xl px-3 py-1.5 outline-none border transition-all cursor-pointer ${
                      activeEditingField === idx
                        ? 'bg-white border-cyan-500 ring-2 ring-cyan-500/15'
                        : 'bg-slate-50 hover:bg-slate-100/90 border-slate-200/70'
                    }`}
                  />
                  <div className="flex items-center shrink-0">
                    <button
                      onClick={() => moveWaypoint(idx, 'up')}
                      disabled={idx === 0}
                      className="p-1 rounded text-slate-400 hover:text-slate-700 disabled:opacity-25 cursor-pointer"
                      title="Move up"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => moveWaypoint(idx, 'down')}
                      disabled={idx === waypoints.length - 1}
                      className="p-1 rounded text-slate-400 hover:text-slate-700 disabled:opacity-25 cursor-pointer"
                      title="Move down"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => removeWaypoint(wp.id)}
                      className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Remove stop"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {/* Destination */}
              <div className="relative flex items-center gap-2">
                <div className="w-6 flex items-center justify-center shrink-0 z-10">
                  <div className="w-3 h-3 rounded-full bg-rose-500 ring-2 ring-rose-100 shadow-xs" />
                </div>
                <input
                  type="text"
                  readOnly={activeEditingField !== 'destination'}
                  value={activeEditingField === 'destination' ? searchQuery : destination?.name || ''}
                  placeholder="Destination..."
                  onClick={() => openFieldSearch('destination', destination?.name || '')}
                  onChange={(e) => handleSearchLocations(e.target.value)}
                  className={`flex-1 min-w-0 text-xs font-semibold text-slate-900 placeholder:text-slate-400 rounded-xl px-3 py-2 outline-none border transition-all cursor-pointer ${
                    activeEditingField === 'destination'
                      ? 'bg-white border-cyan-500 ring-2 ring-cyan-500/15'
                      : 'bg-slate-50 hover:bg-slate-100/90 border-slate-200/70'
                  }`}
                />
                <button
                  onClick={swapOriginDestination}
                  title="Swap start & destination"
                  className="w-8 h-8 rounded-lg text-slate-400 hover:text-cyan-700 hover:bg-cyan-50 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                >
                  <ArrowUpDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Inline Field Search Results */}
            {activeEditingField !== null && (
              <div className="mt-2.5 p-2 rounded-xl bg-white border border-slate-200 shadow-lg space-y-1.5 animate-in zoom-in-95">
                <div className="flex items-center justify-between px-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Choose {activeEditingField === 'origin' ? 'origin' : activeEditingField === 'destination' ? 'destination' : 'stop'}
                  </span>
                  <button
                    onClick={() => setActiveEditingField(null)}
                    className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={handleUseCurrentLocation}
                    className="flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg bg-cyan-50 text-cyan-800 hover:bg-cyan-100 text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                    <span className="truncate">My Location</span>
                  </button>
                  <button
                    onClick={() => {
                      const target = activeEditingField === 'origin' ? 'origin' : activeEditingField === 'destination' ? 'destination' : 'waypoint';
                      setPointerTargetField(target);
                      setIsPointerSelectionMode(true);
                      setActiveEditingField(null);
                    }}
                    className="flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg bg-rose-50 text-rose-800 hover:bg-rose-100 text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    <Crosshair className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span className="truncate">Pick on Map</span>
                  </button>
                </div>

                <div className="max-h-44 overflow-y-auto divide-y divide-slate-50">
                  {searchResults.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => selectSearchedLocation(item)}
                      className="w-full px-2 py-1.5 flex items-start gap-2 hover:bg-slate-50 rounded-lg text-left transition-colors cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-cyan-600 mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate flex items-center gap-1.5">
                          <span className="truncate">{item.name}</span>
                          {isIndiaLoc(item) && (
                            <span className="text-[9px] px-1 py-0.5 bg-orange-50 text-orange-700 rounded font-mono font-bold shrink-0">
                              IN
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {item.address}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quick row: Add stop + Options + Clear */}
            <div className="flex items-center justify-between mt-2.5 px-1">
              <button
                onClick={handleAddStopPlaceholder}
                className="flex items-center gap-1 text-[11px] font-bold text-cyan-700 hover:text-cyan-800 hover:bg-cyan-50 px-2 py-1 rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add stop</span>
              </button>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setShowPreferences(!showPreferences)}
                  className={`flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-lg transition-colors cursor-pointer ${
                    showPreferences ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>Options{activePrefCount > 0 ? ` (${activePrefCount})` : ''}</span>
                </button>

                {(origin || destination || waypoints.length > 0) && (
                  <button
                    onClick={clearRoute}
                    className="text-[11px] font-semibold text-slate-400 hover:text-rose-600 px-2 py-1 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Collapsible Preferences */}
            {showPreferences && (
              <div className="mt-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 grid grid-cols-2 gap-1.5 text-[11px] font-semibold animate-in fade-in">
                {(
                  [
                    { key: 'fastest', label: 'Fastest', accent: 'text-slate-700' },
                    { key: 'ecoFriendly', label: 'Eco-Friendly', accent: 'text-emerald-700' },
                    { key: 'avoidTolls', label: 'Avoid Tolls', accent: 'text-slate-700' },
                    { key: 'avoidHighways', label: 'No Highways', accent: 'text-slate-700' },
                  ] as const
                ).map((opt) => (
                  <label
                    key={opt.key}
                    className="flex items-center gap-2 cursor-pointer px-2 py-1.5 rounded-lg hover:bg-white transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={preferences[opt.key]}
                      onChange={(e) =>
                        setPreferences((p) => ({ ...p, [opt.key]: e.target.checked }))
                      }
                      className="rounded accent-cyan-600"
                    />
                    <span className={opt.accent}>{opt.label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Featured One-Click Corridors when route is empty */}
          {!origin && !destination && tripPlans.length > 0 && (
            <div className="px-3.5 pb-3 pt-1">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1 mb-1.5">
                Featured Corridors
              </div>
              <div className="space-y-1.5">
                {tripPlans.slice(0, 3).map((plan) => (
                  <button
                    key={plan.id}
                    onClick={() => loadTripIntoRoute(plan)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 hover:bg-white border border-slate-200/70 hover:border-cyan-400 text-left transition-all cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-900 group-hover:text-cyan-700 truncate">
                        {plan.title}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-600 shrink-0 transition-transform group-hover:translate-x-0.5" />
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5 tabular-nums">
                      {Math.round(plan.totalDistanceKm)} km · {Math.floor(plan.totalDurationMin / 60)}h {plan.totalDurationMin % 60}m · {plan.stops.length} stops
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer CTA */}
        <div className="p-3 border-t border-slate-100 bg-slate-50/50 space-y-2 shrink-0">
          <button
            onClick={() => calculateCurrentRoute()}
            disabled={!origin || !destination || isCalculatingRoute}
            className="w-full h-10 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white font-bold text-xs shadow-md shadow-cyan-600/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
          >
            {isCalculatingRoute ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Calculating Route...</span>
              </>
            ) : (
              <>
                <Navigation className="w-3.5 h-3.5" />
                <span>{activeRoute ? 'Recalculate Route' : 'Calculate Route'}</span>
              </>
            )}
          </button>

          {activeRoute && (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => setIsTravelPlannerOpen(true)}
                className="h-8 px-2.5 rounded-lg bg-white hover:bg-cyan-50 text-slate-700 hover:text-cyan-800 border border-slate-200/80 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 text-cyan-600" />
                <span>Full Itinerary</span>
              </button>
              <button
                onClick={() => setActiveModal('share-route')}
                className="h-8 px-2.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200/80 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5 text-slate-500" />
                <span>Export GPX</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
