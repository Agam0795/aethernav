/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { NavigationProvider, useNavigation } from './context/NavigationContext';
import { UnifiedTripProvider, useUnifiedTrip } from './context/UnifiedTripContext';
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
import { UnifiedHeader } from './components/Unified/UnifiedHeader';
import { UnifiedRoutesView } from './components/Unified/UnifiedRoutesView';
import { UnifiedCompareView } from './components/Unified/UnifiedCompareView';
import { UnifiedItineraryView } from './components/Unified/UnifiedItineraryView';
import { UnifiedExploreView } from './components/Unified/UnifiedExploreView';
import { UnifiedBudgetView } from './components/Unified/UnifiedBudgetView';
import { UnifiedSavedView } from './components/Unified/UnifiedSavedView';

const DARK_MAP_STYLES = new Set(['navigation-dark', 'starlight', 'satellite']);

function LiveMapShell() {
  const { mapStyle } = useNavigation();
  const { setTab } = useUnifiedTrip();
  const isDarkMap = DARK_MAP_STYLES.has(mapStyle);

  return (
    <div
      data-map-theme={isDarkMap ? 'dark' : 'light'}
      className="relative w-screen h-screen overflow-hidden bg-slate-950 font-sans select-none"
    >
      {/* 1. Full-screen Interactive Map */}
      <InteractiveMap />

      {/* 2. Unified Top Command Header & Discovery Pills */}
      <SearchBar onBackToPlanner={() => setTab('routes')} />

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

function UnifiedAppShell() {
  const { activeTab } = useUnifiedTrip();

  if (activeTab === 'live') {
    return <LiveMapShell />;
  }

  return (
    <div className="w-screen h-screen flex flex-col overflow-hidden bg-[#f5f7fa] font-sans">
      <UnifiedHeader />
      {activeTab === 'routes' && <UnifiedRoutesView />}
      {activeTab === 'compare' && <UnifiedCompareView />}
      {activeTab === 'itinerary' && <UnifiedItineraryView />}
      {activeTab === 'explore' && <UnifiedExploreView />}
      {activeTab === 'budget' && <UnifiedBudgetView />}
      {activeTab === 'saved' && <UnifiedSavedView />}
    </div>
  );
}

export default function App() {
  return (
    <NavigationProvider>
      <UnifiedTripProvider>
        <UnifiedAppShell />
      </UnifiedTripProvider>
    </NavigationProvider>
  );
}
