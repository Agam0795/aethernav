import React, { useState } from 'react';
import { useNavigation } from '../../context/NavigationContext';
import { LocationPoint } from '../../types/navigation';
import {
  X,
  Bookmark,
  Home,
  Briefcase,
  Star,
  Navigation,
  Trash2,
  Plus,
  MapPin,
  ArrowRight,
} from 'lucide-react';

export const SavedPlacesModal: React.FC = () => {
  const {
    activeModal,
    setActiveModal,
    savedPlaces,
    toggleSaveLocation,
    setDestination,
    addWaypoint,
    setIsRoutePanelOpen,
  } = useNavigation();

  const [newPlaceName, setNewPlaceName] = useState('');
  const [newPlaceAddress, setNewPlaceAddress] = useState('');

  if (activeModal !== 'saved') return null;

  const handleNavigateTo = (loc: LocationPoint) => {
    setDestination(loc);
    setActiveModal(null);
    setIsRoutePanelOpen(true);
  };

  const handleAddCustom = () => {
    if (!newPlaceName.trim()) return;
    toggleSaveLocation({
      id: `custom-saved-${Date.now()}`,
      name: newPlaceName,
      address: newPlaceAddress || 'Custom Location Bookmark',
      coordinates: [-122.4194 + (Math.random() - 0.5) * 0.04, 37.7749 + (Math.random() - 0.5) * 0.04],
      category: 'saved',
    });
    setNewPlaceName('');
    setNewPlaceAddress('');
  };

  const getIconForSaved = (name: string) => {
    const n = name.toLowerCase();
    if (n.includes('home')) return <Home className="w-4 h-4 text-cyan-600" />;
    if (n.includes('work') || n.includes('office')) return <Briefcase className="w-4 h-4 text-blue-600" />;
    return <Star className="w-4 h-4 text-amber-500" />;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-lg rounded-3xl glass-panel shadow-2xl bg-white overflow-hidden text-slate-800 border border-white/80 animate-in zoom-in-95 duration-200 flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="p-5 pb-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-b from-slate-50 to-transparent">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-cyan-600 flex items-center justify-center text-white shadow-md shadow-cyan-600/20">
              <Bookmark className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 tracking-tight">
                Saved Places & Bookmarks
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Quick access to frequent destinations and favorite spots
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

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Add New Custom Place */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="text-xs font-bold text-slate-700">Add New Place</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={newPlaceName}
                onChange={(e) => setNewPlaceName(e.target.value)}
                placeholder="Name (e.g. Gym, Studio)"
                className="text-xs font-medium px-3 py-2 rounded-xl bg-white border border-slate-200 outline-none focus:border-cyan-500"
              />
              <input
                type="text"
                value={newPlaceAddress}
                onChange={(e) => setNewPlaceAddress(e.target.value)}
                placeholder="Address or neighborhood"
                className="text-xs font-medium px-3 py-2 rounded-xl bg-white border border-slate-200 outline-none focus:border-cyan-500"
              />
            </div>
            <button
              onClick={handleAddCustom}
              disabled={!newPlaceName.trim()}
              className="w-full py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Save Bookmark</span>
            </button>
          </div>

          {/* List of Saved Places */}
          <div className="space-y-2">
            {savedPlaces.map((place) => (
              <div
                key={place.id}
                className="p-3 rounded-2xl bg-white border border-slate-200 hover:border-cyan-500/50 shadow-sm flex items-center justify-between gap-3 group transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                    {getIconForSaved(place.name)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 group-hover:text-cyan-700 truncate">
                      {place.name}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {place.address}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => handleNavigateTo(place)}
                    className="px-3 py-1.5 rounded-xl bg-cyan-50 hover:bg-cyan-100 text-cyan-800 text-xs font-bold transition-colors flex items-center gap-1"
                    title="Navigate Here"
                  >
                    <Navigation className="w-3 h-3" />
                    <span>Go</span>
                  </button>

                  <button
                    onClick={() => toggleSaveLocation(place)}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors"
                    title="Remove from Saved"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
