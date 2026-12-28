import React from 'react';
import { JourneyRequest, RoutePlanOption } from '../../types/planner';
import { formatMoney } from './usePlannerStore';
import {
  AlertTriangle,
  Check,
  Hotel,
  Star,
  Car,
  Shield,
  Calendar,
} from 'lucide-react';

interface Props {
  route: RoutePlanOption;
  currency: JourneyRequest['currency'];
  onSelectHotel: (dayNumber: number, hotelId: string) => void;
  onOpenDayPlanner: () => void;
}

export const PlannerHotelsPage: React.FC<Props> = ({
  route,
  currency,
  onSelectHotel,
  onOpenDayPlanner,
}) => {
  const overnightDays = route.days.filter((d) => d.accommodationOptions.length > 0);

  return (
    <div className="flex-1 overflow-y-auto bg-[#f5f7fa]">
      <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">
              Accommodation Explorer
            </h1>
            <p className="text-xs text-slate-500">
              Budget, moderate, and premium stays positioned near each day’s overnight corridor hub
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenDayPlanner}
            className="h-8 px-3 rounded-lg bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>View Schedule</span>
          </button>
        </div>

        {/* Mandatory Honesty Banner */}
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong className="block">Live hotel availability is not verified.</strong>
            Estimated price tiers and properties are provided for budget and itinerary planning only — always verify availability, parking, and cancellation terms through a booking provider before travel.
          </div>
        </div>

        {overnightDays.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
            This route completes in 1 day without requiring an overnight stay. Increase available travel days on the Home page to plan overnight hubs.
          </div>
        ) : (
          overnightDays.map((day) => (
            <section key={day.dayNumber} className="space-y-3">
              <div className="flex items-center gap-2">
                <Hotel className="w-4 h-4 text-indigo-600" />
                <h2 className="text-sm font-extrabold text-slate-900">
                  Night {day.dayNumber} — {day.overnightHub?.city || day.endLocation} ({day.date})
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {day.accommodationOptions.map((h) => {
                  const isSelected = day.selectedHotelId === h.id;
                  return (
                    <div
                      key={h.id}
                      className={`rounded-2xl bg-white border-2 p-4 flex flex-col justify-between gap-3 transition-all ${
                        isSelected ? 'border-indigo-600 shadow-md' : 'border-slate-200/80'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            h.tier === 'budget'
                              ? 'bg-emerald-50 text-emerald-700'
                              : h.tier === 'moderate'
                              ? 'bg-indigo-50 text-indigo-700'
                              : 'bg-amber-50 text-amber-800'
                          }`}>
                            {h.tier}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 tabular-nums">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            {h.rating}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-sm font-extrabold text-slate-900">{h.name}</h3>
                          <p className="text-[11px] text-slate-500">
                            {h.distanceFromRouteKm} km from route · Check-in {h.checkInTime} / Out {h.checkOutTime}
                          </p>
                        </div>

                        <div className="flex items-center gap-3 text-[11px] text-slate-600 font-semibold">
                          <span className="inline-flex items-center gap-1">
                            <Car className="w-3 h-3 text-slate-400" />
                            {h.parkingAvailable ? 'Parking' : 'Verify parking'}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Shield className="w-3 h-3 text-emerald-600" />
                            Safety {h.safetyScore}/10
                          </span>
                        </div>

                        <div className="text-[10px] text-amber-700 bg-amber-50/60 px-2 py-1 rounded-lg border border-amber-100">
                          Availability unverified · Est. {formatMoney(h.pricePerNight, currency)}/night
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectHotel(day.dayNumber, h.id)}
                        className={`h-9 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                        <span>{isSelected ? 'Selected for Night' : 'Select This Stay'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
};
