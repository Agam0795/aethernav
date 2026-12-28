import React, { useState, useEffect } from 'react';
import { useNavigation } from '../../context/NavigationContext';
import {
  Navigation,
  Plane,
  Ruler,
  Sparkles,
  MapPin,
  Box,
  LocateFixed,
  Share2,
  Keyboard,
  Maximize2,
  Minimize2,
  Calendar,
} from 'lucide-react';

interface DockItem {
  id: string;
  label: string;
  hotkey: string;
  icon: React.ReactNode;
  isActive?: boolean;
  onClick: () => void;
  group: 'nav' | 'map' | 'system';
  accent?: string;
}

export const BottomActionDock: React.FC = () => {
  const {
    isRoutePanelOpen,
    setIsRoutePanelOpen,
    isQuickCityBarOpen,
    setIsQuickCityBarOpen,
    isMeasureToolActive,
    setIsMeasureToolActive,
    isPlacesPanelOpen,
    setIsPlacesPanelOpen,
    isTravelPlannerOpen,
    setIsTravelPlannerOpen,
    isPointerSelectionMode,
    setIsPointerSelectionMode,
    mapPitch,
    setMapPitch,
    resetNorth,
    centerOnUser,
    activeRoute,
    setActiveModal,
    activeModal,
    isNavigating,
    isFollowingUser,
    setIsFollowingUser,
  } = useNavigation();

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target as HTMLElement).isContentEditable
      ) {
        return;
      }

      const key = e.key.toLowerCase();

      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setActiveModal(activeModal === 'shortcuts' ? null : 'shortcuts');
      } else if (key === 'r') {
        e.preventDefault();
        setIsRoutePanelOpen(!isRoutePanelOpen);
      } else if (key === 't') {
        e.preventDefault();
        setIsQuickCityBarOpen(!isQuickCityBarOpen);
      } else if (key === 'm') {
        e.preventDefault();
        setIsMeasureToolActive(!isMeasureToolActive);
      } else if (key === 'd') {
        e.preventDefault();
        setIsPlacesPanelOpen(!isPlacesPanelOpen);
      } else if (key === 'i') {
        e.preventDefault();
        if (activeRoute) {
          setIsTravelPlannerOpen(!isTravelPlannerOpen);
        } else {
          setIsRoutePanelOpen(true);
        }
      } else if (key === 'p') {
        e.preventDefault();
        setIsPointerSelectionMode(!isPointerSelectionMode);
      } else if (key === '3') {
        e.preventDefault();
        setMapPitch(mapPitch > 20 ? 0 : 55);
      } else if (key === 'n') {
        e.preventDefault();
        resetNorth();
      } else if (key === 'c') {
        e.preventDefault();
        centerOnUser();
        setIsFollowingUser(true);
      } else if (key === 'f') {
        e.preventDefault();
        toggleFullscreen();
      } else if (key === 's') {
        e.preventDefault();
        setActiveModal('share-route');
      } else if (e.key === 'Escape') {
        if (activeModal) setActiveModal(null);
        if (isQuickCityBarOpen) setIsQuickCityBarOpen(false);
        if (isMeasureToolActive) setIsMeasureToolActive(false);
        if (isPointerSelectionMode) setIsPointerSelectionMode(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isRoutePanelOpen,
    isQuickCityBarOpen,
    isMeasureToolActive,
    isPlacesPanelOpen,
    isTravelPlannerOpen,
    isPointerSelectionMode,
    mapPitch,
    activeModal,
    activeRoute,
    resetNorth,
    centerOnUser,
    setIsFollowingUser,
    setIsRoutePanelOpen,
    setIsQuickCityBarOpen,
    setIsMeasureToolActive,
    setIsPlacesPanelOpen,
    setIsTravelPlannerOpen,
    setIsPointerSelectionMode,
    setMapPitch,
    setActiveModal,
  ]);

  if (isNavigating) return null;

  const navItems: DockItem[] = [
    {
      id: 'route',
      label: 'Route Planner',
      hotkey: 'R',
      group: 'nav',
      icon: <Navigation className="w-[17px] h-[17px]" />,
      isActive: isRoutePanelOpen,
      onClick: () => setIsRoutePanelOpen(!isRoutePanelOpen),
    },
    {
      id: 'cities',
      label: 'City Teleport',
      hotkey: 'T',
      group: 'nav',
      icon: <Plane className="w-[17px] h-[17px]" />,
      isActive: isQuickCityBarOpen,
      onClick: () => setIsQuickCityBarOpen(!isQuickCityBarOpen),
    },
    {
      id: 'places',
      label: 'Explore POIs',
      hotkey: 'D',
      group: 'nav',
      icon: <Sparkles className="w-[17px] h-[17px]" />,
      isActive: isPlacesPanelOpen,
      onClick: () => setIsPlacesPanelOpen(!isPlacesPanelOpen),
    },
    {
      id: 'itinerary',
      label: 'Trip Itinerary',
      hotkey: 'I',
      group: 'nav',
      icon: <Calendar className="w-[17px] h-[17px]" />,
      isActive: isTravelPlannerOpen,
      onClick: () => {
        if (activeRoute) {
          setIsTravelPlannerOpen(!isTravelPlannerOpen);
        } else {
          setIsRoutePanelOpen(true);
        }
      },
    },
  ];

  const mapItems: DockItem[] = [
    {
      id: 'measure',
      label: 'Measure',
      hotkey: 'M',
      group: 'map',
      icon: <Ruler className="w-[17px] h-[17px]" />,
      isActive: isMeasureToolActive,
      onClick: () => setIsMeasureToolActive(!isMeasureToolActive),
    },
    {
      id: 'pin',
      label: 'Pinpoint',
      hotkey: 'P',
      group: 'map',
      icon: <MapPin className="w-[17px] h-[17px]" />,
      isActive: isPointerSelectionMode,
      onClick: () => setIsPointerSelectionMode(!isPointerSelectionMode),
      accent: 'from-rose-500 to-orange-500 shadow-rose-500/30',
    },
    {
      id: 'tilt',
      label: '3D Tilt',
      hotkey: '3',
      group: 'map',
      icon: <Box className="w-[17px] h-[17px]" />,
      isActive: mapPitch > 20,
      onClick: () => setMapPitch(mapPitch > 20 ? 0 : 55),
    },
    {
      id: 'recenter',
      label: isFollowingUser ? 'Following You' : 'Center on Me',
      hotkey: 'C',
      group: 'map',
      icon: <LocateFixed className="w-[17px] h-[17px]" />,
      isActive: isFollowingUser,
      onClick: () => {
        centerOnUser();
        setIsFollowingUser(true);
      },
    },
  ];

  const systemItems: DockItem[] = [
    {
      id: 'share',
      label: 'Export Route',
      hotkey: 'S',
      group: 'system',
      icon: <Share2 className="w-[17px] h-[17px]" />,
      isActive: activeModal === 'share-route',
      onClick: () => setActiveModal('share-route'),
    },
    {
      id: 'fullscreen',
      label: isFullscreen ? 'Exit Fullscreen' : 'Fullscreen',
      hotkey: 'F',
      group: 'system',
      icon: isFullscreen ? <Minimize2 className="w-[17px] h-[17px]" /> : <Maximize2 className="w-[17px] h-[17px]" />,
      isActive: isFullscreen,
      onClick: toggleFullscreen,
    },
    {
      id: 'shortcuts',
      label: 'Shortcuts',
      hotkey: '?',
      group: 'system',
      icon: <Keyboard className="w-[17px] h-[17px]" />,
      isActive: activeModal === 'shortcuts',
      onClick: () => setActiveModal(activeModal === 'shortcuts' ? null : 'shortcuts'),
    },
  ];

  const renderItem = (item: DockItem) => {
    const isHovered = hoveredId === item.id;
    const activeGrad = item.accent || 'from-cyan-500 to-blue-600 shadow-cyan-500/30';

    return (
      <div
        key={item.id}
        className="relative shrink-0"
        onMouseEnter={() => setHoveredId(item.id)}
        onMouseLeave={() => setHoveredId(null)}
      >
        {isHovered && (
          <div className="hidden sm:block absolute -top-11 left-1/2 -translate-x-1/2 z-50 pointer-events-none whitespace-nowrap animate-in slide-in-from-bottom-2">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/95 text-white border border-white/12 shadow-xl text-[11px] font-semibold">
              <span>{item.label}</span>
              <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-cyan-300 font-mono text-[9px] leading-none">
                {item.hotkey}
              </kbd>
            </div>
          </div>
        )}

        <button
          onClick={item.onClick}
          className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-90 ${
            item.isActive
              ? `bg-gradient-to-tr ${activeGrad} text-white shadow-lg`
              : 'text-slate-300 hover:text-white hover:bg-white/10'
          }`}
          aria-label={item.label}
        >
          {item.icon}
          {item.id === 'share' && activeRoute && !item.isActive && (
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-cyan-400" />
          )}
        </button>
      </div>
    );
  };

  return (
    <nav
      aria-label="Map action dock"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 pointer-events-auto select-none max-w-[calc(100vw-1.5rem)]"
    >
      <div className="flex items-center gap-0.5 sm:gap-1 p-1.5 rounded-2xl an-dock overflow-x-auto sm:overflow-visible no-scrollbar">
        <div className="flex items-center gap-0.5 sm:gap-1">
          {navItems.map(renderItem)}
        </div>
        <span className="w-px h-5 bg-white/12 mx-1 shrink-0" aria-hidden="true" />
        <div className="flex items-center gap-0.5 sm:gap-1">
          {mapItems.map(renderItem)}
        </div>
        <span className="w-px h-5 bg-white/12 mx-1 shrink-0" aria-hidden="true" />
        <div className="flex items-center gap-0.5 sm:gap-1">
          {systemItems.map(renderItem)}
        </div>
      </div>
    </nav>
  );
};
