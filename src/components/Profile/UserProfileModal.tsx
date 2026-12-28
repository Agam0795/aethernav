import React from 'react';
import { useNavigation } from '../../context/NavigationContext';
import {
  X,
  User,
  Zap,
  Car,
  Bike,
  Award,
  Clock,
  Compass,
  TrendingUp,
  Leaf,
  Navigation,
} from 'lucide-react';

export const UserProfileModal: React.FC = () => {
  const { activeModal, setActiveModal, settings, updateSetting } = useNavigation();

  if (activeModal !== 'profile') return null;

  const vehicleOptions = [
    { id: 'ev', label: 'Electric Vehicle (EV)', icon: Zap, sub: 'Battery optimization & kWh tracking' },
    { id: 'hybrid', label: 'Hybrid Car', icon: Leaf, sub: 'Balanced petrol & regenerative braking' },
    { id: 'gas', label: 'Gas / Petrol Car', icon: Car, sub: 'Standard internal combustion engine' },
    { id: 'bike', label: 'Bicycle / E-Bike', icon: Bike, sub: 'Cycling paths and zero emission' },
  ] as const;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-md rounded-3xl glass-panel shadow-2xl bg-white overflow-hidden text-slate-800 border border-white/80 animate-in zoom-in-95 duration-200 flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="p-5 pb-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-b from-slate-50 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-600 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-cyan-600/30 text-lg font-black">
              AN
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                Driver Profile & Vehicle
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Pilot Account • Eco Level 4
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
          {/* Driver Stats Grid */}
          <div className="grid grid-cols-3 gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-100 text-center">
            <div>
              <div className="text-[10px] font-bold text-slate-400 uppercase">
                Distance
              </div>
              <div className="text-sm font-black text-cyan-600 mt-0.5">
                1,428 km
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-slate-400 uppercase">
                Drive Time
              </div>
              <div className="text-sm font-black text-slate-900 mt-0.5">
                36.4 hrs
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-slate-400 uppercase">
                CO₂ Saved
              </div>
              <div className="text-sm font-black text-emerald-600 mt-0.5">
                42 kg
              </div>
            </div>
          </div>

          {/* Vehicle Profile Selection */}
          <div>
            <label className="text-xs font-bold text-slate-900 uppercase tracking-wider block mb-2">
              Active Vehicle Type
            </label>
            <div className="space-y-2">
              {vehicleOptions.map((v) => {
                const Icon = v.icon;
                const isSelected = settings.vehicleType === v.id;
                return (
                  <button
                    key={v.id}
                    onClick={() => updateSetting('vehicleType', v.id)}
                    className={`w-full p-3 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                      isSelected
                        ? 'bg-cyan-50/70 border-cyan-500 shadow-sm'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-cyan-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        {v.label}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {v.sub}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recent Trips Log */}
          <div>
            <label className="text-xs font-bold text-slate-900 uppercase tracking-wider block mb-2">
              Recent Navigated Journeys
            </label>
            <div className="space-y-2">
              {[
                { name: 'Embarcadero → Golden Gate Bridge', time: 'Yesterday', dist: '18.4 km', dur: '26 min' },
                { name: 'Mission Bay → Silicon Valley HQ', time: '3 days ago', dist: '54.2 km', dur: '48 min' },
                { name: 'Twin Peaks Overlook → Palace of Fine Arts', time: 'Last week', dist: '11.8 km', dur: '22 min' },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-900">{item.name}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      {item.time} • {item.dist} ({item.dur})
                    </div>
                  </div>
                  <Navigation className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
