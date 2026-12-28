import React, { useState } from 'react';
import { useNavigation } from '../../context/NavigationContext';
import { TripPlan, LocationPoint } from '../../types/navigation';
import { POPULAR_LOCATIONS } from '../../services/geocodingService';
import {
  X,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Navigation,
  Calendar,
  Coffee,
  Moon,
  Clock,
  MapPin,
  Check,
  Compass,
  ArrowRight,
} from 'lucide-react';

export const TripPlannerModal: React.FC = () => {
  const {
    activeModal,
    setActiveModal,
    tripPlans,
    saveTripPlan,
    deleteTripPlan,
    loadTripIntoRoute,
    currentLocation,
  } = useNavigation();

  const [selectedTrip, setSelectedTrip] = useState<TripPlan | null>(tripPlans[0] || null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);

  // New trip form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [stops, setStops] = useState<LocationPoint[]>([
    POPULAR_LOCATIONS[0],
    POPULAR_LOCATIONS[2],
    POPULAR_LOCATIONS[1],
  ]);
  const [breakStops, setBreakStops] = useState<string[]>(['Sightseeing Break']);
  const [overnightStops, setOvernightStops] = useState<string[]>([]);

  if (activeModal !== 'trips') return null;

  const handleCreateTrip = () => {
    if (!title.trim() || stops.length < 2) return;
    const newTrip: TripPlan = {
      id: `trip-${Date.now()}`,
      title,
      description,
      stops,
      totalDistanceKm: +(stops.length * 7.5).toFixed(1),
      totalDurationMin: Math.round(stops.length * 18),
      breakStops,
      overnightStops,
      createdAt: new Date().toISOString().split('T')[0],
    };

    saveTripPlan(newTrip);
    setSelectedTrip(newTrip);
    setIsCreatingNew(false);
    setTitle('');
    setDescription('');
  };

  const handleAddStopToTrip = (loc: LocationPoint) => {
    setStops((prev) => [...prev, loc]);
  };

  const handleRemoveStopFromTrip = (idx: number) => {
    setStops((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleMoveStop = (idx: number, dir: 'up' | 'down') => {
    setStops((prev) => {
      const copy = [...prev];
      const target = dir === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= copy.length) return prev;
      const tmp = copy[idx];
      copy[idx] = copy[target];
      copy[target] = tmp;
      return copy;
    });
  };

  const toggleBreakStop = (name: string) => {
    setBreakStops((prev) =>
      prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name]
    );
  };

  const toggleOvernightStop = (name: string) => {
    setOvernightStops((prev) =>
      prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name]
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-3xl rounded-3xl glass-panel shadow-2xl bg-white overflow-hidden text-slate-800 border border-white/80 animate-in zoom-in-95 duration-200 flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="p-5 pb-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-b from-slate-50 to-transparent">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-cyan-600 flex items-center justify-center text-white shadow-md shadow-cyan-600/20">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 tracking-tight">
                Trip & Itinerary Planner
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Organize multi-stop journeys, breaks, and overnight roadtrips
              </p>
            </div>
          </div>
          <button
            onClick={() => setActiveModal(null)}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Split: Left list of trips, Right editor */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-100">
          {/* Trip List Sidebar */}
          <div className="p-4 space-y-2 overflow-y-auto bg-slate-50/50">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Saved Trips
              </span>
              <button
                onClick={() => setIsCreatingNew(true)}
                className="text-xs font-bold text-cyan-600 hover:text-cyan-700 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New</span>
              </button>
            </div>

            {tripPlans.map((trip) => (
              <div
                key={trip.id}
                onClick={() => {
                  setSelectedTrip(trip);
                  setIsCreatingNew(false);
                }}
                className={`p-3 rounded-2xl cursor-pointer transition-all border ${
                  selectedTrip?.id === trip.id && !isCreatingNew
                    ? 'bg-white border-cyan-500 shadow-md shadow-cyan-500/10'
                    : 'bg-white/60 border-slate-200/80 hover:bg-white'
                }`}
              >
                <div className="text-xs font-bold text-slate-900 truncate">
                  {trip.title}
                </div>
                <div className="text-[11px] text-slate-500 truncate mt-0.5">
                  {trip.stops.length} stops • {trip.totalDistanceKm} km • ~{trip.totalDurationMin} min
                </div>
              </div>
            ))}
          </div>

          {/* Trip Detail / Builder Area */}
          <div className="md:col-span-2 p-5 overflow-y-auto space-y-4">
            {isCreatingNew ? (
              /* Create Trip Form */
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    Create New Multi-Stop Trip
                  </h3>
                  <button
                    onClick={() => setIsCreatingNew(false)}
                    className="text-xs text-slate-400 hover:text-slate-600"
                  >
                    Cancel
                  </button>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Trip Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Pacific Coast Highway Weekend"
                    className="w-full text-xs font-medium px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-cyan-500 bg-slate-50/50"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Description & Notes
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Notes on scenic stops, restaurants, and packing..."
                    className="w-full text-xs font-medium px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-cyan-500 bg-slate-50/50 resize-none"
                  />
                </div>

                {/* Stops in New Trip */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-2">
                    Trip Sequence ({stops.length} Stops)
                  </label>
                  <div className="space-y-2">
                    {stops.map((s, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-5 h-5 rounded-full bg-cyan-600 text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className="font-semibold text-slate-800 truncate">
                            {s.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => handleMoveStop(idx, 'up')}
                            disabled={idx === 0}
                            className="p-1 text-slate-400 hover:text-slate-600 disabled:opacity-20"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleMoveStop(idx, 'down')}
                            disabled={idx === stops.length - 1}
                            className="p-1 text-slate-400 hover:text-slate-600 disabled:opacity-20"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleRemoveStopFromTrip(idx)}
                            className="p-1 text-rose-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Add Suggested Location Button */}
                  <div className="mt-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">
                      Add Stop:
                    </span>
                    {POPULAR_LOCATIONS.slice(0, 4).map((p) => (
                      <button
                        key={p.id}
                        onClick={() => handleAddStopToTrip(p)}
                        className="text-[11px] font-semibold text-slate-600 bg-slate-100 hover:bg-cyan-50 hover:text-cyan-700 px-2.5 py-1 rounded-lg shrink-0 transition-colors"
                      >
                        + {p.name.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={handleCreateTrip}
                  disabled={!title.trim() || stops.length < 2}
                  className="w-full py-3 rounded-2xl bg-cyan-600 hover:bg-cyan-700 text-white font-extrabold text-xs shadow-lg shadow-cyan-600/25 active:scale-98 transition-all disabled:opacity-40"
                >
                  Save & Build Trip
                </button>
              </div>
            ) : selectedTrip ? (
              /* Selected Trip Details */
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      {selectedTrip.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {selectedTrip.description}
                    </p>
                  </div>
                  <button
                    onClick={() => deleteTripPlan(selectedTrip.id)}
                    className="p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                    title="Delete Trip"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Metrics Pill */}
                <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-100 text-center">
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">
                      Stops
                    </div>
                    <div className="text-sm font-black text-slate-900 mt-0.5">
                      {selectedTrip.stops.length}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">
                      Distance
                    </div>
                    <div className="text-sm font-black text-cyan-600 mt-0.5">
                      {selectedTrip.totalDistanceKm} km
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">
                      Travel Time
                    </div>
                    <div className="text-sm font-black text-slate-900 mt-0.5">
                      ~{selectedTrip.totalDurationMin} min
                    </div>
                  </div>
                </div>

                {/* Stop Chain */}
                <div>
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                    Trip Itinerary Route
                  </h4>
                  <div className="space-y-2 relative pl-4 before:absolute before:left-2 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200">
                    {selectedTrip.stops.map((stop, idx) => (
                      <div
                        key={idx}
                        className="relative flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-200 text-xs shadow-sm"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0 ${
                              idx === 0
                                ? 'bg-emerald-500'
                                : idx === selectedTrip.stops.length - 1
                                ? 'bg-rose-500'
                                : 'bg-cyan-600'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div>
                            <div className="font-semibold text-slate-900">
                              {stop.name}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {stop.address}
                            </div>
                          </div>
                        </div>

                        {/* Break / Overnight Badges */}
                        <div className="flex items-center gap-1">
                          {selectedTrip.breakStops?.includes(stop.name) && (
                            <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 text-[10px] font-bold flex items-center gap-1 border border-amber-200/60">
                              <Coffee className="w-3 h-3" />
                              Break
                            </span>
                          )}
                          {selectedTrip.overnightStops?.includes(stop.name) && (
                            <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-bold flex items-center gap-1 border border-indigo-200/60">
                              <Moon className="w-3 h-3" />
                              Stay
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Load Into Navigation Button */}
                <button
                  onClick={() => loadTripIntoRoute(selectedTrip)}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white font-extrabold text-xs shadow-xl shadow-cyan-600/25 active:scale-98 transition-all flex items-center justify-center gap-2"
                >
                  <Navigation className="w-4 h-4" />
                  <span>Load Trip Into Route & Navigate</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};
