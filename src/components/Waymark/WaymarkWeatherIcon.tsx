import React from 'react';
import {
  Sun,
  CloudSun,
  Cloud,
  CloudRain,
  CloudLightning,
  CloudFog,
  Snowflake,
  Wind,
} from 'lucide-react';
import { WeatherIconType } from '../../types/waymark';

interface Props {
  icon?: WeatherIconType;
  className?: string;
}

export const WaymarkWeatherIcon: React.FC<Props> = ({ icon, className = 'w-4 h-4' }) => {
  switch (icon) {
    case 'sun':
      return <Sun className={`${className} text-amber-500`} />;
    case 'partly-cloudy':
      return <CloudSun className={`${className} text-amber-500`} />;
    case 'cloud':
      return <Cloud className={`${className} text-slate-500`} />;
    case 'rain':
      return <CloudRain className={`${className} text-sky-600`} />;
    case 'storm':
      return <CloudLightning className={`${className} text-indigo-600`} />;
    case 'fog':
      return <CloudFog className={`${className} text-slate-400`} />;
    case 'snow':
      return <Snowflake className={`${className} text-cyan-500`} />;
    case 'wind':
      return <Wind className={`${className} text-teal-600`} />;
    default:
      return <CloudSun className={`${className} text-slate-400`} />;
  }
};

