import { MapStyleType } from '../types/navigation';

export interface MapStyleOption {
  id: MapStyleType;
  name: string;
  description: string;
  iconName: string;
  styleUrl: string | object;
}

export const MAP_STYLES: MapStyleOption[] = [
  {
    id: 'streets',
    name: 'OpenStreetMap Standard',
    description: 'Official OpenStreetMap vector & raster cartography with rich road data',
    iconName: 'Map',
    styleUrl: {
      version: 8,
      sources: {
        'osm-standard': {
          type: 'raster',
          tiles: [
            'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          ],
          tileSize: 256,
          attribution: '© OpenStreetMap contributors',
        },
      },
      layers: [
        {
          id: 'osm-standard-layer',
          type: 'raster',
          source: 'osm-standard',
          minzoom: 0,
          maxzoom: 19,
        },
      ],
    },
  },
  {
    id: 'voyager',
    name: 'OpenStreetMap Humanitarian (HOT)',
    description: 'High-contrast open-source map optimized for navigation and landmarks',
    iconName: 'MapPin',
    styleUrl: {
      version: 8,
      sources: {
        'osm-hot': {
          type: 'raster',
          tiles: [
            'https://a.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
            'https://b.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
          ],
          tileSize: 256,
          attribution: '© OpenStreetMap contributors, Humanitarian OpenStreetMap Team',
        },
      },
      layers: [
        {
          id: 'osm-hot-layer',
          type: 'raster',
          source: 'osm-hot',
          minzoom: 0,
          maxzoom: 19,
        },
      ],
    },
  },
  {
    id: 'navigation-dark',
    name: 'OpenStreetMap Night Navigation',
    description: 'High-contrast dark mode on OpenStreetMap data for night driving',
    iconName: 'Moon',
    styleUrl: {
      version: 8,
      sources: {
        'osm-dark': {
          type: 'raster',
          tiles: [
            'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
            'https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
          ],
          tileSize: 256,
          attribution: '© OpenStreetMap contributors, © CARTO',
        },
      },
      layers: [
        {
          id: 'osm-dark-layer',
          type: 'raster',
          source: 'osm-dark',
          minzoom: 0,
          maxzoom: 20,
        },
      ],
    },
  },
  {
    id: 'starlight',
    name: 'OpenStreetMap Starlight View',
    description: 'Luminescent night view with illuminated streetlights & highways',
    iconName: 'Sparkles',
    styleUrl: {
      version: 8,
      sources: {
        'osm-starlight': {
          type: 'raster',
          tiles: [
            'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
            'https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
          ],
          tileSize: 256,
          attribution: '© OpenStreetMap contributors',
        },
      },
      layers: [
        {
          id: 'osm-starlight-layer',
          type: 'raster',
          source: 'osm-starlight',
          minzoom: 0,
          maxzoom: 20,
        },
      ],
    },
  },
  {
    id: 'terrain',
    name: 'OpenStreetMap CyclOSM & Terrain',
    description: 'Open-source cycle tracks, walking trails, and elevation topography',
    iconName: 'Mountain',
    styleUrl: {
      version: 8,
      sources: {
        'osm-cyclosm': {
          type: 'raster',
          tiles: [
            'https://a.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png',
            'https://b.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png',
          ],
          tileSize: 256,
          attribution: '© OpenStreetMap contributors, CyclOSM',
        },
      },
      layers: [
        {
          id: 'osm-cyclosm-layer',
          type: 'raster',
          source: 'osm-cyclosm',
          minzoom: 0,
          maxzoom: 19,
        },
      ],
    },
  },
  {
    id: 'satellite',
    name: 'OpenStreetMap Satellite Hybrid',
    description: 'High-resolution aerial satellite imagery with OpenStreetMap features',
    iconName: 'Globe',
    styleUrl: {
      version: 8,
      sources: {
        'esri-satellite': {
          type: 'raster',
          tiles: [
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          ],
          tileSize: 256,
          attribution: 'Esri, Maxar, Earthstar Geographics, © OpenStreetMap',
        },
      },
      layers: [
        {
          id: 'satellite-layer',
          type: 'raster',
          source: 'esri-satellite',
          minzoom: 0,
          maxzoom: 19,
        },
      ],
    },
  },
];
