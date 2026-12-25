import React from 'react';
import {
  X,
  Star,
  Clock,
  Users,
  ShieldCheck,
  Wrench,
  CheckCircle2,
  ArrowRight,
  Sprout,
} from 'lucide-react';
import type { AppSettings, ServiceItem } from '../types';
import { formatINR, getEffectiveCommissionPercent } from '../lib/pricing';

interface ServiceDetailSheetProps {
  service: ServiceItem | null;
  settings: AppSettings;
  onClose: () => void;
  onBook: (service: ServiceItem) => void;
}

export const ServiceDetailSheet: React.FC<ServiceDetailSheetProps> = ({
  service,
  settings,
  onClose,
  onBook,
}) => {
  if (!service) return null;

  const commPct = getEffectiveCommissionPercent(service, settings);
  const gardenerShare = Math.round((service.price * (100 - commPct)) / 100);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#061A10]/55 backdrop-blur-[2px]">
      <div className="animate-pe-sheet relative flex max-h-[92dvh] w-full max-w-[440px] flex-col overflow-hidden rounded-t-[32px] bg-[#F7F6F0] shadow-2xl">
        {/* Top Hero Image */}
        <div className="relative h-60 w-full shrink-0 bg-[#E6ECE1]">
          <img
            src={service.image}
            alt={service.title}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B3D24]/70 via-transparent to-[#0B3D24]/25" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close service details"
            className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-[#F7F6F0]/95 text-[#0B3D24] shadow-md active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="absolute right-4 top-4 flex items-center gap-1 rounded-full bg-[#F7F6F0]/95 px-3 py-1.5 text-[12px] font-bold text-[#0B3D24] shadow-md">
            <Star className="h-3.5 w-3.5 fill-[#2F7D32] text-[#2F7D32]" />
            <span>{service.rating.toFixed(1)}</span>
            <span className="text-[#526658] font-medium">({service.bookingsCount})</span>
          </div>
          {service.badge && (
            <span className="absolute bottom-5 left-4 rounded-full bg-[#FDE2CF] px-3 py-1 text-[11.5px] font-bold text-[#8A3D17]">
              {service.badge}
            </span>
          )}
        </div>

        {/* Scrollable Content (curved overlap card inspired by sprout concept) */}
        <div className="-mt-4 flex-1 overflow-y-auto rounded-t-[26px] bg-[#F7F6F0] px-5 pb-28 pt-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#2F7D32]">
                {service.category} Service
              </p>
              <h2 className="mt-0.5 text-[22px] font-extrabold leading-tight text-[#0B3D24]">
                {service.title}
              </h2>
              <p className="mt-1 text-[13.5px] text-[#526658]">{service.subtitle}</p>
            </div>
            <div className="shrink-0 text-right">
              <p className="tabular text-[22px] font-extrabold text-[#0B3D24]">
                {formatINR(service.price)}
              </p>
              <p className="text-[10.5px] font-medium text-[#526658]">Compact base</p>
            </div>
          </div>

          {/* 4 Quick-Action Icon Tiles (sprout style) */}
          <div className="mt-5 grid grid-cols-4 gap-2">
            {[
              { icon: Clock, label: 'Duration', val: service.duration, active: true },
              { icon: Users, label: 'Team', val: service.teamSize, active: false },
              { icon: ShieldCheck, label: 'Support', val: service.warranty, active: false },
              { icon: Wrench, label: 'Kit', val: service.toolsIncluded, active: false },
            ].map((tile) => {
              const Icon = tile.icon;
              return (
                <div
                  key={tile.label}
                  className={`flex flex-col items-center justify-center rounded-[18px] px-1.5 py-3 text-center ${
                    tile.active
                      ? 'bg-[#0B3D24] text-white'
                      : 'border border-[#E5E7DC] bg-white text-[#0B3D24]'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                  <span
                    className={`mt-1.5 text-[10px] font-semibold leading-tight ${
                      tile.active ? 'text-[#AED582]' : 'text-[#526658]'
                    }`}
                  >
                    {tile.label}
                  </span>
                  <span className="mt-0.5 text-[10.5px] font-bold leading-tight">
                    {tile.val}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Description */}
          <div className="mt-5">
            <h3 className="text-[15px] font-bold text-[#0B3D24]">About this visit</h3>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#435749]">
              {service.description}
            </p>
          </div>

          {/* What's Included */}
          <div className="pe-card mt-5 rounded-[22px] p-4">
            <h3 className="text-[14.5px] font-bold text-[#0B3D24]">What is included</h3>
            <ul className="mt-3 space-y-2.5">
              {service.includes.map((inc, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-[13px] text-[#2F4435]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2F7D32]" />
                  <span>{inc}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Fair Gardener Payout Note */}
          <div className="mt-4 flex items-center gap-3 rounded-[20px] bg-[#E7F3DB] px-4 py-3 text-[#0B3D24]">
            <Sprout className="h-5 w-5 shrink-0 text-[#2F7D32]" />
            <p className="text-[12px] leading-snug">
              <span className="font-bold">Fair local craft:</span> Verified gardeners earn{' '}
              <span className="tabular font-bold">{formatINR(gardenerShare)}</span> ({100 - commPct}%)
              directly per compact visit. Zero hidden charges.
            </p>
          </div>
        </div>

        {/* Sticky Book CTA */}
        <div className="absolute inset-x-0 bottom-0 border-t border-[#E5E7DC] bg-[#F7F6F0]/95 px-5 py-3.5 pb-safe backdrop-blur-md">
          <button
            type="button"
            onClick={() => onBook(service)}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#0B3D24] px-6 py-3.5 text-[15px] font-bold text-white shadow-lg transition-transform active:scale-[0.98]"
          >
            <span>Book Doorstep Visit · {formatINR(service.price)}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
