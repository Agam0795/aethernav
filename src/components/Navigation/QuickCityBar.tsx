import React, { useState } from 'react';
import { useNavigation } from '../../context/NavigationContext';
import { Coordinates } from '../../types/navigation';
import {
  Plane,
  X,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  Globe,
} from 'lucide-react';

interface CityHub {
  id: string;
  name: string;
  country: string;
  code: string;
  region: 'india' | 'world';
  tagline: string;
  coordinates: Coordinates; // [lng, lat]
  zoom: number;
}

const FEATURED_CITIES: CityHub[] = [
  { id: 'delhi', name: 'New Delhi', country: 'India', code: 'IN', region: 'india', tagline: 'India Gate & Connaught Place', coordinates: [77.2090, 28.6139], zoom: 13.5 },
  { id: 'mumbai', name: 'Mumbai', country: 'India', code: 'IN', region: 'india', tagline: 'Gateway of India & Marine Drive', coordinates: [72.8347, 18.9220], zoom: 13.5 },
  { id: 'bengaluru', name: 'Bengaluru', country: 'India', code: 'IN', region: 'india', tagline: 'Vidhana Soudha & Cubbon Park', coordinates: [77.5946, 12.9716], zoom: 13.8 },
  { id: 'agra', name: 'Agra', country: 'India', code: 'IN', region: 'india', tagline: 'Taj Mahal Heritage Corridor', coordinates: [78.0421, 27.1751], zoom: 14.5 },
  { id: 'jaipur', name: 'Jaipur', country: 'India', code: 'IN', region: 'india', tagline: 'Hawa Mahal & Pink City', coordinates: [75.8267, 26.9239], zoom: 14.0 },
  { id: 'goa', name: 'Goa', country: 'India', code: 'IN', region: 'india', tagline: 'Panaji Waterfront & Coast', coordinates: [73.8278, 15.4909], zoom: 13.0 },
  { id: 'hyderabad', name: 'Hyderabad', country: 'India', code: 'IN', region: 'india', tagline: 'Charminar & Hussain Sagar', coordinates: [78.4747, 17.3616], zoom: 13.5 },
  { id: 'kolkata', name: 'Kolkata', country: 'India', code: 'IN', region: 'india', tagline: 'Victoria Memorial & Howrah', coordinates: [88.3426, 22.5448], zoom: 13.5 },
  { id: 'varanasi', name: 'Varanasi', country: 'India', code: 'IN', region: 'india', tagline: 'Dashashwamedh & Ganga Ghats', coordinates: [83.0076, 25.3176], zoom: 14.2 },

  { id: 'dubai', name: 'Dubai', country: 'UAE', code: 'AE', region: 'world', tagline: 'Burj Khalifa & Downtown', coordinates: [55.2744, 25.1972], zoom: 13.8 },
  { id: 'paris', name: 'Paris', country: 'France', code: 'FR', region: 'world', tagline: 'Eiffel Tower & Champ de Mars', coordinates: [2.2945, 48.8584], zoom: 14.0 },
  { id: 'london', name: 'London', country: 'UK', code: 'GB', region: 'world', tagline: 'Westminster & Big Ben', coordinates: [-0.1246, 51.5007], zoom: 13.8 },
  { id: 'tokyo', name: 'Tokyo', country: 'Japan', code: 'JP', region: 'world', tagline: 'Shibuya & Shinjuku', coordinates: [139.7005, 35.6595], zoom: 14.0 },
  { id: 'newyork', name: 'New York', country: 'USA', code: 'US', region: 'world', tagline: 'Manhattan & Central Park', coordinates: [-73.9855, 40.7580], zoom: 13.8 },
  { id: 'singapore', name: 'Singapore', country: 'Singapore', code: 'SG', region: 'world', tagline: 'Marina Bay Sands & Gardens', coordinates: [103.8607, 1.2838], zoom: 14.0 },
];

export const QuickCityBar: React.FC = () => {
  const {
    isQuickCityBarOpen,
    setIsQuickCityBarOpen,
    teleportTo,
    mapCenter,
    isNavigating,
  } = useNavigation();

  const [filter, setFilter] = useState<'all' | 'india' | 'world'>('all');
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);

  if (!isQuickCityBarOpen || isNavigating) return null;

  const filteredCities = FEATURED_CITIES.filter((city) => {
    if (filter === 'india') return city.region === 'india';
    if (filter === 'world') return city.region === 'world';
    return true;
  });

  const scroll = (direction: 'left' | 'right') => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({
        left: direction === 'left' ? -280 : 280,
        behavior: 'smooth',
      });
    }
  };

  return (
    <div className="absolute top-[72px] left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-4xl z-35 pointer-events-auto animate-in slide-in-from-top-3">
      <div className="rounded-2xl an-card p-3 overflow-hidden select-none">
        {/* Header Bar */}
        <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-slate-900 flex items-center justify-center text-white shrink-0">
              <Plane className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-xs text-slate-900 tracking-tight">
                City Teleport
              </h3>
              <p className="text-[11px] text-slate-500">
                Instant aerial flight to major hubs
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Segmented Filter */}
            <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200/70">
              {(
                [
                  { id: 'all', label: `All (${FEATURED_CITIES.length})` },
                  { id: 'india', label: 'India' },
                  { id: 'world', label: 'Global', icon: <Globe className="w-3 h-3" /> },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer ${
                    filter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {'icon' in tab && tab.icon}
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            <div className="hidden sm:flex items-center gap-1">
              <button
                onClick={() => scroll('left')}
                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
                title="Scroll left"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => scroll('right')}
                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
                title="Scroll right"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              onClick={() => setIsQuickCityBarOpen(false)}
              className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer"
              title="Close (Esc)"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Horizontal City Cards */}
        <div
          ref={scrollContainerRef}
          className="flex items-center gap-2 pt-2.5 overflow-x-auto no-scrollbar scroll-smooth"
        >
          {filteredCities.map((city) => {
            const isNear =
              Math.abs(mapCenter[0] - city.coordinates[0]) < 0.3 &&
              Math.abs(mapCenter[1] - city.coordinates[1]) < 0.3;

            return (
              <button
                key={city.id}
                onClick={() => teleportTo(city.coordinates, city.zoom)}
                className={`group shrink-0 w-44 text-left p-2.5 rounded-xl border transition-all cursor-pointer active:scale-[0.98] ${
                  isNear
                    ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                    : 'bg-slate-50/80 hover:bg-white border-slate-200/70 hover:border-cyan-400 text-slate-900'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0 ${
                        isNear
                          ? 'bg-cyan-500/20 text-cyan-300'
                          : city.region === 'india'
                          ? 'bg-orange-100 text-orange-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {city.code}
                    </span>
                    <span className="text-xs font-bold truncate">
                      {city.name}
                    </span>
                  </div>
                  <ArrowUpRight
                    className={`w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                      isNear ? 'text-cyan-400' : 'text-slate-400 group-hover:text-cyan-600'
                    }`}
                  />
                </div>
                <div
                  className={`text-[10px] truncate mt-1 ${
                    isNear ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {city.tagline}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
