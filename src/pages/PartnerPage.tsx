import React, { useMemo, useState } from 'react';
import {
  UserPlus,
  LayoutDashboard,
  MapPin,
  Phone,
  Navigation,
  CheckCircle2,
  Clock,
  ShieldCheck,
  AlertCircle,
  Sprout,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import type {
  AppSettings,
  Booking,
  GardenerPartner,
  ServiceCategory,
} from '../types';
import { bookingStatusLabel, formatINR, generateOrderId } from '../lib/pricing';
import { ProgressRing } from '../components/ProgressRing';

interface PartnerPageProps {
  settings: AppSettings;
  gardeners: GardenerPartner[];
  bookings: Booking[];
  onRegisterGardener: (partner: GardenerPartner) => void;
  onUpdateBookingStatus: (bookingId: string, status: Booking['status']) => void;
  onToggleAvailability: (gardenerId: string) => void;
}

const SPECIALTY_OPTIONS: Exclude<ServiceCategory, 'All'>[] = [
  'Balcony',
  'Terrace',
  'Indoor',
  'Lawn',
  'Vertical',
  'Care',
];

export const PartnerPage: React.FC<PartnerPageProps> = ({
  settings,
  gardeners,
  bookings,
  onRegisterGardener,
  onUpdateBookingStatus,
  onToggleAvailability,
}) => {
  const [mode, setMode] = useState<'register' | 'dashboard'>('register');
  const [activePartnerId, setActivePartnerId] = useState<string>(
    gardeners.find((g) => g.approval === 'approved')?.id ?? gardeners[0]?.id ?? ''
  );

  // Registration Form
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState(settings.cities[0] ?? 'Mumbai');
  const [areas, setAreas] = useState('');
  const [experienceYears, setExperienceYears] = useState('3');
  const [expectedDailyRate, setExpectedDailyRate] = useState('1200');
  const [specialties, setSpecialties] = useState<Exclude<ServiceCategory, 'All'>[]>(['Balcony', 'Care']);
  const [idProofType, setIdProofType] = useState<GardenerPartner['idProofType']>('Aadhaar');
  const [idLast4, setIdLast4] = useState('');
  const [bio, setBio] = useState('');
  const [formError, setFormError] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState('');

  const activePartner = gardeners.find((g) => g.id === activePartnerId) ?? gardeners[0];

  const myJobs = useMemo(
    () =>
      activePartner
        ? bookings.filter((b) => b.assignedGardenerId === activePartner.id)
        : [],
    [activePartner, bookings]
  );

  const stats = useMemo(() => {
    const earned = myJobs
      .filter((b) => b.status === 'completed')
      .reduce((sum, b) => sum + b.gardenerPayout, 0);
    const upcoming = myJobs
      .filter((b) => b.status !== 'completed' && b.status !== 'cancelled')
      .reduce((sum, b) => sum + b.gardenerPayout, 0);
    const completed = myJobs.filter((b) => b.status === 'completed').length;
    const total = myJobs.filter((b) => b.status !== 'cancelled').length;
    const completionPct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { earned, upcoming, completed, total, completionPct };
  }, [myJobs]);

  const toggleSpecialty = (sp: Exclude<ServiceCategory, 'All'>) => {
    setSpecialties((prev) =>
      prev.includes(sp) ? prev.filter((x) => x !== sp) : [...prev, sp]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmittedMsg('');

    if (name.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      setFormError('Please enter a valid 10-digit phone number.');
      return;
    }
    if (!areas.trim()) {
      setFormError('Please mention areas/localities you can visit.');
      return;
    }
    if (specialties.length === 0) {
      setFormError('Select at least one gardening specialty.');
      return;
    }
    if (!/^\d{4}$/.test(idLast4.trim())) {
      setFormError('Enter only the last 4 digits of your ID proof for verification.');
      return;
    }

    const partner: GardenerPartner = {
      id: generateOrderId('GRD'),
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      city,
      areas: areas.trim(),
      experienceYears: Math.max(0, Number(experienceYears) || 0),
      specialties,
      expectedDailyRate: Math.max(300, Number(expectedDailyRate) || 1000),
      bio: bio.trim(),
      idProofType,
      idLast4: idLast4.trim(),
      approval: 'pending',
      available: true,
      rating: 4.8,
      completedJobs: 0,
      photo: '/images/gardener_portrait.jpg',
      createdAt: new Date().toISOString(),
    };

    onRegisterGardener(partner);
    setActivePartnerId(partner.id);
    setSubmittedMsg(
      `Welcome ${partner.name}! Your registration is submitted for review by ${settings.managedBy}. Check Admin > Gardeners to approve.`
    );
    setName('');
    setPhone('');
    setEmail('');
    setAreas('');
    setIdLast4('');
    setBio('');
  };

  return (
    <div className="animate-pe-in px-4 pb-28 pt-safe">
      <div className="pt-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#2F7D32]">
          Gardener Partner
        </p>
        <h1 className="text-[24px] font-extrabold text-[#0B3D24]">Work with PureEarth</h1>
        <p className="mt-0.5 text-[12.5px] text-[#526658]">
          Keep up to <span className="font-bold text-[#0B3D24]">{100 - settings.defaultCommissionPercent}%</span> per doorstep visit. Like Zomato, for expert gardeners.
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-full border border-[#E5E7DC] bg-white p-1">
        <button
          type="button"
          onClick={() => setMode('register')}
          className={`flex items-center justify-center gap-1.5 rounded-full py-2.5 text-[12.5px] font-bold transition-all ${
            mode === 'register' ? 'bg-[#0B3D24] text-white' : 'text-[#435749]'
          }`}
        >
          <UserPlus className="h-4 w-4" />
          <span>Register as Mali</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('dashboard')}
          className={`flex items-center justify-center gap-1.5 rounded-full py-2.5 text-[12.5px] font-bold transition-all ${
            mode === 'dashboard' ? 'bg-[#0B3D24] text-white' : 'text-[#435749]'
          }`}
        >
          <LayoutDashboard className="h-4 w-4" />
          <span>Partner Jobs</span>
        </button>
      </div>

      {mode === 'register' && (
        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div className="flex items-center gap-3 rounded-[22px] bg-[#0B3D24] p-3.5 text-white">
            <img
              src="/images/gardener_portrait.jpg"
              alt="Gardener"
              className="h-14 w-14 rounded-[16px] object-cover border border-[#AED582]/40"
            />
            <div className="text-[12px]">
              <p className="font-extrabold text-[#AED582]">Fast onboarding · Tier-1 cities</p>
              <p className="mt-0.5 text-white/85">
                Once approved by {settings.managedBy}, assigned customer addresses appear in Partner Jobs.
              </p>
            </div>
          </div>

          {submittedMsg && (
            <div className="flex items-start gap-2 rounded-[18px] bg-[#E7F3DB] p-3.5 text-[12.5px] font-semibold text-[#0B3D24]">
              <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#2F7D32]" />
              <span>{submittedMsg}</span>
            </div>
          )}

          <div className="pe-card space-y-3 rounded-[24px] p-4">
            <div>
              <label className="text-[12px] font-bold text-[#0B3D24]">Full Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Mahesh Kumar"
                className="mt-1 w-full rounded-[14px] border border-[#DCE3D4] bg-[#F7F6F0] px-3.5 py-2.5 text-[13.5px] focus:border-[#2F7D32] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[12px] font-bold text-[#0B3D24]">Mobile Number *</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className="mt-1 w-full rounded-[14px] border border-[#DCE3D4] bg-[#F7F6F0] px-3 py-2.5 text-[13px] focus:border-[#2F7D32] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[12px] font-bold text-[#0B3D24]">Email (optional)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@gmail.com"
                  className="mt-1 w-full rounded-[14px] border border-[#DCE3D4] bg-[#F7F6F0] px-3 py-2.5 text-[13px] focus:border-[#2F7D32] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[12px] font-bold text-[#0B3D24]">City *</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1 w-full rounded-[14px] border border-[#DCE3D4] bg-[#F7F6F0] px-3 py-2.5 text-[13px] font-semibold focus:border-[#2F7D32] focus:outline-none"
                >
                  {settings.cities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[12px] font-bold text-[#0B3D24]">Experience (yrs)</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(e.target.value)}
                  className="mt-1 w-full rounded-[14px] border border-[#DCE3D4] bg-[#F7F6F0] px-3 py-2.5 text-[13px] focus:border-[#2F7D32] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[12px] font-bold text-[#0B3D24]">Service Areas / Pincodes *</label>
              <input
                type="text"
                value={areas}
                onChange={(e) => setAreas(e.target.value)}
                placeholder="e.g. Andheri, Bandra, 400050"
                className="mt-1 w-full rounded-[14px] border border-[#DCE3D4] bg-[#F7F6F0] px-3.5 py-2.5 text-[13px] focus:border-[#2F7D32] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[12px] font-bold text-[#0B3D24]">Your Specialties *</label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {SPECIALTY_OPTIONS.map((sp) => {
                  const picked = specialties.includes(sp);
                  return (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => toggleSpecialty(sp)}
                      className={`rounded-full px-3 py-1.5 text-[11.5px] font-bold transition-all ${
                        picked
                          ? 'bg-[#2F7D32] text-white'
                          : 'border border-[#DCE3D4] bg-[#F7F6F0] text-[#435749]'
                      }`}
                    >
                      {sp}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[12px] font-bold text-[#0B3D24]">ID Proof Type</label>
                <select
                  value={idProofType}
                  onChange={(e) =>
                    setIdProofType(e.target.value as GardenerPartner['idProofType'])
                  }
                  className="mt-1 w-full rounded-[14px] border border-[#DCE3D4] bg-[#F7F6F0] px-3 py-2.5 text-[12.5px] font-semibold focus:border-[#2F7D32] focus:outline-none"
                >
                  <option value="Aadhaar">Aadhaar</option>
                  <option value="PAN">PAN</option>
                  <option value="Voter ID">Voter ID</option>
                  <option value="Driving Licence">Driving Licence</option>
                </select>
              </div>
              <div>
                <label className="text-[12px] font-bold text-[#0B3D24]">Last 4 digits only *</label>
                <input
                  type="text"
                  maxLength={4}
                  inputMode="numeric"
                  value={idLast4}
                  onChange={(e) => setIdLast4(e.target.value.replace(/\D/g, ''))}
                  placeholder="4821"
                  className="tabular mt-1 w-full rounded-[14px] border border-[#DCE3D4] bg-[#F7F6F0] px-3 py-2.5 text-[13px] focus:border-[#2F7D32] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[12px] font-bold text-[#0B3D24]">Expected Daily Rate (₹)</label>
              <input
                type="number"
                min={300}
                value={expectedDailyRate}
                onChange={(e) => setExpectedDailyRate(e.target.value)}
                className="tabular mt-1 w-full rounded-[14px] border border-[#DCE3D4] bg-[#F7F6F0] px-3.5 py-2.5 text-[13px] focus:border-[#2F7D32] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[12px] font-bold text-[#0B3D24]">Short Bio (optional)</label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell us about balcony/terrace projects you have completed..."
                className="mt-1 w-full resize-none rounded-[14px] border border-[#DCE3D4] bg-[#F7F6F0] px-3.5 py-2 text-[12.5px] focus:border-[#2F7D32] focus:outline-none"
              />
            </div>

            <p className="flex items-start gap-1.5 text-[10.5px] text-[#526658]">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2F7D32]" />
              <span>For privacy, only the last 4 digits of your ID are stored in the app. Full verification happens during onboarding.</span>
            </p>
          </div>

          {formError && (
            <div className="flex items-center gap-2 rounded-[14px] bg-red-50 px-3.5 py-2.5 text-[12px] font-semibold text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-full bg-[#0B3D24] py-3.5 text-[15px] font-bold text-white shadow-lg active:scale-[0.98]"
          >
            Submit Partner Registration
          </button>
        </form>
      )}

      {mode === 'dashboard' && (
        <div className="mt-4 space-y-4">
          {/* Partner Account Switcher */}
          <div className="pe-card rounded-[20px] p-3.5">
            <label className="text-[11px] font-bold uppercase tracking-wide text-[#526658]">
              Viewing partner profile
            </label>
            <select
              value={activePartner?.id ?? ''}
              onChange={(e) => setActivePartnerId(e.target.value)}
              className="mt-1.5 w-full rounded-[12px] border border-[#DCE3D4] bg-[#F7F6F0] px-3 py-2 text-[13px] font-bold text-[#0B3D24]"
            >
              {gardeners.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} · {g.city} ({g.approval})
                </option>
              ))}
            </select>

            {activePartner && (
              <div className="mt-3 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <img
                    src={activePartner.photo}
                    alt={activePartner.name}
                    className="h-10 w-10 rounded-full object-cover"
                  />
                  <div>
                    <p className="text-[13px] font-extrabold text-[#0B3D24]">
                      {activePartner.name}
                    </p>
                    <p className="text-[11px] font-semibold capitalize text-[#2F7D32]">
                      {activePartner.approval} · {activePartner.experienceYears} yrs exp
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleAvailability(activePartner.id)}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold ${
                    activePartner.available
                      ? 'bg-[#E7F3DB] text-[#0B3D24]'
                      : 'bg-[#F0EFE9] text-[#526658]'
                  }`}
                >
                  {activePartner.available ? (
                    <ToggleRight className="h-4 w-4 text-[#2F7D32]" />
                  ) : (
                    <ToggleLeft className="h-4 w-4" />
                  )}
                  <span>{activePartner.available ? 'Online' : 'Offline'}</span>
                </button>
              </div>
            )}
          </div>

          {activePartner && activePartner.approval === 'pending' && (
            <div className="flex items-start gap-2 rounded-[18px] bg-[#FDE2CF] p-3.5 text-[12px] font-semibold text-[#8A3D17]">
              <Clock className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Your profile is pending admin approval by {settings.managedBy}. New jobs will appear once approved.
              </span>
            </div>
          )}

          {/* Earnings Ring (sprout 75% ring inspiration!) */}
          <div className="pe-card flex items-center gap-4 rounded-[24px] p-4">
            <ProgressRing
              percent={stats.completionPct}
              size={88}
              strokeWidth={9}
              centerTop={`${stats.completionPct}%`}
              centerBottom="done"
            />
            <div className="flex-1">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#526658]">
                Partner Earnings
              </p>
              <p className="tabular mt-0.5 text-[22px] font-extrabold text-[#0B3D24]">
                {formatINR(stats.earned)}
              </p>
              <p className="mt-0.5 text-[11.5px] text-[#526658]">
                Upcoming payout: <span className="tabular font-bold text-[#2F7D32]">{formatINR(stats.upcoming)}</span>
              </p>
              <p className="text-[11px] text-[#526658]">
                {stats.completed} completed of {stats.total} assigned visits
              </p>
            </div>
          </div>

          {/* Assigned Jobs with Full Customer Address */}
          <h3 className="text-[15px] font-extrabold text-[#0B3D24]">Assigned Customer Visits</h3>

          {myJobs.length === 0 ? (
            <div className="pe-card rounded-[22px] p-6 text-center">
              <Sprout className="mx-auto h-7 w-7 text-[#2F7D32]" />
              <p className="mt-2 text-[13.5px] font-bold text-[#0B3D24]">No visits assigned yet</p>
              <p className="mt-1 text-[11.5px] text-[#526658]">
                When Admin assigns a customer booking, the full address and payout appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {myJobs.map((job) => {
                const mapsQuery = encodeURIComponent(
                  `${job.address.flatNo}, ${job.address.street}, ${job.address.landmark}, ${job.address.city} ${job.address.pincode}`
                );
                return (
                  <div key={job.id} className="pe-card rounded-[24px] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#526658]">
                        {job.id} · {job.scheduledDate}
                      </span>
                      <span className="rounded-full bg-[#E7F3DB] px-2.5 py-0.5 text-[10.5px] font-bold text-[#0B3D24]">
                        {bookingStatusLabel(job.status)}
                      </span>
                    </div>
                    <h4 className="mt-1 text-[15px] font-extrabold text-[#0B3D24]">
                      {job.serviceTitle}
                    </h4>
                    <p className="text-[11.5px] font-medium text-[#526658]">
                      Customer: <span className="font-bold text-[#0B3D24]">{job.address.fullName}</span> · {job.timeSlot}
                    </p>

                    {/* Full Address Card */}
                    <div className="mt-3 rounded-[16px] bg-[#F7F6F0] p-3 text-[12px] text-[#2F4435]">
                      <div className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#2F7D32]" />
                        <div>
                          <p className="font-bold">{job.address.flatNo}, {job.address.street}</p>
                          {job.address.landmark && <p>Landmark: {job.address.landmark}</p>}
                          <p className="font-semibold">{job.address.city} – {job.address.pincode}</p>
                        </div>
                      </div>
                      {job.notes && (
                        <p className="mt-2 border-t border-[#DCE3D4] pt-2 text-[11.5px] italic text-[#526658]">
                          Design note: “{job.notes}”
                        </p>
                      )}
                    </div>

                    {/* Transparent Payout Split */}
                    <div className="mt-3 grid grid-cols-3 gap-2 rounded-[16px] bg-[#E7F3DB] p-2.5 text-center text-[11px]">
                      <div>
                        <p className="text-[#526658]">Customer</p>
                        <p className="tabular font-extrabold text-[#0B3D24]">{formatINR(job.totalPrice)}</p>
                      </div>
                      <div>
                        <p className="text-[#526658]">Platform ({job.commissionPercent}%)</p>
                        <p className="tabular font-bold text-[#526658]">{formatINR(job.commissionAmount)}</p>
                      </div>
                      <div>
                        <p className="font-bold text-[#2F7D32]">Your Payout</p>
                        <p className="tabular text-[13px] font-extrabold text-[#0B3D24]">
                          {formatINR(job.gardenerPayout)}
                        </p>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <a
                        href={`tel:${job.address.phone}`}
                        className="inline-flex items-center gap-1 rounded-full border border-[#DCE3D4] bg-white px-3.5 py-2 text-[12px] font-bold text-[#0B3D24]"
                      >
                        <Phone className="h-3.5 w-3.5 text-[#2F7D32]" />
                        Call
                      </a>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-[#DCE3D4] bg-white px-3.5 py-2 text-[12px] font-bold text-[#0B3D24]"
                      >
                        <Navigation className="h-3.5 w-3.5 text-[#2F7D32]" />
                        Maps
                      </a>

                      {job.status === 'assigned' && (
                        <button
                          type="button"
                          onClick={() => onUpdateBookingStatus(job.id, 'on_the_way')}
                          className="flex-1 rounded-full bg-[#2F7D32] px-4 py-2 text-[12px] font-bold text-white"
                        >
                          Start Journey
                        </button>
                      )}
                      {job.status === 'on_the_way' && (
                        <button
                          type="button"
                          onClick={() => onUpdateBookingStatus(job.id, 'in_progress')}
                          className="flex-1 rounded-full bg-[#2F7D32] px-4 py-2 text-[12px] font-bold text-white"
                        >
                          Arrived · Start Work
                        </button>
                      )}
                      {job.status === 'in_progress' && (
                        <button
                          type="button"
                          onClick={() => onUpdateBookingStatus(job.id, 'completed')}
                          className="flex-1 rounded-full bg-[#0B3D24] px-4 py-2 text-[12px] font-bold text-white"
                        >
                          Mark Completed
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
