import React, { useState, useEffect, useRef } from 'react';
import { useNavigation } from '../../context/NavigationContext';
import { searchLocations, POPULAR_LOCATIONS } from '../../services/geocodingService';
import { calculateDistanceKm, formatDistance } from '../../services/routingService';
import { LocationPoint, PlaceCategory } from '../../types/navigation';
import {
  Search,
  Navigation,
  Compass,
  User,
  Settings,
  Bookmark,
  Coffee,
  Utensils,
  Fuel,
  Hotel,
  Landmark,
  ParkingCircle,
  X,
  MapPin,
  WifiOff,
  CornerUpRight,
  Crosshair,
  Globe,
  Sparkles,
  Signpost,
} from 'lucide-react';

type SearchRegionFilter = 'all' | 'india' | 'global';

interface SearchBarProps {
  onOpenWaymark?: () => void;
  onOpenPlanner?: () => void;
}

export const SearchBar: React.FC<SearchBarProps> = ({ onOpenWaymark, onOpenPlanner }) => {
  const {
    currentLocation,
    setDestination,
    mapCenter,
    setMapCenter,
    setMapZoom,
    setActiveModal,
    isRoutePanelOpen,
    setIsRoutePanelOpen,
    selectedCategory,
    setSelectedCategory,
    setIsPlacesPanelOpen,
    triggerGoogleMapsGrounding,
    offlineMode,
    settings,
    setIsPointerSelectionMode,
    setPointerTargetField,
    isQuickCityBarOpen,
    isNavigating,
  } = useNavigation();

  const [query, setQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<SearchRegionFilter>('all');
  const [suggestions, setSuggestions] = useState<LocationPoint[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus search on '/' shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        !e.shiftKey &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement) &&
        !(e.target as HTMLElement).isContentEditable
      ) {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Debounced search query
  useEffect(() => {
    if (!isOpen && query.trim().length === 0) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsLoading(true);
      const results = await searchLocations(query, mapCenter);
      setSuggestions(results);
      setIsLoading(false);
      setSelectedIndex(-1);
    }, 180);

    return () => clearTimeout(timer);
  }, [query, isOpen, mapCenter]);

  // Click outside to dismiss suggestions
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (isNavigating) return null;

  const isPlaceInIndia = (loc: LocationPoint) => {
    return (
      loc.country?.toLowerCase() === 'india' ||
      loc.countrycode === 'IN' ||
      loc.address.toLowerCase().includes('india') ||
      loc.id.startsWith('ind-')
    );
  };

  // Filtered suggestions based on active region chip
  const filteredSuggestions = suggestions.filter((loc) => {
    if (regionFilter === 'all') return true;
    const isInd = isPlaceInIndia(loc);
    if (regionFilter === 'india') return isInd;
    if (regionFilter === 'global') return !isInd;
    return true;
  });

  const handleSelectLocation = (loc: LocationPoint) => {
    setQuery(loc.name);
    setIsOpen(false);
    setDestination(loc);
    setMapCenter(loc.coordinates);
    setMapZoom(14);
    setIsRoutePanelOpen(true);
  };

  const handleDirectRoute = (e: React.MouseEvent, loc: LocationPoint) => {
    e.stopPropagation();
    setQuery(loc.name);
    setIsOpen(false);
    setDestination(loc);
    setMapCenter(loc.coordinates);
    setMapZoom(14);
    setIsRoutePanelOpen(true);
  };

  const handleCategoryClick = (category: PlaceCategory) => {
    if (selectedCategory === category) {
      setSelectedCategory(null);
      setIsPlacesPanelOpen(false);
    } else {
      setSelectedCategory(category);
      setIsPlacesPanelOpen(true);
      triggerGoogleMapsGrounding(category);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown') setIsOpen(true);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < filteredSuggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : filteredSuggestions.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0 && filteredSuggestions[selectedIndex]) {
        handleSelectLocation(filteredSuggestions[selectedIndex]);
      } else if (filteredSuggestions.length > 0) {
        handleSelectLocation(filteredSuggestions[0]);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      inputRef.current?.blur();
    }
  };

  const getCategoryIcon = (cat?: string) => {
    if (!cat) return <MapPin className="w-4 h-4 text-cyan-600" />;
    const c = cat.toLowerCase();
    if (c.includes('cafe') || c.includes('coffee')) return <Coffee className="w-4 h-4 text-amber-600" />;
    if (c.includes('restaurant') || c.includes('food')) return <Utensils className="w-4 h-4 text-orange-600" />;
    if (c.includes('fuel') || c.includes('gas') || c.includes('charging')) return <Fuel className="w-4 h-4 text-emerald-600" />;
    if (c.includes('hotel')) return <Hotel className="w-4 h-4 text-indigo-600" />;
    if (c.includes('attraction') || c.includes('monument') || c.includes('tourism')) return <Landmark className="w-4 h-4 text-purple-600" />;
    return <MapPin className="w-4 h-4 text-cyan-600" />;
  };

  const indiaHighlights = POPULAR_LOCATIONS.filter((l) => isPlaceInIndia(l)).slice(0, 5);
  const globalHighlights = POPULAR_LOCATIONS.filter((l) => !isPlaceInIndia(l)).slice(0, 4);

  const discoveryPills: { id: PlaceCategory; label: string; icon: React.ReactNode; activeClass: string; iconClass: string }[] = [
    { id: 'cafe', label: 'Cafes', icon: <Coffee className="w-3.5 h-3.5" />, activeClass: 'bg-amber-600 text-white border-amber-600 shadow-md shadow-amber-600/25', iconClass: 'text-amber-500' },
    { id: 'restaurant', label: 'Restaurants', icon: <Utensils className="w-3.5 h-3.5" />, activeClass: 'bg-orange-600 text-white border-orange-600 shadow-md shadow-orange-600/25', iconClass: 'text-orange-500' },
    { id: 'gas_station', label: 'EV & Fuel', icon: <Fuel className="w-3.5 h-3.5" />, activeClass: 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/25', iconClass: 'text-emerald-500' },
    { id: 'hotel', label: 'Hotels', icon: <Hotel className="w-3.5 h-3.5" />, activeClass: 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/25', iconClass: 'text-indigo-500' },
    { id: 'attraction', label: 'Attractions', icon: <Landmark className="w-3.5 h-3.5" />, activeClass: 'bg-purple-600 text-white border-purple-600 shadow-md shadow-purple-600/25', iconClass: 'text-purple-500' },
    { id: 'parking', label: 'Parking', icon: <ParkingCircle className="w-3.5 h-3.5" />, activeClass: 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-600/25', iconClass: 'text-blue-500' },
  ];

  return (
    <header className="absolute top-3.5 left-4 right-4 z-40 flex flex-col items-center pointer-events-none">
      {/* Main Command Bar */}
      <div className="w-full max-w-4xl flex items-center justify-between gap-2.5 pointer-events-auto">
        {/* Brand Identity Pill */}
        <div className="flex items-center gap-2.5 pl-2 pr-3.5 h-12 rounded-2xl an-card shrink-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-slate-900 via-cyan-900 to-cyan-600 flex items-center justify-center text-white shadow-sm">
            <Compass className="w-4 h-4" />
          </div>
          <div className="hidden sm:flex flex-col leading-none">
            <span className="font-extrabold text-[13px] tracking-[-0.025em] text-slate-900">
              AetherNav
            </span>
            <span className="text-[10px] font-semibold text-slate-500 mt-0.5 flex items-center gap-1">
              <span className={`w-1.5 h-1.5 rounded-full ${offlineMode ? 'bg-amber-500' : 'bg-emerald-500'}`} />
              <span>{offlineMode ? 'Offline' : 'Route Studio'}</span>
            </span>
          </div>
          {offlineMode && (
            <button
              onClick={() => setActiveModal('settings')}
              title="Configure Offline Maps"
              className="hidden lg:flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 border border-amber-200/80 text-amber-800 text-[10px] font-bold hover:bg-amber-100 transition-colors cursor-pointer"
            >
              <WifiOff className="w-3 h-3 text-amber-600" />
            </button>
          )}
        </div>

        {/* Central Search Omnibar */}
        <div ref={containerRef} className="relative flex-1 max-w-xl">
          <div className="flex items-center gap-2 pl-3.5 pr-1.5 h-12 rounded-2xl an-card focus-within:ring-2 focus-within:ring-cyan-500/35 focus-within:border-cyan-500/50 transition-all">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setIsOpen(true);
              }}
              onFocus={() => setIsOpen(true)}
              onKeyDown={handleKeyDown}
              placeholder="Search cities, landmarks, or addresses..."
              className="w-full bg-transparent text-[13px] text-slate-900 placeholder:text-slate-400 outline-none font-medium"
            />
            {query ? (
              <button
                onClick={() => {
                  setQuery('');
                  setSuggestions([]);
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <kbd className="hidden lg:inline-flex items-center justify-center w-6 h-6 rounded-lg bg-slate-100 border border-slate-200/80 text-[10px] font-mono font-semibold text-slate-400 shrink-0">
                /
              </kbd>
            )}

            {/* Quick Pinpoint Trigger */}
            <button
              onClick={() => {
                setPointerTargetField(null);
                setIsPointerSelectionMode(true);
                setIsOpen(false);
              }}
              title="Pinpoint on map"
              aria-label="Pinpoint on map"
              className="w-8 h-8 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <Crosshair className="w-4 h-4" />
            </button>

            {/* Primary Directions Toggle */}
            <button
              onClick={() => setIsRoutePanelOpen(!isRoutePanelOpen)}
              title="Toggle Route Planner (R)"
              className={`flex items-center gap-1.5 px-3 h-9 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                isRoutePanelOpen
                  ? 'bg-slate-900 text-white shadow-sm hover:bg-slate-800'
                  : 'bg-cyan-600 text-white hover:bg-cyan-700 shadow-sm shadow-cyan-600/25'
              }`}
            >
              <Navigation className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Directions</span>
            </button>
          </div>

          {/* Autocomplete Dropdown */}
          {isOpen && (
            <div className="absolute top-full left-0 right-0 mt-2 rounded-2xl an-card overflow-hidden divide-y divide-slate-100 z-50 animate-in zoom-in-95">
              {/* Filter Tabs Header */}
              <div className="px-3 py-2 bg-slate-50/90 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {(
                    [
                      { id: 'all', label: 'All', icon: <Sparkles className="w-3 h-3" /> },
                      { id: 'india', label: 'India', badge: 'IN' },
                      { id: 'global', label: 'Worldwide', icon: <Globe className="w-3 h-3" /> },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setRegionFilter(tab.id)}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        regionFilter === tab.id
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'text-slate-600 hover:bg-white hover:text-slate-900'
                      }`}
                    >
                      {'badge' in tab ? (
                        <span className={`text-[9px] font-mono px-1 rounded ${regionFilter === tab.id ? 'bg-orange-500/30 text-orange-200' : 'bg-orange-100 text-orange-700'}`}>
                          {tab.badge}
                        </span>
                      ) : (
                        tab.icon
                      )}
                      <span>{tab.label}</span>
                    </button>
                  ))}
                </div>

                <span className="text-[10px] font-semibold text-slate-400 tabular-nums">
                  {isLoading ? 'Searching...' : `${filteredSuggestions.length} results`}
                </span>
              </div>

              {/* Pinpoint on Map Action Row */}
              <button
                onClick={() => {
                  setPointerTargetField(null);
                  setIsPointerSelectionMode(true);
                  setIsOpen(false);
                }}
                className="w-full px-3.5 py-2.5 flex items-center gap-2.5 bg-rose-50/40 hover:bg-rose-50 text-slate-800 transition-colors text-left cursor-pointer group"
              >
                <div className="w-7 h-7 rounded-lg bg-white border border-rose-200/70 flex items-center justify-center text-rose-600 group-hover:scale-105 transition-transform shrink-0">
                  <Crosshair className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 group-hover:text-rose-700">
                    Pinpoint on map
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    Click anywhere on the canvas to drop a precision pin
                  </div>
                </div>
              </button>

              {/* Suggestions List */}
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-50">
                {!query && regionFilter === 'all' ? (
                  <>
                    <div className="px-3.5 py-1.5 bg-slate-50/70 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Featured in India
                    </div>
                    {indiaHighlights.map((loc) => {
                      const distKm = calculateDistanceKm(currentLocation, loc.coordinates);
                      const formattedDist = formatDistance(distKm * 1000, settings.imperialUnits);

                      return (
                        <div
                          key={loc.id}
                          onClick={() => handleSelectLocation(loc)}
                          className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors text-left group cursor-pointer"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <div className="w-7 h-7 rounded-lg bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0 mt-0.5 text-orange-700 font-mono font-bold text-[10px]">
                              IN
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 group-hover:text-cyan-700 truncate flex items-center gap-1.5">
                                <span>{loc.name}</span>
                                {loc.city && (
                                  <span className="text-[10px] px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded font-medium">
                                    {loc.city}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                {loc.address}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[10px] font-medium text-slate-400 tabular-nums">{formattedDist}</span>
                            <button
                              onClick={(e) => handleDirectRoute(e, loc)}
                              title="Directions"
                              className="p-1.5 rounded-lg bg-slate-100 group-hover:bg-slate-900 group-hover:text-white text-slate-500 transition-colors cursor-pointer"
                            >
                              <CornerUpRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}

                    <div className="px-3.5 py-1.5 bg-slate-50/70 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Global Landmarks
                    </div>
                    {globalHighlights.map((loc) => {
                      const distKm = calculateDistanceKm(currentLocation, loc.coordinates);
                      const formattedDist = formatDistance(distKm * 1000, settings.imperialUnits);

                      return (
                        <div
                          key={loc.id}
                          onClick={() => handleSelectLocation(loc)}
                          className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors text-left group cursor-pointer"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <div className="w-7 h-7 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0 mt-0.5 text-blue-700">
                              <Globe className="w-3.5 h-3.5" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 group-hover:text-cyan-700 truncate flex items-center gap-1.5">
                                <span>{loc.name}</span>
                                {loc.city && (
                                  <span className="text-[10px] px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded font-medium">
                                    {loc.city}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                {loc.address}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[10px] font-medium text-slate-400 tabular-nums">{formattedDist}</span>
                            <button
                              onClick={(e) => handleDirectRoute(e, loc)}
                              title="Directions"
                              className="p-1.5 rounded-lg bg-slate-100 group-hover:bg-slate-900 group-hover:text-white text-slate-500 transition-colors cursor-pointer"
                            >
                              <CornerUpRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </>
                ) : (
                  filteredSuggestions.map((loc, idx) => {
                    const distKm = calculateDistanceKm(currentLocation, loc.coordinates);
                    const formattedDist = formatDistance(distKm * 1000, settings.imperialUnits);
                    const inIndia = isPlaceInIndia(loc);
                    const isItemActive = idx === selectedIndex;

                    return (
                      <div
                        key={loc.id}
                        onClick={() => handleSelectLocation(loc)}
                        className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors text-left group cursor-pointer ${
                          isItemActive ? 'bg-cyan-50' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div className="w-7 h-7 rounded-lg bg-slate-100 group-hover:bg-cyan-50 flex items-center justify-center shrink-0 mt-0.5 transition-colors">
                            {getCategoryIcon(loc.category)}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate flex items-center gap-1.5">
                              <span>{loc.name}</span>
                              {inIndia ? (
                                <span className="text-[9px] px-1.5 py-0.5 bg-orange-50 text-orange-700 border border-orange-100 rounded font-mono font-bold shrink-0">
                                  IN
                                </span>
                              ) : loc.country ? (
                                <span className="text-[9px] px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded font-medium shrink-0">
                                  {loc.country}
                                </span>
                              ) : null}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate mt-0.5">
                              {loc.address}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[10px] font-medium text-slate-400 tabular-nums">
                            {formattedDist}
                          </span>
                          <button
                            onClick={(e) => handleDirectRoute(e, loc)}
                            title="Get Directions"
                            className="p-1.5 rounded-lg bg-slate-100 group-hover:bg-slate-900 group-hover:text-white text-slate-500 transition-colors cursor-pointer"
                          >
                            <CornerUpRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}

                {filteredSuggestions.length === 0 && query && (
                  <div className="px-4 py-7 text-center text-xs text-slate-500 font-medium">
                    No places found matching "{query}". Try a city name, landmark, or coordinates.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Unified Utility Action Capsule */}
        <div className="flex items-center gap-0.5 p-1 h-12 rounded-2xl an-card shrink-0">
          {onOpenPlanner && (
            <button
              onClick={onOpenPlanner}
              title="Open AI Multi-Route Planner Studio"
              aria-label="Open AI Multi-Route Planner Studio"
              className="h-9 px-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-600 text-indigo-800 hover:text-white border border-indigo-200/70 hover:border-indigo-600 flex items-center gap-1.5 text-[11px] font-bold transition-colors cursor-pointer mr-0.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden md:inline">AI Planner</span>
            </button>
          )}
          {onOpenWaymark && (
            <button
              onClick={onOpenWaymark}
              title="Open Waymark Road-Trip Planner"
              aria-label="Open Waymark Road-Trip Planner"
              className="h-9 px-2.5 rounded-xl bg-teal-50 hover:bg-teal-600 text-teal-800 hover:text-white border border-teal-200/70 hover:border-teal-600 flex items-center gap-1.5 text-[11px] font-bold transition-colors cursor-pointer mr-0.5"
            >
              <Signpost className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Waymark</span>
            </button>
          )}
          <button
            onClick={() => setActiveModal('saved')}
            title="Saved Places"
            aria-label="Saved Places"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <Bookmark className="w-4 h-4" />
          </button>
          <button
            onClick={() => setActiveModal('profile')}
            title="Profile & Vehicles"
            aria-label="Profile & Vehicles"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <User className="w-4 h-4" />
          </button>
          <button
            onClick={() => setActiveModal('settings')}
            title="Settings & Offline Maps"
            aria-label="Settings & Offline Maps"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Discovery Category Strip (hidden when QuickCityBar occupies the slot) */}
      {!isQuickCityBarOpen && (
        <div className="w-full max-w-4xl mt-2 flex items-center justify-start sm:justify-center gap-1.5 overflow-x-auto no-scrollbar pointer-events-auto pb-0.5">
          {discoveryPills.map((pill) => {
            const isActive = selectedCategory === pill.id;
            return (
              <button
                key={pill.id}
                onClick={() => handleCategoryClick(pill.id)}
                className={`flex items-center gap-1.5 px-3 h-8 rounded-full text-[11px] font-bold whitespace-nowrap transition-all border cursor-pointer active:scale-95 ${
                  isActive
                    ? pill.activeClass
                    : 'an-chrome hover:border-slate-400/40'
                }`}
              >
                <span className={isActive ? 'text-white' : pill.iconClass}>
                  {pill.icon}
                </span>
                <span>{pill.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
};
