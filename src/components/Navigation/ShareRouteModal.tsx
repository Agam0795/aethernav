import React, { useState } from 'react';
import { useNavigation } from '../../context/NavigationContext';
import { formatDistance, formatDuration } from '../../services/routingService';
import {
  Share2,
  X,
  Download,
  Copy,
  Check,
  FileCode,
  FileText,
  Printer,
  ExternalLink,
  Navigation,
  MapPin,
  Sparkles,
} from 'lucide-react';

export const ShareRouteModal: React.FC = () => {
  const {
    activeModal,
    setActiveModal,
    activeRoute,
    origin,
    destination,
    waypoints,
    settings,
  } = useNavigation();

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  if (activeModal !== 'share-route') return null;

  // 1. Generate GPX XML
  const handleExportGPX = () => {
    if (!activeRoute) return;

    const routeName = `${origin?.name || 'Origin'} to ${destination?.name || 'Destination'}`;
    const coordinates = activeRoute.geometry.coordinates; // [lng, lat]

    const trkpts = coordinates
      .map(
        ([lng, lat]) =>
          `      <trkpt lat="${lat.toFixed(6)}" lon="${lng.toFixed(6)}"></trkpt>`
      )
      .join('\n');

    const gpxContent = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="AetherNav Next-Gen Navigation Platform" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata>
    <name>${routeName}</name>
    <desc>Calculated with AetherNav. Distance: ${(activeRoute.distanceMeters / 1000).toFixed(1)} km, Duration: ${Math.round(activeRoute.durationSeconds / 60)} min</desc>
    <time>${new Date().toISOString()}</time>
  </metadata>
  <trk>
    <name>${routeName}</name>
    <trkseg>
${trkpts}
    </trkseg>
  </trk>
</gpx>`;

    const blob = new Blob([gpxContent], { type: 'application/gpx+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AetherNav_${(origin?.name || 'Route').replace(/[^a-zA-Z0-9]/g, '_')}_to_${(destination?.name || 'Dest').replace(/[^a-zA-Z0-9]/g, '_')}.gpx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // 2. Generate GeoJSON file
  const handleExportGeoJSON = () => {
    if (!activeRoute) return;

    const geojson = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {
            name: `${origin?.name || 'Origin'} to ${destination?.name || 'Destination'}`,
            distanceKm: activeRoute.distanceMeters / 1000,
            durationMin: Math.round(activeRoute.durationSeconds / 60),
            origin: origin?.name,
            destination: destination?.name,
          },
          geometry: activeRoute.geometry,
        },
      ],
    };

    const blob = new Blob([JSON.stringify(geojson, null, 2)], { type: 'application/geo+json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AetherNav_Route_${Date.now()}.geojson`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // 3. Copy Plain Text Itinerary
  const handleCopyTextItinerary = () => {
    if (!activeRoute) return;

    const lines: string[] = [
      `🚗 AetherNav Route: ${origin?.name || 'Start'} ➔ ${destination?.name || 'Destination'}`,
      `📏 Total Distance: ${formatDistance(activeRoute.distanceMeters, settings.imperialUnits)}`,
      `⏱️ Estimated Duration: ${formatDuration(activeRoute.durationSeconds)}`,
      '',
      '📍 Turn-by-Turn Directions:',
    ];

    activeRoute.steps.forEach((step, idx) => {
      lines.push(`${idx + 1}. ${step.instruction} (${formatDistance(step.distanceMeters, settings.imperialUnits)})`);
    });

    lines.push('', 'Shared via AetherNav Map & Route Platform');

    navigator.clipboard.writeText(lines.join('\n'));
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  // 4. Copy Share Link
  const handleCopyShareLink = () => {
    const params = new URLSearchParams();
    if (origin) {
      params.set('orig', `${origin.coordinates[0]},${origin.coordinates[1]}`);
      params.set('origName', origin.name);
    }
    if (destination) {
      params.set('dest', `${destination.coordinates[0]},${destination.coordinates[1]}`);
      params.set('destName', destination.name);
    }
    const shareUrl = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-3xl glass-panel bg-white/98 text-slate-900 border border-slate-200/90 shadow-2xl p-6 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-600 to-blue-600 text-white flex items-center justify-center shadow-lg shadow-cyan-600/30">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
                Export & Share Route
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Download GPX for GPS devices or share turn-by-turn itinerary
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

        {/* Route Snapshot */}
        {activeRoute ? (
          <div className="my-4 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <div className="flex items-center gap-1.5 truncate max-w-[200px]">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span className="truncate">{origin?.name || 'Starting Point'}</span>
              </div>
              <span className="text-slate-400">➔</span>
              <div className="flex items-center gap-1.5 truncate max-w-[200px]">
                <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                <span className="truncate">{destination?.name || 'Destination'}</span>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs font-semibold text-slate-600 pt-1 border-t border-slate-200/60">
              <span className="font-extrabold text-slate-900">
                {formatDistance(activeRoute.distanceMeters, settings.imperialUnits)}
              </span>
              <span>•</span>
              <span className="text-cyan-700 font-bold">
                {formatDuration(activeRoute.durationSeconds)}
              </span>
              <span>•</span>
              <span className="text-slate-500">{activeRoute.steps.length} maneuvers</span>
            </div>
          </div>
        ) : (
          <div className="my-4 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Please plan a route first to unlock GPX download and turn-by-turn exports.</span>
          </div>
        )}

        {/* Export Options Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          {/* GPX Export Button */}
          <button
            onClick={handleExportGPX}
            disabled={!activeRoute}
            className="p-3.5 rounded-2xl border border-slate-200 hover:border-cyan-500 bg-white hover:bg-cyan-50/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-left flex items-start gap-3 group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-cyan-100 text-cyan-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                <span>GPX File</span>
                <span className="text-[9px] bg-cyan-600 text-white font-extrabold px-1.5 py-0.2 rounded-full">
                  Garmin
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                For GPS handhelds, Garmin, Strava & smartwatches
              </p>
            </div>
          </button>

          {/* GeoJSON Export Button */}
          <button
            onClick={handleExportGeoJSON}
            disabled={!activeRoute}
            className="p-3.5 rounded-2xl border border-slate-200 hover:border-blue-500 bg-white hover:bg-blue-50/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-left flex items-start gap-3 group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <FileCode className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                <span>GeoJSON Data</span>
                <span className="text-[9px] bg-blue-600 text-white font-extrabold px-1.5 py-0.2 rounded-full">
                  GIS
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Standard spatial coordinates for GIS & developers
              </p>
            </div>
          </button>

          {/* Copy Plain Text Itinerary */}
          <button
            onClick={handleCopyTextItinerary}
            disabled={!activeRoute}
            className="p-3.5 rounded-2xl border border-slate-200 hover:border-emerald-500 bg-white hover:bg-emerald-50/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-left flex items-start gap-3 group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              {copiedText ? <Check className="w-4 h-4 text-emerald-600" /> : <FileText className="w-4 h-4" />}
            </div>
            <div>
              <div className="font-bold text-xs text-slate-900">
                {copiedText ? 'Copied Itinerary!' : 'Copy Turn-by-Turn Text'}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Ready to paste into WhatsApp, SMS, or travel notes
              </p>
            </div>
          </button>

          {/* Copy Shareable Web Link */}
          <button
            onClick={handleCopyShareLink}
            className="p-3.5 rounded-2xl border border-slate-200 hover:border-purple-500 bg-white hover:bg-purple-50/50 transition-all text-left flex items-start gap-3 group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              {copiedLink ? <Check className="w-4 h-4 text-purple-600" /> : <Copy className="w-4 h-4" />}
            </div>
            <div>
              <div className="font-bold text-xs text-slate-900">
                {copiedLink ? 'Link Copied!' : 'Copy Shareable Link'}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Direct web link with origin and destination coordinates
              </p>
            </div>
          </button>
        </div>

        {/* Print Option & Close */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <button
            onClick={() => window.print()}
            disabled={!activeRoute}
            className="text-xs font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Itinerary Sheet</span>
          </button>

          <button
            onClick={() => setActiveModal(null)}
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
