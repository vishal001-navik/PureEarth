import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Lock,
  Unlock,
  IndianRupee,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  XCircle,
  Download,
  Upload,
  RefreshCw,
  Sliders,
  Users,
  CalendarCheck2,
  Settings,
  Leaf,
  CloudUpload,
  CloudDownload,
  AlertCircle,
} from 'lucide-react';
import type {
  AppSettings,
  Booking,
  Coupon,
  GardenerPartner,
  PureEarthState,
  ServiceCategory,
  ServiceItem,
} from '../types';
import {
  bookingStatusLabel,
  clampPercent,
  computeSplitForAmount,
  formatINR,
  generateOrderId,
} from '../lib/pricing';
import {
  downloadBackupJson,
  pullStateFromServer,
  pushStateToServer,
} from '../lib/storage';
import { ProgressRing } from '../components/ProgressRing';

interface AdminPageProps {
  state: PureEarthState;
  unlocked: boolean;
  onUnlock: () => void;
  onLock: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onSaveService: (service: ServiceItem) => void;
  onDeleteService: (id: string) => void;
  onUpdateBooking: (id: string, patch: Partial<Booking>) => void;
  onUpdateGardener: (id: string, patch: Partial<GardenerPartner>) => void;
  onSaveCoupon: (coupon: Coupon) => void;
  onDeleteCoupon: (id: string) => void;
  onReplaceState: (next: PureEarthState) => void;
  onResetDemo: () => void;
}

type AdminSection = 'overview' | 'pricing' | 'bookings' | 'gardeners' | 'settings';

const IMAGE_PRESETS = [
  { label: 'Balcony Makeover', path: '/images/balcony_makeover.jpg' },
  { label: 'Terrace Garden', path: '/images/terrace_garden.jpg' },
  { label: 'Indoor Styling', path: '/images/indoor_styling.jpg' },
  { label: 'Lawn Care', path: '/images/lawn_maintenance.jpg' },
  { label: 'Vertical Wall', path: '/images/vertical_wall.jpg' },
];

const CATEGORIES: Exclude<ServiceCategory, 'All'>[] = [
  'Balcony',
  'Terrace',
  'Indoor',
  'Lawn',
  'Vertical',
  'Care',
];

export const AdminPage: React.FC<AdminPageProps> = ({
  state,
  unlocked,
  onUnlock,
  onLock,
  onUpdateSettings,
  onSaveService,
  onDeleteService,
  onUpdateBooking,
  onUpdateGardener,
  onSaveCoupon,
  onDeleteCoupon,
  onReplaceState,
  onResetDemo,
}) => {
  const { settings, services, bookings, gardeners, coupons } = state;
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [section, setSection] = useState<AdminSection>('overview');
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [newCity, setNewCity] = useState('');
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponType, setNewCouponType] = useState<'percent' | 'flat'>('percent');
  const [newCouponVal, setNewCouponVal] = useState('10');
  const [newCouponMin, setNewCouponMin] = useState('1000');
  const [syncMsg, setSyncMsg] = useState('');
  const [newAdminPin, setNewAdminPin] = useState('');

  const metrics = useMemo(() => {
    const valid = bookings.filter((b) => b.status !== 'cancelled');
    const gross = valid.reduce((s, b) => s + b.totalPrice, 0);
    const commission = valid.reduce((s, b) => s + b.commissionAmount, 0);
    const gardenerPayouts = valid.reduce((s, b) => s + b.gardenerPayout, 0);
    const unsettled = valid
      .filter((b) => b.status === 'completed' && !b.payoutSettled)
      .reduce((s, b) => s + b.gardenerPayout, 0);
    const pendingGardeners = gardeners.filter((g) => g.approval === 'pending').length;
    const pendingBookings = bookings.filter((b) => b.status === 'pending').length;
    const commissionPct = gross > 0 ? Math.round((commission / gross) * 100) : settings.defaultCommissionPercent;
    return {
      gross,
      commission,
      gardenerPayouts,
      unsettled,
      pendingGardeners,
      pendingBookings,
      commissionPct,
      totalBookings: valid.length,
    };
  }, [bookings, gardeners, settings.defaultCommissionPercent]);

  if (!unlocked) {
    return (
      <div className="animate-pe-in px-4 pb-28 pt-safe">
        <div className="mt-8 pe-card rounded-[28px] p-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#0B3D24] text-[#AED582]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-[22px] font-extrabold text-[#0B3D24]">Admin Command Center</h1>
          <p className="mt-1 text-[12.5px] text-[#526658]">
            Managed by <span className="font-bold text-[#0B3D24]">{settings.managedBy}</span>. Enter PIN to modify pricing, commission, gardeners, and payment settings.
          </p>

          <input
            type="password"
            inputMode="numeric"
            maxLength={8}
            value={pinInput}
            onChange={(e) => {
              setPinInput(e.target.value);
              setPinError('');
            }}
            placeholder="Enter Admin PIN"
            className="tabular mt-5 w-full rounded-[16px] border border-[#DCE3D4] bg-[#F7F6F0] px-4 py-3 text-center text-[18px] font-extrabold tracking-[0.25em] text-[#0B3D24] focus:border-[#2F7D32] focus:outline-none"
          />

          {pinError && (
            <p className="mt-2 text-[12px] font-semibold text-red-700">{pinError}</p>
          )}

          <button
            type="button"
            onClick={() => {
              if (pinInput.trim() === settings.adminPin) {
                setPinInput('');
                setPinError('');
                onUnlock();
              } else {
                setPinError('Incorrect PIN. Change or check your Admin PIN in settings.');
              }
            }}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#0B3D24] py-3.5 text-[14.5px] font-bold text-white shadow-lg active:scale-95"
          >
            <Unlock className="h-4 w-4" />
            <span>Unlock Admin Panel</span>
          </button>

          {!settings.firstRunPinNoticeDismissed && (
            <div className="mt-4 rounded-[16px] bg-[#E7F3DB] p-3 text-[11.5px] text-[#0B3D24]">
              Default initial PIN is <span className="font-extrabold">1234</span>. Change it immediately inside <span className="font-bold">Settings → Admin PIN</span> before sharing the app!
            </div>
          )}
        </div>
      </div>
    );
  }

  const startNewService = () => {
    setEditingService({
      id: generateOrderId('SRV'),
      title: '',
      subtitle: '',
      category: 'Balcony',
      image: IMAGE_PRESETS[0].path,
      price: 1999,
      duration: '2–3 hrs',
      teamSize: '2 Experts',
      warranty: '14-Day Care',
      toolsIncluded: 'All Tools',
      rating: 4.8,
      bookingsCount: 0,
      badge: 'New',
      active: true,
      description: '',
      includes: ['On-site inspection & layout', 'Soil & organic nutrition', 'After-visit care tips'],
    });
  };

  const approvedGardeners = gardeners.filter((g) => g.approval === 'approved');

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as PureEarthState;
        if (!parsed.services || !parsed.settings) throw new Error('Invalid backup');
        onReplaceState(parsed);
        setSyncMsg('Backup imported successfully!');
      } catch {
        setSyncMsg('Invalid backup JSON file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="animate-pe-in px-4 pb-28 pt-safe">
      {/* Header */}
      <div className="flex items-center justify-between pt-1">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#2F7D32]">
            Owner Panel · {settings.managedBy}
          </p>
          <h1 className="text-[22px] font-extrabold text-[#0B3D24]">Admin Controls</h1>
        </div>
        <button
          type="button"
          onClick={onLock}
          className="inline-flex items-center gap-1 rounded-full border border-[#E5E7DC] bg-white px-3 py-1.5 text-[11.5px] font-bold text-[#0B3D24]"
        >
          <Lock className="h-3.5 w-3.5 text-[#2F7D32]" />
          Lock
        </button>
      </div>

      {/* Sub-Nav Grid — all 5 sections visible on 360-400px phones with zero horizontal scroll */}
      <div className="mt-3 grid grid-cols-5 gap-1 rounded-[18px] border border-[#E5E7DC] bg-white p-1">
        {[
          { id: 'overview', label: 'Stats', icon: Sliders, badge: 0 },
          { id: 'pricing', label: 'Pricing', icon: Leaf, badge: 0 },
          { id: 'bookings', label: 'Orders', icon: CalendarCheck2, badge: metrics.pendingBookings },
          { id: 'gardeners', label: 'Mali', icon: Users, badge: metrics.pendingGardeners },
          { id: 'settings', label: 'Settings', icon: Settings, badge: 0 },
        ].map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id as AdminSection)}
              className={`relative flex flex-col items-center justify-center rounded-[13px] px-1 py-2 text-[10px] font-bold transition-colors ${
                active ? 'bg-[#0B3D24] text-white' : 'text-[#435749] hover:bg-[#F7F6F0]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="mt-1 leading-none">{item.label}</span>
              {item.badge > 0 && !active && (
                <span className="absolute right-1 top-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-[#FDE2CF] px-1 text-[8.5px] font-extrabold text-[#8A3D17]">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW */}
      {section === 'overview' && (
        <div className="mt-4 space-y-4">
          <div className="pe-card flex items-center gap-4 rounded-[26px] p-4">
            <ProgressRing
              percent={metrics.commissionPct}
              size={92}
              strokeWidth={10}
              centerTop={`${metrics.commissionPct}%`}
              centerBottom="margin"
            />
            <div className="flex-1">
              <p className="text-[11px] font-bold uppercase text-[#526658]">Total Gross Revenue</p>
              <p className="tabular text-[24px] font-extrabold text-[#0B3D24]">
                {formatINR(metrics.gross)}
              </p>
              <div className="mt-1.5 space-y-0.5 text-[11.5px]">
                <p className="text-[#2F7D32] font-bold">
                  PureEarth Commission: <span className="tabular">{formatINR(metrics.commission)}</span>
                </p>
                <p className="text-[#526658]">
                  Gardener Share: <span className="tabular font-semibold">{formatINR(metrics.gardenerPayouts)}</span>
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {[
              { label: 'Active Services', val: services.filter((s) => s.active).length },
              { label: 'Total Orders', val: metrics.totalBookings },
              { label: 'Approved Gardeners', val: approvedGardeners.length },
              { label: 'Payouts Due', val: formatINR(metrics.unsettled) },
            ].map((k) => (
              <div key={k.label} className="pe-card rounded-[20px] p-3.5">
                <p className="text-[11px] font-semibold text-[#526658]">{k.label}</p>
                <p className="tabular mt-1 text-[20px] font-extrabold text-[#0B3D24]">{k.val}</p>
              </div>
            ))}
          </div>

          {/* Global Default Commission Slider */}
          <div className="pe-card rounded-[24px] p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[14.5px] font-extrabold text-[#0B3D24]">
                  Default Platform Commission
                </h3>
                <p className="text-[11.5px] text-[#526658]">Applies to all new bookings instantly</p>
              </div>
              <span className="tabular rounded-full bg-[#E7F3DB] px-3 py-1 text-[14px] font-extrabold text-[#0B3D24]">
                {settings.defaultCommissionPercent}%
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={60}
              value={settings.defaultCommissionPercent}
              onChange={(e) =>
                onUpdateSettings({ defaultCommissionPercent: clampPercent(Number(e.target.value)) })
              }
              className="mt-3 w-full accent-[#2F7D32]"
            />
            <div className="mt-1 flex justify-between text-[11px] font-semibold text-[#526658]">
              <span>You keep: {settings.defaultCommissionPercent}%</span>
              <span>Gardener gets: {100 - settings.defaultCommissionPercent}%</span>
            </div>
          </div>

          {/* Payment Mode Quick Status */}
          <div className="pe-card rounded-[22px] p-4 text-[12.5px]">
            <h3 className="font-extrabold text-[#0B3D24]">Payment Gateway Status</h3>
            <div className="mt-2 space-y-1.5 text-[#435749]">
              <p>
                Razorpay:{' '}
                <span className="font-bold text-[#2F7D32]">
                  {settings.razorpayKeyId ? `${settings.razorpayMode.toUpperCase()} Key Added` : 'Sandbox Ready (add key in Settings)'}
                </span>
              </p>
              <p>Direct UPI ID: <span className="font-bold text-[#0B3D24]">{settings.upiId}</span></p>
              <p>Pay on Visit (COD): <span className="font-bold">{settings.codEnabled ? 'Enabled' : 'Disabled'}</span></p>
              <p>Server Sync: <span className="font-bold">{settings.backendUrl || 'Local device storage'}</span></p>
            </div>
          </div>
        </div>
      )}

      {/* PRICING & SERVICES */}
      {section === 'pricing' && (
        <div className="mt-4 space-y-3">
          <button
            type="button"
            onClick={startNewService}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#2F7D32] py-3 text-[13.5px] font-bold text-white active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            Add New Service / Package
          </button>

          {services.map((srv) => {
            const effComm =
              srv.gardenerPayoutPercent !== undefined
                ? 100 - srv.gardenerPayoutPercent
                : settings.defaultCommissionPercent;
            const split = computeSplitForAmount(srv.price, effComm);
            return (
              <div key={srv.id} className="pe-card rounded-[22px] p-3.5">
                <div className="flex items-start gap-3">
                  <img
                    src={srv.image}
                    alt={srv.title}
                    className="h-16 w-16 shrink-0 rounded-[14px] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[14px] font-extrabold text-[#0B3D24]">
                        {srv.title}
                      </p>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-bold ${
                          srv.active ? 'bg-[#E7F3DB] text-[#0B3D24]' : 'bg-gray-200 text-gray-600'
                        }`}
                      >
                        {srv.active ? 'LIVE' : 'HIDDEN'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#526658]">
                      {srv.category} · {srv.duration}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[11.5px]">
                      <span className="tabular font-extrabold text-[#0B3D24]">
                        Price: {formatINR(srv.price)}
                      </span>
                      <span className="text-[#2F7D32] font-bold">
                        Fee: {formatINR(split.commissionAmount)}
                      </span>
                      <span className="text-[#526658]">
                        Mali: {formatINR(split.gardenerPayout)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingService({ ...srv })}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[#0B3D24] py-2 text-[12px] font-bold text-white"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit Price & Details
                  </button>
                  <button
                    type="button"
                    onClick={() => onSaveService({ ...srv, active: !srv.active })}
                    className="rounded-full border border-[#DCE3D4] px-3.5 py-2 text-[11.5px] font-bold text-[#0B3D24]"
                  >
                    {srv.active ? 'Hide' : 'Show'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteService(srv.id)}
                    aria-label="Delete service"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-red-200 bg-red-50 text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}

          {/* Coupons Manager */}
          <div className="pe-card rounded-[22px] p-4">
            <h3 className="text-[14px] font-extrabold text-[#0B3D24]">Promo Coupons</h3>
            <div className="mt-2.5 space-y-2">
              {coupons.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-[14px] bg-[#F7F6F0] px-3 py-2 text-[12px]"
                >
                  <div>
                    <span className="font-extrabold text-[#0B3D24]">{c.code}</span>
                    <span className="ml-2 text-[#526658]">
                      {c.type === 'percent' ? `${c.value}%` : formatINR(c.value)} off (min {formatINR(c.minOrder)})
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSaveCoupon({ ...c, active: !c.active })}
                      className="text-[11px] font-bold text-[#2F7D32]"
                    >
                      {c.active ? 'On' : 'Off'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCoupon(c.id)}
                      className="text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <input
                type="text"
                value={newCouponCode}
                onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                placeholder="CODE (e.g. DIWALI20)"
                className="rounded-[12px] border border-[#DCE3D4] bg-white px-3 py-2 text-[12px] font-bold uppercase"
              />
              <select
                value={newCouponType}
                onChange={(e) => setNewCouponType(e.target.value as 'percent' | 'flat')}
                className="rounded-[12px] border border-[#DCE3D4] bg-white px-3 py-2 text-[12px]"
              >
                <option value="percent">% Percent</option>
                <option value="flat">₹ Flat</option>
              </select>
              <input
                type="number"
                value={newCouponVal}
                onChange={(e) => setNewCouponVal(e.target.value)}
                placeholder="Value"
                className="rounded-[12px] border border-[#DCE3D4] bg-white px-3 py-2 text-[12px]"
              />
              <input
                type="number"
                value={newCouponMin}
                onChange={(e) => setNewCouponMin(e.target.value)}
                placeholder="Min order ₹"
                className="rounded-[12px] border border-[#DCE3D4] bg-white px-3 py-2 text-[12px]"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!newCouponCode.trim()) return;
                onSaveCoupon({
                  id: generateOrderId('CPN'),
                  code: newCouponCode.trim().toUpperCase(),
                  type: newCouponType,
                  value: Math.max(1, Number(newCouponVal) || 10),
                  minOrder: Math.max(0, Number(newCouponMin) || 0),
                  active: true,
                  label: `${newCouponType === 'percent' ? `${newCouponVal}%` : `₹${newCouponVal}`} off`,
                });
                setNewCouponCode('');
              }}
              className="mt-2.5 w-full rounded-full bg-[#0B3D24] py-2 text-[12px] font-bold text-white"
            >
              Add Coupon
            </button>
          </div>
        </div>
      )}

      {/* BOOKINGS & DISPATCH */}
      {section === 'bookings' && (
        <div className="mt-4 space-y-3">
          {bookings.map((b) => (
            <div key={b.id} className="pe-card rounded-[22px] p-3.5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold text-[#526658]">
                    {b.id} · {b.scheduledDate} · {b.address.city}
                  </p>
                  <h4 className="text-[14px] font-extrabold text-[#0B3D24]">{b.serviceTitle}</h4>
                  <p className="text-[11.5px] text-[#435749]">
                    {b.address.fullName} ({b.address.phone})
                  </p>
                  <p className="text-[11px] text-[#526658]">
                    {b.address.flatNo}, {b.address.street}, {b.address.pincode}
                  </p>
                </div>
                <span className="rounded-full bg-[#FDE2CF] px-2 py-0.5 text-[10px] font-bold text-[#8A3D17]">
                  {bookingStatusLabel(b.status)}
                </span>
              </div>

              {/* Financial Split */}
              <div className="grid grid-cols-3 gap-1.5 rounded-[14px] bg-[#F7F6F0] p-2 text-center text-[11px]">
                <div>
                  <p className="text-[#526658]">Paid ({b.paymentMethod.toUpperCase()})</p>
                  <p className="tabular font-extrabold text-[#0B3D24]">{formatINR(b.totalPrice)}</p>
                </div>
                <div>
                  <p className="text-[#2F7D32] font-bold">Commission</p>
                  <p className="tabular font-extrabold text-[#2F7D32]">
                    {formatINR(b.commissionAmount)} ({b.commissionPercent}%)
                  </p>
                </div>
                <div>
                  <p className="text-[#526658]">Mali Payout</p>
                  <p className="tabular font-extrabold text-[#0B3D24]">{formatINR(b.gardenerPayout)}</p>
                </div>
              </div>

              {/* Assign Gardener */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10.5px] font-bold text-[#526658]">Assign Gardener</label>
                  <select
                    value={b.assignedGardenerId ?? ''}
                    onChange={(e) => {
                      const g = gardeners.find((item) => item.id === e.target.value);
                      if (!g) {
                        onUpdateBooking(b.id, {
                          assignedGardenerId: undefined,
                          assignedGardenerName: undefined,
                          assignedGardenerPhone: undefined,
                        });
                        return;
                      }
                      const commPct =
                        g.payoutPercentOverride !== undefined
                          ? clampPercent(100 - g.payoutPercentOverride)
                          : b.commissionPercent;
                      const split = computeSplitForAmount(b.totalPrice, commPct);
                      onUpdateBooking(b.id, {
                        assignedGardenerId: g.id,
                        assignedGardenerName: g.name,
                        assignedGardenerPhone: g.phone,
                        commissionPercent: commPct,
                        commissionAmount: split.commissionAmount,
                        gardenerPayout: split.gardenerPayout,
                        status: b.status === 'pending' ? 'assigned' : b.status,
                      });
                    }}
                    className="mt-0.5 w-full rounded-[12px] border border-[#DCE3D4] bg-white px-2.5 py-2 text-[11.5px] font-bold"
                  >
                    <option value="">Unassigned</option>
                    {approvedGardeners.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name} ({g.city})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10.5px] font-bold text-[#526658]">Status</label>
                  <select
                    value={b.status}
                    onChange={(e) =>
                      onUpdateBooking(b.id, { status: e.target.value as Booking['status'] })
                    }
                    className="mt-0.5 w-full rounded-[12px] border border-[#DCE3D4] bg-white px-2.5 py-2 text-[11.5px] font-bold"
                  >
                    <option value="pending">Pending</option>
                    <option value="assigned">Assigned</option>
                    <option value="on_the_way">On the Way</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {b.paymentStatus !== 'paid' && (
                  <button
                    type="button"
                    onClick={() => onUpdateBooking(b.id, { paymentStatus: 'paid' })}
                    className="inline-flex items-center gap-1 rounded-full bg-[#E7F3DB] px-3 py-1.5 text-[11px] font-bold text-[#0B3D24]"
                  >
                    <IndianRupee className="h-3 w-3" /> Mark Payment Received
                  </button>
                )}
                {b.status === 'completed' && !b.payoutSettled && (
                  <button
                    type="button"
                    onClick={() => onUpdateBooking(b.id, { payoutSettled: true })}
                    className="inline-flex items-center gap-1 rounded-full bg-[#0B3D24] px-3 py-1.5 text-[11px] font-bold text-white"
                  >
                    <CheckCircle2 className="h-3 w-3" /> Mark Mali Paid
                  </button>
                )}
                {b.payoutSettled && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E7F3DB] px-3 py-1.5 text-[11px] font-bold text-[#2F7D32]">
                    <CheckCircle2 className="h-3 w-3" /> Payout Settled
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* GARDENERS APPROVAL */}
      {section === 'gardeners' && (
        <div className="mt-4 space-y-3">
          {gardeners.map((g) => (
            <div key={g.id} className="pe-card rounded-[22px] p-3.5">
              <div className="flex items-start gap-3">
                <img
                  src={g.photo}
                  alt={g.name}
                  className="h-12 w-12 shrink-0 rounded-full object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="truncate text-[14px] font-extrabold text-[#0B3D24]">{g.name}</h4>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        g.approval === 'approved'
                          ? 'bg-[#E7F3DB] text-[#0B3D24]'
                          : g.approval === 'suspended'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-[#FDE2CF] text-[#8A3D17]'
                      }`}
                    >
                      {g.approval}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-[#526658]">
                    {g.phone} · {g.city} ({g.areas})
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#435749]">
                    {g.experienceYears} yrs · {g.specialties.join(', ')} · {g.idProofType} ****{g.idLast4}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {g.approval !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => onUpdateGardener(g.id, { approval: 'approved' })}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[#2F7D32] py-2 text-[12px] font-bold text-white"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                  </button>
                )}
                {g.approval !== 'suspended' && (
                  <button
                    type="button"
                    onClick={() => onUpdateGardener(g.id, { approval: 'suspended' })}
                    className="inline-flex items-center justify-center gap-1 rounded-full border border-red-200 bg-red-50 px-3.5 py-2 text-[12px] font-bold text-red-700"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Suspend
                  </button>
                )}
                <div className="flex items-center gap-1.5 rounded-full bg-[#F7F6F0] px-3 py-1.5 text-[11px]">
                  <span className="text-[#526658]">Payout %:</span>
                  <input
                    type="number"
                    min={20}
                    max={95}
                    value={g.payoutPercentOverride ?? 100 - settings.defaultCommissionPercent}
                    onChange={(e) =>
                      onUpdateGardener(g.id, {
                        payoutPercentOverride: Math.max(20, Math.min(95, Number(e.target.value) || 75)),
                      })
                    }
                    className="tabular w-10 bg-transparent text-center font-extrabold text-[#0B3D24] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SETTINGS */}
      {section === 'settings' && (
        <div className="mt-4 space-y-4">
          {/* Brand Info */}
          <div className="pe-card space-y-3 rounded-[24px] p-4">
            <h3 className="text-[14.5px] font-extrabold text-[#0B3D24]">Brand & Contact</h3>
            <div>
              <label className="text-[11.5px] font-bold text-[#526658]">App Name</label>
              <input
                type="text"
                value={settings.appName}
                onChange={(e) => onUpdateSettings({ appName: e.target.value })}
                className="mt-1 w-full rounded-[12px] border border-[#DCE3D4] bg-[#F7F6F0] px-3 py-2 text-[13px] font-semibold"
              />
            </div>
            <div>
              <label className="text-[11.5px] font-bold text-[#526658]">Tagline</label>
              <input
                type="text"
                value={settings.tagline}
                onChange={(e) => onUpdateSettings({ tagline: e.target.value })}
                className="mt-1 w-full rounded-[12px] border border-[#DCE3D4] bg-[#F7F6F0] px-3 py-2 text-[13px]"
              />
            </div>
            <div>
              <label className="text-[11.5px] font-bold text-[#526658]">Managed By</label>
              <input
                type="text"
                value={settings.managedBy}
                onChange={(e) => onUpdateSettings({ managedBy: e.target.value })}
                className="mt-1 w-full rounded-[12px] border border-[#DCE3D4] bg-[#F7F6F0] px-3 py-2 text-[13px]"
              />
            </div>
            <div className="grid grid-cols-1 gap-2.5">
              <div>
                <label className="text-[11.5px] font-bold text-[#526658]">Official Email</label>
                <input
                  type="email"
                  value={settings.supportEmail}
                  onChange={(e) => onUpdateSettings({ supportEmail: e.target.value })}
                  className="mt-1 w-full rounded-[12px] border border-[#DCE3D4] bg-[#F7F6F0] px-3 py-2 text-[13px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11.5px] font-bold text-[#526658]">Support Phone</label>
                  <input
                    type="tel"
                    value={settings.supportPhone}
                    onChange={(e) => onUpdateSettings({ supportPhone: e.target.value })}
                    className="mt-1 w-full rounded-[12px] border border-[#DCE3D4] bg-[#F7F6F0] px-3 py-2 text-[12.5px]"
                  />
                </div>
                <div>
                  <label className="text-[11.5px] font-bold text-[#526658]">Instagram</label>
                  <input
                    type="text"
                    value={settings.instagramHandle}
                    onChange={(e) => onUpdateSettings({ instagramHandle: e.target.value })}
                    className="mt-1 w-full rounded-[12px] border border-[#DCE3D4] bg-[#F7F6F0] px-3 py-2 text-[12.5px]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Payment Gateway Settings */}
          <div className="pe-card space-y-3 rounded-[24px] p-4">
            <h3 className="text-[14.5px] font-extrabold text-[#0B3D24]">Payment Gateway (Razorpay + UPI)</h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateSettings({ razorpayMode: 'test' })}
                className={`rounded-full py-2 text-[12px] font-bold ${
                  settings.razorpayMode === 'test'
                    ? 'bg-[#0B3D24] text-white'
                    : 'border border-[#DCE3D4] bg-[#F7F6F0] text-[#526658]'
                }`}
              >
                Test Mode
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ razorpayMode: 'live' })}
                className={`rounded-full py-2 text-[12px] font-bold ${
                  settings.razorpayMode === 'live'
                    ? 'bg-[#2F7D32] text-white'
                    : 'border border-[#DCE3D4] bg-[#F7F6F0] text-[#526658]'
                }`}
              >
                Live Mode
              </button>
            </div>
            <div>
              <label className="text-[11.5px] font-bold text-[#526658]">Razorpay Key ID (public only)</label>
              <input
                type="text"
                value={settings.razorpayKeyId}
                onChange={(e) => onUpdateSettings({ razorpayKeyId: e.target.value })}
                placeholder="rzp_test_... or rzp_live_..."
                className="mt-1 w-full rounded-[12px] border border-[#DCE3D4] bg-[#F7F6F0] px-3 py-2 text-[12.5px]"
              />
              <p className="mt-1 text-[10px] text-[#526658]">
                Never enter Razorpay Key Secret in the app! Put Key Secret only on your backend server `.env`.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11.5px] font-bold text-[#526658]">Direct UPI ID</label>
                <input
                  type="text"
                  value={settings.upiId}
                  onChange={(e) => onUpdateSettings({ upiId: e.target.value })}
                  placeholder="pureearth@upi"
                  className="mt-1 w-full rounded-[12px] border border-[#DCE3D4] bg-[#F7F6F0] px-3 py-2 text-[12.5px]"
                />
              </div>
              <div>
                <label className="text-[11.5px] font-bold text-[#526658]">Payee Name</label>
                <input
                  type="text"
                  value={settings.upiName}
                  onChange={(e) => onUpdateSettings({ upiName: e.target.value })}
                  className="mt-1 w-full rounded-[12px] border border-[#DCE3D4] bg-[#F7F6F0] px-3 py-2 text-[12.5px]"
                />
              </div>
            </div>
            <label className="flex items-center justify-between rounded-[14px] bg-[#F7F6F0] px-3 py-2.5 text-[12.5px] font-bold text-[#0B3D24]">
              <span>Enable Pay After Visit (COD)</span>
              <input
                type="checkbox"
                checked={settings.codEnabled}
                onChange={(e) => onUpdateSettings({ codEnabled: e.target.checked })}
                className="h-4 w-4 accent-[#2F7D32]"
              />
            </label>
          </div>

          {/* Tier-1 Cities */}
          <div className="pe-card space-y-2.5 rounded-[24px] p-4">
            <h3 className="text-[14.5px] font-extrabold text-[#0B3D24]">Active Cities</h3>
            <div className="flex flex-wrap gap-1.5">
              {settings.cities.map((c) => (
                <span
                  key={c}
                  className="inline-flex items-center gap-1 rounded-full bg-[#E7F3DB] px-3 py-1 text-[11.5px] font-bold text-[#0B3D24]"
                >
                  {c}
                  {settings.cities.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          cities: settings.cities.filter((item) => item !== c),
                        })
                      }
                      className="text-[#526658] hover:text-red-700"
                    >
                      ×
                    </button>
                  )}
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newCity}
                onChange={(e) => setNewCity(e.target.value)}
                placeholder="Add city (e.g. Jaipur)"
                className="flex-1 rounded-[12px] border border-[#DCE3D4] bg-[#F7F6F0] px-3 py-2 text-[12.5px]"
              />
              <button
                type="button"
                onClick={() => {
                  const val = newCity.trim();
                  if (!val || settings.cities.includes(val)) return;
                  onUpdateSettings({ cities: [...settings.cities, val] });
                  setNewCity('');
                }}
                className="rounded-[12px] bg-[#0B3D24] px-4 text-[12px] font-bold text-white"
              >
                Add
              </button>
            </div>
          </div>

          {/* Cloud Server Sync */}
          <div className="pe-card space-y-3 rounded-[24px] p-4">
            <h3 className="text-[14.5px] font-extrabold text-[#0B3D24]">Live Free Server Sync</h3>
            <div>
              <label className="text-[11.5px] font-bold text-[#526658]">
                Backend Server URL (Render / Railway / Local)
              </label>
              <input
                type="url"
                value={settings.backendUrl}
                onChange={(e) => onUpdateSettings({ backendUrl: e.target.value })}
                placeholder="https://pureearth-api.onrender.com"
                className="mt-1 w-full rounded-[12px] border border-[#DCE3D4] bg-[#F7F6F0] px-3 py-2 text-[12.5px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={async () => {
                  setSyncMsg('Pushing...');
                  const res = await pushStateToServer(settings.backendUrl, state);
                  setSyncMsg(res.ok ? 'Synced to server!' : `Push failed: ${res.error}`);
                }}
                className="inline-flex items-center justify-center gap-1 rounded-full bg-[#2F7D32] py-2 text-[12px] font-bold text-white"
              >
                <CloudUpload className="h-3.5 w-3.5" /> Push to Server
              </button>
              <button
                type="button"
                onClick={async () => {
                  setSyncMsg('Pulling...');
                  const res = await pullStateFromServer(settings.backendUrl);
                  if (res.ok && res.state) {
                    onReplaceState(res.state);
                    setSyncMsg('Pulled latest from server!');
                  } else {
                    setSyncMsg(`Pull failed: ${res.error}`);
                  }
                }}
                className="inline-flex items-center justify-center gap-1 rounded-full border border-[#2F7D32] py-2 text-[12px] font-bold text-[#2F7D32]"
              >
                <CloudDownload className="h-3.5 w-3.5" /> Pull from Server
              </button>
            </div>
            {syncMsg && (
              <p className="flex items-center gap-1 text-[11.5px] font-semibold text-[#0B3D24]">
                <AlertCircle className="h-3.5 w-3.5 text-[#2F7D32]" />
                {syncMsg}
              </p>
            )}
          </div>

          {/* Admin PIN & Backups */}
          <div className="pe-card space-y-3 rounded-[24px] p-4">
            <h3 className="text-[14.5px] font-extrabold text-[#0B3D24]">Security & Data Backup</h3>
            <div className="flex gap-2">
              <input
                type="password"
                inputMode="numeric"
                maxLength={8}
                value={newAdminPin}
                onChange={(e) => setNewAdminPin(e.target.value.replace(/\D/g, ''))}
                placeholder="New PIN (4-8 digits)"
                className="tabular flex-1 rounded-[12px] border border-[#DCE3D4] bg-[#F7F6F0] px-3 py-2 text-[12.5px]"
              />
              <button
                type="button"
                onClick={() => {
                  if (newAdminPin.length < 4) return;
                  onUpdateSettings({
                    adminPin: newAdminPin,
                    firstRunPinNoticeDismissed: true,
                  });
                  setNewAdminPin('');
                  setSyncMsg('Admin PIN updated!');
                }}
                className="rounded-[12px] bg-[#0B3D24] px-4 text-[12px] font-bold text-white"
              >
                Update
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => downloadBackupJson(state)}
                className="inline-flex items-center justify-center gap-1 rounded-full border border-[#DCE3D4] bg-white py-2 text-[12px] font-bold text-[#0B3D24]"
              >
                <Download className="h-3.5 w-3.5 text-[#2F7D32]" /> Export JSON
              </button>
              <label className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-full border border-[#DCE3D4] bg-white py-2 text-[12px] font-bold text-[#0B3D24]">
                <Upload className="h-3.5 w-3.5 text-[#2F7D32]" /> Import JSON
                <input type="file" accept="application/json" className="hidden" onChange={handleImportFile} />
              </label>
            </div>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Reset all local data back to default demo values?')) {
                  onResetDemo();
                  setSyncMsg('Demo data restored.');
                }
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-red-200 bg-red-50 py-2 text-[12px] font-bold text-red-700"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Reset Demo Data
            </button>
          </div>
        </div>
      )}

      {/* Service Editor Modal — portaled to body so transform ancestors never trap fixed overlay */}
      {editingService &&
        createPortal(
          <div className="fixed inset-0 z-[80] flex items-end justify-center bg-[#061A10]/65 backdrop-blur-[2px]">
            <div className="animate-pe-sheet flex max-h-[90dvh] w-full max-w-[440px] flex-col overflow-hidden rounded-t-[30px] bg-[#F7F6F0] shadow-2xl">
              <div className="border-b border-[#E5E7DC] px-5 py-3.5">
                <h3 className="text-[18px] font-extrabold text-[#0B3D24]">Edit Service & Pricing</h3>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
                <input
                  type="text"
                  value={editingService.title}
                  onChange={(e) => setEditingService({ ...editingService, title: e.target.value })}
                  placeholder="Service Title *"
                  className="w-full rounded-[14px] border border-[#DCE3D4] bg-white px-3.5 py-2.5 text-[13.5px] font-bold"
                />
                <input
                  type="text"
                  value={editingService.subtitle}
                  onChange={(e) => setEditingService({ ...editingService, subtitle: e.target.value })}
                  placeholder="Short subtitle"
                  className="w-full rounded-[14px] border border-[#DCE3D4] bg-white px-3.5 py-2 text-[12.5px]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-[#526658]">Customer Price (₹)</label>
                    <input
                      type="number"
                      min={99}
                      value={editingService.price}
                      onChange={(e) =>
                        setEditingService({ ...editingService, price: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="tabular mt-1 w-full rounded-[12px] border border-[#DCE3D4] bg-white px-3 py-2 text-[14px] font-extrabold text-[#2F7D32]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-[#526658]">
                      Mali Payout % <span className="font-normal">(blank = default)</span>
                    </label>
                    <input
                      type="number"
                      min={20}
                      max={95}
                      value={editingService.gardenerPayoutPercent ?? ''}
                      placeholder={`${100 - settings.defaultCommissionPercent}`}
                      onChange={(e) =>
                        setEditingService({
                          ...editingService,
                          gardenerPayoutPercent: e.target.value ? Number(e.target.value) : undefined,
                        })
                      }
                      className="tabular mt-1 w-full rounded-[12px] border border-[#DCE3D4] bg-white px-3 py-2 text-[13.5px] font-bold"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={editingService.category}
                    onChange={(e) =>
                      setEditingService({
                        ...editingService,
                        category: e.target.value as Exclude<ServiceCategory, 'All'>,
                      })
                    }
                    className="rounded-[12px] border border-[#DCE3D4] bg-white px-3 py-2 text-[12.5px] font-semibold"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <select
                    value={editingService.image}
                    onChange={(e) => setEditingService({ ...editingService, image: e.target.value })}
                    className="rounded-[12px] border border-[#DCE3D4] bg-white px-3 py-2 text-[12.5px] font-semibold"
                  >
                    {IMAGE_PRESETS.map((p) => (
                      <option key={p.path} value={p.path}>
                        Photo: {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={editingService.duration}
                    onChange={(e) => setEditingService({ ...editingService, duration: e.target.value })}
                    placeholder="Duration (e.g. 2–3 hrs)"
                    className="rounded-[12px] border border-[#DCE3D4] bg-white px-3 py-2 text-[12.5px]"
                  />
                  <input
                    type="text"
                    value={editingService.teamSize}
                    onChange={(e) => setEditingService({ ...editingService, teamSize: e.target.value })}
                    placeholder="Team (e.g. 2 Experts)"
                    className="rounded-[12px] border border-[#DCE3D4] bg-white px-3 py-2 text-[12.5px]"
                  />
                </div>
                <textarea
                  rows={2}
                  value={editingService.description}
                  onChange={(e) => setEditingService({ ...editingService, description: e.target.value })}
                  placeholder="Full service description..."
                  className="w-full rounded-[12px] border border-[#DCE3D4] bg-white px-3 py-2 text-[12.5px]"
                />
                <textarea
                  rows={3}
                  value={editingService.includes.join('\n')}
                  onChange={(e) =>
                    setEditingService({
                      ...editingService,
                      includes: e.target.value.split('\n').filter((line) => line.trim() !== ''),
                    })
                  }
                  placeholder="One included item per line..."
                  className="w-full rounded-[12px] border border-[#DCE3D4] bg-white px-3 py-2 text-[12px]"
                />
              </div>
              <div className="flex gap-2 border-t border-[#E5E7DC] bg-[#F7F6F0] px-5 py-3.5 pb-safe">
                <button
                  type="button"
                  onClick={() => {
                    if (!editingService.title.trim()) return;
                    onSaveService(editingService);
                    setEditingService(null);
                  }}
                  className="flex-1 rounded-full bg-[#0B3D24] py-3 text-[14px] font-bold text-white"
                >
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => setEditingService(null)}
                  className="rounded-full border border-[#DCE3D4] bg-white px-5 py-3 text-[13px] font-bold text-[#526658]"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
