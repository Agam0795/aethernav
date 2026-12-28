import React, { useState, useEffect } from 'react';
import { useNavigation } from '../../context/NavigationContext';
import { MAP_STYLES } from '../../constants/mapStyles';
import {
  PRESET_OFFLINE_REGIONS,
  downloadOfflineRegion,
  deleteDownloadedRegion,
  getOfflineStorageUsage,
  saveDownloadedRegion,
} from '../../services/offlineMapService';
import { OfflineRegion } from '../../types/navigation';
import {
  X,
  Settings,
  Volume2,
  Ruler,
  Box,
  Layers,
  Sparkles,
  Download,
  CheckCircle2,
  Trash2,
  RefreshCw,
  HardDrive,
  MapPin,
  Compass,
  WifiOff,
  ShieldCheck,
  ChevronRight,
  Eye,
  Check,
} from 'lucide-react';

export const SettingsModal: React.FC = () => {
  const {
    activeModal,
    setActiveModal,
    settings,
    updateSetting,
    mapStyle,
    setMapStyle,
    mapCenter,
    mapZoom,
    setMapCenter,
    setMapZoom,
    offlineMode,
    setOfflineMode,
    downloadedRegions,
    refreshDownloadedRegions,
    setRegionBoundsToHighlight,
  } = useNavigation();

  // Active sub-tab inside settings
  const [activeTab, setActiveTab] = useState<'general' | 'offline'>('general');

  // Offline download state
  const [selectedRegionId, setSelectedRegionId] = useState<string>('region-sf-bay');
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadStatusText, setDownloadStatusText] = useState('');
  const [justDownloadedId, setJustDownloadedId] = useState<string | null>(null);

  if (activeModal !== 'settings') return null;

  // Build current map viewport region option dynamically
  const currentViewportRegion = {
    id: 'region-custom-viewport',
    name: 'Current Visible Map Area',
    description: `Area centered around [${mapCenter[1].toFixed(3)}, ${mapCenter[0].toFixed(3)}] at zoom ${Math.round(mapZoom)}`,
    bounds: {
      minLng: +(mapCenter[0] - 0.15).toFixed(4),
      minLat: +(mapCenter[1] - 0.12).toFixed(4),
      maxLng: +(mapCenter[0] + 0.15).toFixed(4),
      maxLat: +(mapCenter[1] + 0.12).toFixed(4),
    },
    center: mapCenter,
    zoom: Math.round(mapZoom),
    sizeMb: 28,
    tileCount: 950,
    poisCount: 380,
  };

  const allAvailableRegions = [currentViewportRegion, ...PRESET_OFFLINE_REGIONS];
  const activeSelectedRegion = allAvailableRegions.find((r) => r.id === selectedRegionId) || currentViewportRegion;

  const storageUsage = getOfflineStorageUsage();

  const handleStartDownload = async () => {
    setIsDownloading(true);
    setDownloadProgress(0);
    setDownloadStatusText('Initializing offline package creation...');

    try {
      const finished = await downloadOfflineRegion(activeSelectedRegion, (pct, text) => {
        setDownloadProgress(pct);
        setDownloadStatusText(text);
      });

      refreshDownloadedRegions();
      setJustDownloadedId(finished.id);
      setTimeout(() => setJustDownloadedId(null), 3000);
    } catch (e) {
      console.error('Download failed:', e);
    } finally {
      setIsDownloading(false);
      setDownloadProgress(0);
    }
  };

  const handleDelete = (id: string) => {
    deleteDownloadedRegion(id);
    refreshDownloadedRegions();
  };

  const handleViewRegionOnMap = (region: OfflineRegion) => {
    setMapCenter(region.center);
    setMapZoom(region.zoom);
    setRegionBoundsToHighlight(region.bounds);
    setActiveModal(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-lg rounded-3xl glass-panel shadow-2xl bg-white overflow-hidden text-slate-800 border border-white/80 animate-in zoom-in-95 duration-200 flex flex-col max-h-[88vh]">
        {/* Modal Header */}
        <div className="p-5 pb-3 border-b border-slate-100 flex items-center justify-between bg-gradient-to-b from-slate-50 to-transparent">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-cyan-600 flex items-center justify-center text-white shadow-md shadow-cyan-600/20">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 tracking-tight">
                Settings & Offline Maps
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Map themes, offline caching, audio, and units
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

        {/* Tab Navigation (General vs Offline Maps) */}
        <div className="px-5 pt-2 flex items-center gap-2 border-b border-slate-100 bg-slate-50/40">
          <button
            onClick={() => setActiveTab('general')}
            className={`pb-2.5 text-xs font-bold transition-all relative ${
              activeTab === 'general'
                ? 'text-cyan-700 font-extrabold border-b-2 border-cyan-600'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Preferences & Themes
          </button>
          <button
            onClick={() => setActiveTab('offline')}
            className={`pb-2.5 text-xs font-bold transition-all relative flex items-center gap-1.5 ${
              activeTab === 'offline'
                ? 'text-cyan-700 font-extrabold border-b-2 border-cyan-600'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Offline Maps</span>
            {downloadedRegions.length > 0 && (
              <span className="w-4 h-4 rounded-full bg-cyan-600 text-white text-[10px] font-black flex items-center justify-center">
                {downloadedRegions.length}
              </span>
            )}
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {activeTab === 'general' ? (
            /* TAB 1: GENERAL PREFERENCES & MAP STYLES */
            <div className="space-y-4">
              {/* Starlight View Announcement Pill */}
              <div className="p-3 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between border border-cyan-500/30 shadow-md">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-cyan-500/20 flex items-center justify-center text-cyan-300">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-black tracking-wide text-cyan-300 flex items-center gap-1">
                      <span>Starlight & Streetlights View</span>
                      <span className="px-1.5 py-0.2 rounded-full bg-cyan-500/20 text-[9px] uppercase font-bold text-cyan-200">
                        New
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-300">
                      Luminescent night highways with glowing city streetlights
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setMapStyle('starlight')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all shadow ${
                    mapStyle === 'starlight'
                      ? 'bg-cyan-500 text-slate-950'
                      : 'bg-white/10 hover:bg-white/20 text-white'
                  }`}
                >
                  {mapStyle === 'starlight' ? 'Active' : 'Apply'}
                </button>
              </div>

              {/* Measurement Units */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center text-slate-700 shadow-sm">
                    <Ruler className="w-4 h-4 text-cyan-600" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      Measurement Units
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {settings.imperialUnits ? 'Miles & Feet (Imperial)' : 'Kilometers & Meters (Metric)'}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => updateSetting('imperialUnits', !settings.imperialUnits)}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 hover:bg-slate-100 transition-colors"
                >
                  {settings.imperialUnits ? 'Miles' : 'Kilometers'}
                </button>
              </div>

              {/* Voice Guidance */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center text-slate-700 shadow-sm">
                    <Volume2 className="w-4 h-4 text-cyan-600" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      Voice Navigation Guidance
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Spoken turn maneuvers and lane cues
                    </div>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.voiceGuidance}
                    onChange={(e) => updateSetting('voiceGuidance', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-600"></div>
                </label>
              </div>

              {/* 3D Buildings & Perspective Tilt */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center text-slate-700 shadow-sm">
                    <Box className="w-4 h-4 text-cyan-600" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      3D Perspective Tilt
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Dynamic 55° pitch tilt during live drive simulation
                    </div>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.show3DBuildings}
                    onChange={(e) => updateSetting('show3DBuildings', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-600"></div>
                </label>
              </div>

              {/* Map Style Grid (Including Starlight View) */}
              <div>
                <label className="text-xs font-bold text-slate-900 uppercase tracking-wider block mb-2">
                  Map Visual Themes
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {MAP_STYLES.map((st) => (
                    <button
                      key={st.id}
                      onClick={() => setMapStyle(st.id)}
                      className={`p-3 rounded-2xl border text-left text-xs transition-all relative ${
                        mapStyle === st.id
                          ? 'bg-cyan-50 border-cyan-500 font-bold text-cyan-900 shadow-sm'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold">{st.name}</span>
                        <span>
                          {st.id === 'streets'
                            ? '☀️'
                            : st.id === 'navigation-dark'
                            ? '🌙'
                            : st.id === 'voyager'
                            ? '🧭'
                            : st.id === 'satellite'
                            ? '🛰️'
                            : st.id === 'terrain'
                            ? '🏔️'
                            : st.id === 'starlight'
                            ? '✨'
                            : '🗺️'}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">
                        {st.description}
                      </div>
                      {mapStyle === st.id && (
                        <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-cyan-600" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* TAB 2: DOWNLOAD OFFLINE MAPS */
            <div className="space-y-4">
              {/* Storage Quota Card */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 font-bold text-slate-800">
                    <HardDrive className="w-4 h-4 text-cyan-600" />
                    <span>Offline Storage Allocation</span>
                  </div>
                  <span className="font-extrabold text-cyan-700">
                    {storageUsage.usedMb} MB / {storageUsage.totalQuotaMb} MB
                  </span>
                </div>
                {/* Visual Storage Meter */}
                <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-500 to-blue-600 rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, (storageUsage.usedMb / storageUsage.totalQuotaMb) * 100)}%`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>{storageUsage.packageCount} offline packages stored locally</span>
                  <span>Persisted in browser LocalStorage</span>
                </div>
              </div>

              {/* Offline Mode Testing Switch */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-cyan-50/60 border border-cyan-200">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center text-cyan-700 shadow-sm">
                    <WifiOff className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      Simulate True Offline Navigation
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Directly routes and searches from offline downloaded memory
                    </div>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={offlineMode}
                    onChange={(e) => setOfflineMode(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-600"></div>
                </label>
              </div>

              {/* Select Region to Download */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-900 uppercase tracking-wider block">
                  Select Region to Download
                </label>
                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {allAvailableRegions.map((reg) => {
                    const isSelected = selectedRegionId === reg.id;
                    const isAlreadyDownloaded = downloadedRegions.some((d) => d.id === reg.id);
                    return (
                      <div
                        key={reg.id}
                        onClick={() => setSelectedRegionId(reg.id)}
                        className={`p-3 rounded-2xl border text-xs cursor-pointer transition-all flex items-start justify-between gap-3 ${
                          isSelected
                            ? 'bg-cyan-50/80 border-cyan-500 shadow-sm'
                            : 'bg-white border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 truncate">
                              {reg.name}
                            </span>
                            {isAlreadyDownloaded && (
                              <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold flex items-center gap-0.5 shrink-0">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                Downloaded
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                            {reg.description}
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="font-extrabold text-cyan-700 block">
                            {reg.sizeMb} MB
                          </span>
                          <span className="text-[10px] text-slate-400">
                            ~{reg.poisCount} POIs
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Download Action & Progress Bar */}
              {isDownloading ? (
                <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-2 animate-in fade-in">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="flex items-center gap-1.5">
                      <RefreshCw className="w-4 h-4 text-cyan-400 animate-spin" />
                      Downloading {activeSelectedRegion.name}
                    </span>
                    <span className="text-cyan-400 font-extrabold">{downloadProgress}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-white/20 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-400 to-blue-500 transition-all duration-200 rounded-full"
                      style={{ width: `${downloadProgress}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-400 italic">
                    {downloadStatusText}
                  </div>
                </div>
              ) : (
                <button
                  onClick={handleStartDownload}
                  className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white font-extrabold text-xs shadow-xl shadow-cyan-600/25 active:scale-98 transition-all flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    Download {activeSelectedRegion.name} ({activeSelectedRegion.sizeMb} MB)
                  </span>
                </button>
              )}

              {/* Downloaded Regions in Local Storage */}
              <div className="pt-2">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Offline Saved Packages ({downloadedRegions.length})
                  </span>
                </div>

                {downloadedRegions.length === 0 ? (
                  <div className="p-6 text-center rounded-2xl bg-slate-50 border border-slate-200 text-slate-400 text-xs">
                    No offline regions stored yet. Select a region above to enable zero-network navigation.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {downloadedRegions.map((r) => (
                      <div
                        key={r.id}
                        className="p-3 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-3 shadow-sm hover:border-cyan-400/50 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-900 truncate">
                              {r.name}
                            </span>
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md">
                              {r.sizeMb} MB
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {r.tileCount} vector tiles • {r.poisCount} offline POIs • Cached {r.downloadedAt}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {/* View on Map */}
                          <button
                            onClick={() => handleViewRegionOnMap(r)}
                            className="p-2 rounded-xl text-cyan-600 hover:bg-cyan-50 transition-colors"
                            title="View Bounds on Map"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Delete from LocalStorage */}
                          <button
                            onClick={() => handleDelete(r.id)}
                            className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 transition-colors"
                            title="Delete Offline Region"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
