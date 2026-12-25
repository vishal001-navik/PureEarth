import React, { useMemo, useState } from 'react';
import {
  MapPin,
  ChevronRight,
  Star,
  Sparkles,
  ShieldCheck,
  Sprout,
  Clock,
  Users,
  Mail,
  Instagram,
  Plus,
} from 'lucide-react';
import type { AppSettings, AppTab, ServiceCategory, ServiceItem } from '../types';
import { formatINR } from '../lib/pricing';
import { BrandMark } from '../components/BrandMark';

interface HomePageProps {
  services: ServiceItem[];
  settings: AppSettings;
  selectedCity: string;
  onSelectCity: (city: string) => void;
  onOpenService: (service: ServiceItem) => void;
  onNavigate: (tab: AppTab) => void;
  activeBookingCount: number;
}

const CATEGORIES: ServiceCategory[] = ['All', 'Balcony', 'Terrace', 'Indoor', 'Lawn', 'Vertical', 'Care'];

export const HomePage: React.FC<HomePageProps> = ({
  services,
  settings,
  selectedCity,
  onSelectCity,
  onOpenService,
  onNavigate,
  activeBookingCount,
}) => {
  const [category, setCategory] = useState<ServiceCategory>('All');

  const activeServices = useMemo(() => services.filter((s) => s.active), [services]);

  const filtered = useMemo(() => {
    if (category === 'All') return activeServices;
    return activeServices.filter((s) => s.category === category);
  }, [activeServices, category]);

  const heroService =
    filtered.find((s) => s.featured) ?? filtered[0] ?? activeServices[0];
  const gridServices = filtered.filter((s) => s.id !== heroService?.id).slice(0, 4);

  return (
    <div className="animate-pe-in px-4 pb-28 pt-safe">
      {/* Header (inspired by sprout top bar) */}
      <header className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2.5">
          <BrandMark size={38} />
          <div>
            <p className="text-[16px] font-extrabold leading-none tracking-tight text-[#0B3D24]">
              {settings.appName}
            </p>
            <p className="mt-0.5 text-[10.5px] font-semibold text-[#2F7D32]">
              {settings.tagline}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('partner')}
          title="Register as gardener partner"
          className="flex items-center gap-1 rounded-full bg-[#E7F3DB] px-3 py-1.5 text-[11.5px] font-bold text-[#0B3D24] transition-transform active:scale-95"
        >
          <Plus className="h-3.5 w-3.5 text-[#2F7D32]" />
          <span>Join Mali</span>
        </button>
      </header>

      {/* City Selector & Announcement */}
      <div className="mt-4 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 rounded-full border border-[#E5E7DC] bg-white px-3 py-1.5 shadow-sm">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#2F7D32]" />
          <select
            aria-label="Select city"
            value={selectedCity}
            onChange={(e) => onSelectCity(e.target.value)}
            className="truncate bg-transparent text-[12px] font-bold text-[#0B3D24] focus:outline-none"
          >
            {settings.cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>

        {activeBookingCount > 0 ? (
          <button
            type="button"
            onClick={() => onNavigate('bookings')}
            className="shrink-0 rounded-full bg-[#FDE2CF] px-3 py-1.5 text-[11px] font-bold text-[#8A3D17]"
          >
            {activeBookingCount} active visit{activeBookingCount > 1 ? 's' : ''}
          </button>
        ) : (
          <span className="truncate rounded-full bg-[#E7F3DB] px-3 py-1.5 text-[11px] font-semibold text-[#2F7D32]">
            {settings.heroAnnouncement}
          </span>
        )}
      </div>

      {/* Main Headline */}
      <div className="mt-4">
        <h1 className="text-[28px] font-extrabold leading-[1.12] tracking-tight text-[#0B3D24]">
          Green homes,
          <br />
          styled at your door
        </h1>
      </div>

      {/* Category Filter Pills (sprout horizontal style) */}
      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`shrink-0 rounded-full px-4 py-2 text-[12.5px] font-bold transition-all active:scale-95 ${
                active
                  ? 'bg-[#0B3D24] text-white shadow-sm'
                  : 'border border-[#E5E7DC] bg-white text-[#435749] hover:border-[#2F7D32]/40'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Hero Featured Card (sprout Monstera-inspired card) */}
      {heroService && (
        <button
          type="button"
          onClick={() => onOpenService(heroService)}
          className="pe-hero-shadow group relative mt-4 block w-full overflow-hidden rounded-[28px] text-left transition-transform active:scale-[0.985]"
        >
          <div className="relative h-[238px] w-full bg-[#DCE4D5]">
            <img
              src={heroService.image}
              alt={heroService.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#062616]/90 via-[#062616]/25 to-transparent" />

            <div className="absolute left-4 right-4 top-4 flex items-center justify-between">
              <span className="rounded-full bg-[#F7F6F0]/95 px-3 py-1 text-[11px] font-bold text-[#0B3D24] backdrop-blur-sm">
                {heroService.badge ?? heroService.category}
              </span>
              <span className="flex items-center gap-1 rounded-full bg-[#0B3D24]/80 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                <Star className="h-3 w-3 fill-[#AED582] text-[#AED582]" />
                {heroService.rating.toFixed(1)}
              </span>
            </div>

            <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
              <div>
                <h2 className="text-[22px] font-extrabold leading-tight text-white">
                  {heroService.title}
                </h2>
                <p className="mt-1 line-clamp-1 text-[12.5px] text-white/85">
                  {heroService.subtitle}
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDE2CF] px-3 py-1 text-[12px] font-extrabold text-[#8A3D17]">
                    <Sparkles className="h-3 w-3" />
                    <span className="tabular">From {formatINR(heroService.price)}</span>
                  </span>
                  <span className="rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                    {heroService.duration}
                  </span>
                </div>
              </div>

              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/95 text-[#0B3D24] shadow-md transition-transform group-hover:translate-x-0.5">
                <ChevronRight className="h-5 w-5" />
              </span>
            </div>
          </div>
        </button>
      )}

      {/* 2-Column Service Grid (sprout bottom cards) */}
      <div className="mt-5 flex items-center justify-between">
        <h3 className="text-[16px] font-extrabold text-[#0B3D24]">
          {category === 'All' ? 'Popular Doorstep Services' : `${category} Packages`}
        </h3>
        <button
          type="button"
          onClick={() => onNavigate('services')}
          className="text-[12px] font-bold text-[#2F7D32]"
        >
          View all
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        {gridServices.map((srv) => (
          <button
            key={srv.id}
            type="button"
            onClick={() => onOpenService(srv)}
            className="pe-card group overflow-hidden rounded-[22px] text-left transition-transform active:scale-[0.97]"
          >
            <div className="relative h-28 w-full overflow-hidden bg-[#E7ECE2]">
              <img
                src={srv.image}
                alt={srv.title}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span className="absolute right-2 top-2 flex items-center gap-0.5 rounded-full bg-white/95 px-1.5 py-0.5 text-[10px] font-bold text-[#0B3D24]">
                <Star className="h-2.5 w-2.5 fill-[#2F7D32] text-[#2F7D32]" />
                {srv.rating.toFixed(1)}
              </span>
            </div>
            <div className="p-3">
              <p className="line-clamp-2 text-[13px] font-extrabold leading-snug text-[#0B3D24]">
                {srv.title}
              </p>
              <div className="mt-2 flex items-center justify-between">
                <div>
                  <span className="tabular text-[13.5px] font-extrabold text-[#2F7D32]">
                    {formatINR(srv.price)}
                  </span>
                  <span className="ml-1 text-[10px] text-[#526658]">· {srv.duration}</span>
                </div>
                <ChevronRight className="h-4 w-4 text-[#526658]" />
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Why PureEarth Strip */}
      <div className="pe-card mt-5 rounded-[24px] p-4">
        <h3 className="text-[14.5px] font-extrabold text-[#0B3D24]">How PureEarth works</h3>
        <div className="mt-3 grid grid-cols-3 gap-2.5 text-center">
          {[
            { icon: Sprout, title: 'Pick Design', sub: 'Choose package & slot' },
            { icon: ShieldCheck, title: 'Verified Mali', sub: 'Assigned with address' },
            { icon: Clock, title: 'Pay Safely', sub: 'UPI, Razorpay or COD' },
          ].map((step) => {
            const Icon = step.icon;
            return (
              <div key={step.title} className="rounded-[18px] bg-[#F7F6F0] px-2 py-3">
                <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-full bg-[#E7F3DB] text-[#2F7D32]">
                  <Icon className="h-4 w-4" />
                </div>
                <p className="mt-2 text-[11.5px] font-extrabold text-[#0B3D24]">{step.title}</p>
                <p className="mt-0.5 text-[10px] leading-tight text-[#526658]">{step.sub}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Gardener Partner Banner */}
      <div className="mt-5 overflow-hidden rounded-[24px] bg-[#0B3D24] p-4 text-white">
        <div className="flex items-center justify-between gap-3">
          <div className="flex-1">
            <span className="inline-block rounded-full bg-[#AED582] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-[#0B3D24]">
              Partner Program
            </span>
            <h3 className="mt-2 text-[17px] font-extrabold leading-tight">
              Are you a gardener? Earn daily with PureEarth
            </h3>
            <p className="mt-1 text-[11.5px] text-[#DCE8D8]">
              Keep up to {100 - settings.defaultCommissionPercent}% per job. Flexible Tier-1 home visits.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('partner')}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#F7F6F0] px-4 py-2 text-[12px] font-extrabold text-[#0B3D24] active:scale-95"
            >
              <Users className="h-3.5 w-3.5 text-[#2F7D32]" />
              <span>Register as Gardener</span>
            </button>
          </div>
          <img
            src="/images/gardener_portrait.jpg"
            alt="Gardener partner"
            className="h-24 w-24 shrink-0 rounded-[20px] border-2 border-[#AED582]/40 object-cover"
          />
        </div>
      </div>

      {/* Brand Footer */}
      <footer className="mt-5 rounded-[22px] border border-[#E5E7DC] bg-white px-4 py-3.5 text-center">
        <p className="text-[12px] font-extrabold text-[#0B3D24]">
          {settings.appName} · “{settings.tagline}”
        </p>
        <p className="mt-0.5 text-[11px] font-medium text-[#526658]">
          Managed by <span className="font-bold text-[#0B3D24]">{settings.managedBy}</span>
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-[11px] font-semibold text-[#2F7D32]">
          <a href={`mailto:${settings.supportEmail}`} className="inline-flex items-center gap-1">
            <Mail className="h-3 w-3" />
            <span>{settings.supportEmail}</span>
          </a>
          <span className="inline-flex items-center gap-1 text-[#435749]">
            <Instagram className="h-3 w-3 text-[#2F7D32]" />
            <span>{settings.instagramHandle}</span>
          </span>
        </div>
      </footer>
    </div>
  );
};
