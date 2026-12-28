/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { NavigationProvider, useNavigation } from './context/NavigationContext';
import { InteractiveMap } from './components/Map/InteractiveMap';
import { SearchBar } from './components/Navigation/SearchBar';
import { RoutePanel } from './components/Navigation/RoutePanel';
import { RouteCard } from './components/Navigation/RouteCard';
import { LiveNavigationHUD } from './components/Navigation/LiveNavigationHUD';
import { PlaceDiscoveryDrawer } from './components/Places/PlaceDiscoveryDrawer';
import { PlaceDetailsModal } from './components/Places/PlaceDetailsModal';
import { TripPlannerModal } from './components/TripPlanner/TripPlannerModal';
import { SavedPlacesModal } from './components/Saved/SavedPlacesModal';
import { UserProfileModal } from './components/Profile/UserProfileModal';
import { SettingsModal } from './components/Settings/SettingsModal';
import { TravelPlannerPanel } from './components/TripPlanner/TravelPlannerPanel';
import { QuickCityBar } from './components/Navigation/QuickCityBar';
import { BottomActionDock } from './components/Navigation/BottomActionDock';
import { ShareRouteModal } from './components/Navigation/ShareRouteModal';
import { KeyboardShortcutsModal } from './components/Navigation/KeyboardShortcutsModal';
import { WaymarkWorkspace } from './components/Waymark/WaymarkWorkspace';
import { PlannerStudio } from './components/Planner/PlannerStudio';

const DARK_MAP_STYLES = new Set(['navigation-dark', 'starlight', 'satellite']);

function AppContent() {
  const { mapStyle } = useNavigation();
  const [appMode, setAppMode] = useState<'map' | 'waymark' | 'planner'>('map');
  const isDarkMap = DARK_MAP_STYLES.has(mapStyle);

  if (appMode === 'waymark') {
    return <WaymarkWorkspace onExitToLiveMap={() => setAppMode('map')} />;
  }

  if (appMode === 'planner') {
    return <PlannerStudio onExitToLiveMap={() => setAppMode('map')} />;
  }

  return (
    <div
      data-map-theme={isDarkMap ? 'dark' : 'light'}
      className="relative w-screen h-screen overflow-hidden bg-slate-950 font-sans select-none"
    >
      {/* 1. Full-screen Interactive Map */}
      <InteractiveMap />

      {/* 2. Unified Top Command Header & Discovery Pills */}
      <SearchBar
        onOpenWaymark={() => setAppMode('waymark')}
        onOpenPlanner={() => setAppMode('planner')}
      />

      {/* 2b. Quick City & Regional Teleport Command Bar */}
      <QuickCityBar />

      {/* 3. Left-Side Route Planning Panel (content-sized, zero dead height) */}
      <RoutePanel />

      {/* 4. Compact Route Summary & Quick Actions Card */}
      <RouteCard />

      {/* 4b. Intelligent Long-Distance Travel Planner & Multi-Route Itinerary Panel */}
      <TravelPlannerPanel />

      {/* 5. Live Turn-by-Turn Driving HUD & Simulation */}
      <LiveNavigationHUD />

      {/* 6. Places Along Route Discovery Drawer */}
      <PlaceDiscoveryDrawer />

      {/* 7. Place Details Modal (Google Maps Grounded Info) */}
      <PlaceDetailsModal />

      {/* 8. Multi-Stop Trip Planner Modal */}
      <TripPlannerModal />

      {/* 9. Saved Places & Bookmarks Modal */}
      <SavedPlacesModal />

      {/* 10. User Profile & Vehicle Settings Modal */}
      <UserProfileModal />

      {/* 11. Application Settings Modal */}
      <SettingsModal />

      {/* 12. Route Export & Share Modal */}
      <ShareRouteModal />

      {/* 13. Keyboard Shortcuts Cheat Sheet Modal */}
      <KeyboardShortcutsModal />

      {/* 14. Floating Bottom Command Dock */}
      <BottomActionDock />
    </div>
  );
}

export default function App() {
  return (
    <NavigationProvider>
      <AppContent />
    </NavigationProvider>
  );
}
