import React from 'react';
import { useNavigation } from '../../context/NavigationContext';
import {
  X,
  Star,
  MapPin,
  Clock,
  Phone,
  Plus,
  Navigation,
  ExternalLink,
  Bookmark,
  Share2,
  ShieldCheck,
  Tag,
} from 'lucide-react';

export const PlaceDetailsModal: React.FC = () => {
  const {
    selectedPlace,
    setSelectedPlace,
    addPlaceAsStop,
    setDestination,
    setIsRoutePanelOpen,
    toggleSaveLocation,
    isLocationSaved,
  } = useNavigation();

  if (!selectedPlace) return null;

  const isSaved = isLocationSaved(selectedPlace.id);

  const handleDirectionsHere = () => {
    setDestination({
      id: selectedPlace.id,
      name: selectedPlace.name,
      address: selectedPlace.address,
      coordinates: selectedPlace.coordinates,
      category: selectedPlace.category,
    });
    setSelectedPlace(null);
    setIsRoutePanelOpen(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-lg rounded-3xl glass-panel shadow-2xl bg-white overflow-hidden text-slate-800 border border-white/80 animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        {/* Hero Photo with Badge */}
        <div className="relative h-56 w-full bg-slate-900 shrink-0">
          <img
            src={selectedPlace.photoUrl}
            alt={selectedPlace.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-black/30" />

          {/* Close button */}
          <button
            onClick={() => setSelectedPlace(null)}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/50 hover:bg-black/70 text-white flex items-center justify-center backdrop-blur-md transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Badges */}
          <div className="absolute top-4 left-4 flex items-center gap-2">
            <span className="px-3 py-1 rounded-xl bg-white/90 backdrop-blur-md text-xs font-extrabold text-slate-900 uppercase tracking-wider shadow">
              {selectedPlace.category.replace('_', ' ')}
            </span>
            {selectedPlace.priceLevel && (
              <span className="px-2.5 py-1 rounded-xl bg-black/60 backdrop-blur-md text-xs font-bold text-white shadow">
                {selectedPlace.priceLevel}
              </span>
            )}
            {selectedPlace.groundedWithGoogleMaps && (
              <span className="px-2.5 py-1 rounded-xl bg-cyan-600 text-xs font-extrabold text-white flex items-center gap-1 shadow">
                <ShieldCheck className="w-3.5 h-3.5" />
                Google Maps Verified
              </span>
            )}
          </div>

          {/* Title & Quick rating */}
          <div className="absolute bottom-4 left-4 right-4 text-white">
            <h3 className="text-xl font-black tracking-tight drop-shadow-md">
              {selectedPlace.name}
            </h3>
            <div className="flex items-center gap-2 mt-1 text-sm font-semibold">
              <div className="flex items-center gap-1 text-amber-300">
                <Star className="w-4 h-4 fill-amber-300" />
                <span>{selectedPlace.rating}</span>
              </div>
              <span className="text-slate-300">({selectedPlace.reviewsCount} reviews)</span>
              <span>•</span>
              <span className="text-emerald-400 font-bold">{selectedPlace.openNow ? 'Open Now' : 'Closed'}</span>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4 divide-y divide-slate-100">
          {/* Address & Hours */}
          <div className="space-y-2 text-xs text-slate-600 font-medium">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <span>{selectedPlace.address}</span>
            </div>
            {selectedPlace.openingHours && (
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                <span>Hours: <strong className="text-slate-800">{selectedPlace.openingHours}</strong></span>
              </div>
            )}
            {selectedPlace.phone && (
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                <span>{selectedPlace.phone}</span>
              </div>
            )}
          </div>

          {/* Description */}
          <div className="pt-3">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-1.5">
              About This Location
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed font-normal">
              {selectedPlace.description}
            </p>
          </div>

          {/* Highlights & Tags */}
          {selectedPlace.tags && selectedPlace.tags.length > 0 && (
            <div className="pt-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                Features & Highlights
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {selectedPlace.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-semibold flex items-center gap-1"
                  >
                    <Tag className="w-3 h-3 text-cyan-600" />
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Real Google Maps Grounding URL & Review Snippets */}
          <div className="pt-3 bg-cyan-50/40 p-3 rounded-2xl border border-cyan-100">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-cyan-950 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-cyan-600" />
                Google Maps Verified
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={selectedPlace.googleMapsUri || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedPlace.name + ' ' + selectedPlace.address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-bold text-cyan-700 hover:text-cyan-900 flex items-center gap-1 hover:underline"
                >
                  <span>Open in Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {selectedPlace.reviewSnippets && selectedPlace.reviewSnippets.length > 0 && (
              <div className="mt-2 space-y-1">
                {selectedPlace.reviewSnippets.map((snip, i) => (
                  <div key={i} className="text-[11px] text-slate-600 italic bg-white/70 p-2 rounded-xl border border-cyan-100/50">
                    "{snip}"
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Action Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <button
            onClick={() =>
              toggleSaveLocation({
                id: selectedPlace.id,
                name: selectedPlace.name,
                address: selectedPlace.address,
                coordinates: selectedPlace.coordinates,
                category: selectedPlace.category,
              })
            }
            className={`p-3 rounded-2xl border transition-colors flex items-center justify-center ${
              isSaved
                ? 'bg-amber-50 text-amber-600 border-amber-300'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
            title={isSaved ? 'Remove from Saved' : 'Save Location'}
          >
            <Bookmark className="w-4 h-4" />
          </button>

          <button
            onClick={() => addPlaceAsStop(selectedPlace)}
            className="flex-1 py-3 px-3 rounded-2xl bg-cyan-600 hover:bg-cyan-700 text-white font-extrabold text-xs shadow-lg shadow-cyan-600/25 active:scale-98 transition-all flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add as Stop to Route</span>
          </button>

          <button
            onClick={handleDirectionsHere}
            className="flex-1 py-3 px-3 rounded-2xl bg-slate-900 hover:bg-black text-white font-extrabold text-xs shadow-lg active:scale-98 transition-all flex items-center justify-center gap-1.5"
          >
            <Navigation className="w-4 h-4" />
            <span>Directions Here</span>
          </button>
        </div>
      </div>
    </div>
  );
};
