/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { NavigationProvider, useNavigation } from './context/NavigationContext';
import { UnifiedTripProvider, useUnifiedTrip } from './context/UnifiedTripContext';
import { InteractiveMap } from './components/Map/InteractiveMap';
import { LiveNavigationHUD } from './components/Navigation/LiveNavigationHUD';
import { PlaceDiscoveryDrawer } from './components/Places/PlaceDiscoveryDrawer';
import { PlaceDetailsModal } from './components/Places/PlaceDetailsModal';
import { TripPlannerModal } from './components/TripPlanner/TripPlannerModal';
import { SavedPlacesModal } from './components/Saved/SavedPlacesModal';
import { UserProfileModal } from './components/Profile/UserProfileModal';
import { SettingsModal } from './components/Settings/SettingsModal';
import { QuickCityBar } from './components/Navigation/QuickCityBar';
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

function UnifiedAppShell() {
  const { activeTab, isMapExpanded } = useUnifiedTrip();
  const { mapStyle, isNavigating } = useNavigation();
  const isDarkMap = DARK_MAP_STYLES.has(mapStyle);
  const showRoutesRail = activeTab === 'routes' && !isNavigating && !isMapExpanded;

  return (
    <div
      data-map-theme={isDarkMap ? 'dark' : 'light'}
      className="relative w-screen h-screen flex flex-col overflow-hidden bg-[#f5f7fa] font-sans"
    >
      {/* Single Persistent Top Navigation Header */}
      <UnifiedHeader />

      {/* Single Persistent Workspace: Left Route Planner Rail + ONE Unified Live Map */}
      <div className="relative flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {showRoutesRail && <UnifiedRoutesView />}

        <div className="relative flex-1 min-h-0 overflow-hidden">
          {/* ONE Live Interactive MapLibre Map (routes, stops, hotels, GPS, pinpoint, 3D drive sim) */}
          <InteractiveMap />

          {/* Live Map Overlays scoped inside the single map pane */}
          <QuickCityBar />
          <PlaceDiscoveryDrawer />
          <LiveNavigationHUD />
        </div>

        {/* Connected Views rendered above the live map (keeping WebGL map alive underneath) */}
        {!isNavigating && activeTab !== 'routes' && (
          <div className="absolute inset-0 z-30 flex flex-col bg-[#f5f7fa] overflow-hidden">
            {activeTab === 'compare' && <UnifiedCompareView />}
            {activeTab === 'itinerary' && <UnifiedItineraryView />}
            {activeTab === 'explore' && <UnifiedExploreView />}
            {activeTab === 'budget' && <UnifiedBudgetView />}
            {activeTab === 'saved' && <UnifiedSavedView />}
          </div>
        )}
      </div>

      {/* Global Live-Map Modals */}
      <PlaceDetailsModal />
      <TripPlannerModal />
      <SavedPlacesModal />
      <UserProfileModal />
      <SettingsModal />
      <ShareRouteModal />
      <KeyboardShortcutsModal />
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
