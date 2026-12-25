import React, { useMemo, useState } from 'react';
import {
  X,
  ChevronLeft,
  CalendarDays,
  Clock,
  MapPin,
  CreditCard,
  Smartphone,
  Wallet,
  ShieldCheck,
  Tag,
  CheckCircle2,
  ExternalLink,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import type {
  AppSettings,
  Booking,
  Coupon,
  CustomerAddress,
  GardenSize,
  PaymentMethod,
  ServiceItem,
} from '../types';
import {
  SIZE_MULTIPLIERS,
  computePriceBreakdown,
  formatINR,
  generateOrderId,
} from '../lib/pricing';
import { buildUpiDeepLink, startRazorpayCheckout } from '../lib/payments';

interface BookingModalProps {
  service: ServiceItem | null;
  settings: AppSettings;
  coupons: Coupon[];
  selectedCity: string;
  onClose: () => void;
  onConfirm: (booking: Booking) => void;
}

const TIME_SLOTS = [
  '8:00 AM – 10:30 AM',
  '10:00 AM – 1:00 PM',
  '1:30 PM – 4:00 PM',
  '4:00 PM – 6:30 PM',
];

function tomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export const BookingModal: React.FC<BookingModalProps> = ({
  service,
  settings,
  coupons,
  selectedCity,
  onClose,
  onConfirm,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [size, setSize] = useState<GardenSize>('compact');
  const [scheduledDate, setScheduledDate] = useState(tomorrowIso());
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[1]);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState('');
  const [couponError, setCouponError] = useState('');
  const [notes, setNotes] = useState('');

  const [address, setAddress] = useState<CustomerAddress>({
    fullName: '',
    phone: '',
    flatNo: '',
    street: '',
    landmark: '',
    city: settings.cities.includes(selectedCity) ? selectedCity : settings.cities[0] ?? 'Mumbai',
    pincode: '',
  });
  const [addressError, setAddressError] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('razorpay');
  const [upiRef, setUpiRef] = useState('');
  const [orderRef] = useState(() => generateOrderId('PE'));
  const [processing, setProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [showSandboxModal, setShowSandboxModal] = useState(false);

  const breakdown = useMemo(() => {
    if (!service) return null;
    return computePriceBreakdown({
      service,
      size,
      settings,
      coupons,
      couponCode: appliedCouponCode,
    });
  }, [service, size, settings, coupons, appliedCouponCode]);

  if (!service || !breakdown) return null;

  const upiLink = buildUpiDeepLink({
    upiId: settings.upiId || 'pureearth@upi',
    payeeName: settings.upiName || settings.appName,
    amount: breakdown.totalPrice,
    orderId: orderRef,
  });

  const handleApplyCoupon = () => {
    setCouponError('');
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setAppliedCouponCode('');
      return;
    }
    const found = coupons.find((c) => c.active && c.code.toUpperCase() === code);
    if (!found) {
      setCouponError('Invalid or inactive coupon code.');
      return;
    }
    if (breakdown.subtotal < found.minOrder) {
      setCouponError(`Minimum order ${formatINR(found.minOrder)} required for ${found.code}.`);
      return;
    }
    setAppliedCouponCode(found.code);
  };

  const validateAddress = (): boolean => {
    if (address.fullName.trim().length < 2) {
      setAddressError('Please enter your full name.');
      return false;
    }
    const digits = address.phone.replace(/\D/g, '');
    if (digits.length < 10) {
      setAddressError('Please enter a valid 10-digit mobile number.');
      return false;
    }
    if (!address.flatNo.trim() || !address.street.trim()) {
      setAddressError('Please enter flat/house number and street/society.');
      return false;
    }
    if (!/^\d{6}$/.test(address.pincode.trim())) {
      setAddressError('Please enter a valid 6-digit Indian pincode.');
      return false;
    }
    setAddressError('');
    return true;
  };

  const finalizeBooking = (
    payStatus: Booking['paymentStatus'],
    payMode: Booking['paymentMode'],
    payRef?: string
  ) => {
    const now = new Date().toISOString();
    const booking: Booking = {
      id: orderRef,
      serviceId: service.id,
      serviceTitle: service.title,
      serviceImage: service.image,
      serviceCategory: service.category,
      size,
      scheduledDate,
      timeSlot,
      address: {
        ...address,
        fullName: address.fullName.trim(),
        phone: address.phone.trim(),
        flatNo: address.flatNo.trim(),
        street: address.street.trim(),
        landmark: address.landmark.trim(),
        pincode: address.pincode.trim(),
      },
      notes: notes.trim(),
      couponCode: breakdown.appliedCoupon?.code,
      basePrice: breakdown.basePrice,
      sizeAdjustment: breakdown.sizeAdjustment,
      discount: breakdown.discount,
      totalPrice: breakdown.totalPrice,
      commissionPercent: breakdown.commissionPercent,
      commissionAmount: breakdown.commissionAmount,
      gardenerPayout: breakdown.gardenerPayout,
      payoutSettled: false,
      status: 'pending',
      paymentMethod,
      paymentStatus: payStatus,
      paymentMode: payMode,
      paymentRef: payRef,
      createdAt: now,
      updatedAt: now,
    };
    onConfirm(booking);
  };

  const handlePayAndConfirm = async () => {
    setPaymentError('');
    if (paymentMethod === 'cod') {
      finalizeBooking('cod_due', 'cod');
      return;
    }
    if (paymentMethod === 'upi') {
      finalizeBooking(
        upiRef.trim() ? 'paid' : 'pending',
        'upi',
        upiRef.trim() || `UPI-PEND-${orderRef}`
      );
      return;
    }
    setProcessing(true);
    const result = await startRazorpayCheckout({
      settings,
      orderRef,
      amountInr: breakdown.totalPrice,
      serviceTitle: service.title,
      customer: address,
    });
    setProcessing(false);

    if (result.status === 'paid') {
      finalizeBooking('paid', result.mode, result.paymentId);
    } else if (result.status === 'needs_sandbox') {
      setShowSandboxModal(true);
    } else if (result.status === 'failed' || result.status === 'cancelled') {
      setPaymentError(result.message || 'Payment not completed.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#061A10]/60 backdrop-blur-[2px]">
      <div className="animate-pe-sheet relative flex max-h-[94dvh] w-full max-w-[440px] flex-col overflow-hidden rounded-t-[32px] bg-[#F7F6F0] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5E7DC] bg-[#F7F6F0] px-4 py-3.5">
          {step === 1 ? (
            <div className="h-9 w-9" aria-hidden="true" />
          ) : (
            <button
              type="button"
              onClick={() => setStep((s) => (s - 1) as 1 | 2)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#0B3D24] border border-[#E5E7DC] active:scale-95"
              aria-label="Back"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}
          <div className="text-center">
            <h2 className="text-[15px] font-extrabold text-[#0B3D24]">
              {step === 1 ? 'Customize Visit' : step === 2 ? 'Doorstep Address' : 'Payment & Confirm'}
            </h2>
            <p className="text-[11px] font-medium text-[#526658]">Step {step} of 3 · {service.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#526658] border border-[#E5E7DC]"
            aria-label="Close booking"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Step Progress Bar */}
        <div className="grid grid-cols-3 gap-1.5 px-5 pt-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-colors ${
                idx <= step ? 'bg-[#2F7D32]' : 'bg-[#DCE3D4]'
              }`}
            />
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-5 pb-32 pt-4">
          {step === 1 && (
            <div className="space-y-4">
              {/* Size Picker */}
              <div>
                <label className="text-[13px] font-bold text-[#0B3D24]">Space size</label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(Object.keys(SIZE_MULTIPLIERS) as GardenSize[]).map((key) => {
                    const meta = SIZE_MULTIPLIERS[key];
                    const selected = size === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSize(key)}
                        className={`rounded-[18px] border p-2.5 text-left transition-all ${
                          selected
                            ? 'border-[#0B3D24] bg-[#0B3D24] text-white shadow-sm'
                            : 'border-[#E5E7DC] bg-white text-[#0B3D24]'
                        }`}
                      >
                        <p className="text-[12.5px] font-bold">{meta.label}</p>
                        <p
                          className={`mt-0.5 text-[10px] leading-tight ${
                            selected ? 'text-[#AED582]' : 'text-[#526658]'
                          }`}
                        >
                          {meta.desc}
                        </p>
                        <p className="tabular mt-1.5 text-[12px] font-extrabold">
                          {formatINR(service.price * meta.factor)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Date */}
              <div>
                <label className="flex items-center gap-1.5 text-[13px] font-bold text-[#0B3D24]">
                  <CalendarDays className="h-4 w-4 text-[#2F7D32]" />
                  Preferred Date
                </label>
                <input
                  type="date"
                  min={new Date().toISOString().slice(0, 10)}
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="mt-1.5 w-full rounded-[16px] border border-[#DCE3D4] bg-white px-4 py-3 text-[13.5px] font-semibold text-[#0B3D24] focus:border-[#2F7D32] focus:outline-none"
                />
              </div>

              {/* Time Slot */}
              <div>
                <label className="flex items-center gap-1.5 text-[13px] font-bold text-[#0B3D24]">
                  <Clock className="h-4 w-4 text-[#2F7D32]" />
                  Time Slot
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setTimeSlot(slot)}
                      className={`rounded-[14px] border px-3 py-2.5 text-[12px] font-semibold transition-all ${
                        timeSlot === slot
                          ? 'border-[#2F7D32] bg-[#E7F3DB] text-[#0B3D24]'
                          : 'border-[#E5E7DC] bg-white text-[#435749]'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              {/* Design Notes */}
              <div>
                <label className="text-[13px] font-bold text-[#0B3D24]">
                  Design preference / notes <span className="font-normal text-[#526658]">(optional)</span>
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="E.g. low-light plants, terracotta pots, Pinterest link, pet-safe greens..."
                  className="mt-1.5 w-full resize-none rounded-[16px] border border-[#DCE3D4] bg-white px-4 py-2.5 text-[13px] text-[#0B3D24] placeholder:text-[#8B9B8E] focus:border-[#2F7D32] focus:outline-none"
                />
              </div>

              {/* Coupon */}
              <div className="pe-card rounded-[20px] p-3.5">
                <label className="flex items-center gap-1.5 text-[12.5px] font-bold text-[#0B3D24]">
                  <Tag className="h-3.5 w-3.5 text-[#2F7D32]" />
                  Promo Coupon
                </label>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Try PURE15 or GREEN300"
                    className="flex-1 rounded-[12px] border border-[#DCE3D4] bg-[#F7F6F0] px-3 py-2 text-[12.5px] font-bold uppercase text-[#0B3D24] placeholder:font-normal placeholder:normal-case focus:border-[#2F7D32] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="rounded-[12px] bg-[#2F7D32] px-4 py-2 text-[12.5px] font-bold text-white active:scale-95"
                  >
                    Apply
                  </button>
                </div>
                {couponError && <p className="mt-1.5 text-[11.5px] font-medium text-red-700">{couponError}</p>}
                {breakdown.appliedCoupon && (
                  <p className="mt-1.5 flex items-center gap-1 text-[11.5px] font-semibold text-[#2F7D32]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {breakdown.appliedCoupon.code} applied — saved {formatINR(breakdown.discount)}!
                  </p>
                )}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3.5">
              <div className="flex items-center gap-2 rounded-[16px] bg-[#E7F3DB] px-3.5 py-2.5 text-[12px] text-[#0B3D24]">
                <MapPin className="h-4 w-4 shrink-0 text-[#2F7D32]" />
                <span>Your full address is shared only with your assigned verified gardener.</span>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="text-[12px] font-bold text-[#0B3D24]">Full Name *</label>
                  <input
                    type="text"
                    value={address.fullName}
                    onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                    placeholder="e.g. Rahul Verma"
                    className="mt-1 w-full rounded-[14px] border border-[#DCE3D4] bg-white px-3.5 py-2.5 text-[13.5px] focus:border-[#2F7D32] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[12px] font-bold text-[#0B3D24]">Mobile Number *</label>
                  <input
                    type="tel"
                    inputMode="tel"
                    value={address.phone}
                    onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                    placeholder="+91 98XXXXXXXX"
                    className="mt-1 w-full rounded-[14px] border border-[#DCE3D4] bg-white px-3.5 py-2.5 text-[13.5px] focus:border-[#2F7D32] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[12px] font-bold text-[#0B3D24]">Flat / House / Tower *</label>
                  <input
                    type="text"
                    value={address.flatNo}
                    onChange={(e) => setAddress({ ...address, flatNo: e.target.value })}
                    placeholder="e.g. B-402, Green Heights"
                    className="mt-1 w-full rounded-[14px] border border-[#DCE3D4] bg-white px-3.5 py-2.5 text-[13.5px] focus:border-[#2F7D32] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[12px] font-bold text-[#0B3D24]">Street / Society / Area *</label>
                  <input
                    type="text"
                    value={address.street}
                    onChange={(e) => setAddress({ ...address, street: e.target.value })}
                    placeholder="e.g. 12th Main Road, Indiranagar"
                    className="mt-1 w-full rounded-[14px] border border-[#DCE3D4] bg-white px-3.5 py-2.5 text-[13.5px] focus:border-[#2F7D32] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[12px] font-bold text-[#0B3D24]">Landmark</label>
                  <input
                    type="text"
                    value={address.landmark}
                    onChange={(e) => setAddress({ ...address, landmark: e.target.value })}
                    placeholder="Near metro / park / school"
                    className="mt-1 w-full rounded-[14px] border border-[#DCE3D4] bg-white px-3.5 py-2.5 text-[13.5px] focus:border-[#2F7D32] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[12px] font-bold text-[#0B3D24]">City *</label>
                    <select
                      value={address.city}
                      onChange={(e) => setAddress({ ...address, city: e.target.value })}
                      className="mt-1 w-full rounded-[14px] border border-[#DCE3D4] bg-white px-3 py-2.5 text-[13px] font-semibold focus:border-[#2F7D32] focus:outline-none"
                    >
                      {settings.cities.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[12px] font-bold text-[#0B3D24]">Pincode *</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={address.pincode}
                      onChange={(e) =>
                        setAddress({ ...address, pincode: e.target.value.replace(/\D/g, '') })
                      }
                      placeholder="560038"
                      className="tabular mt-1 w-full rounded-[14px] border border-[#DCE3D4] bg-white px-3.5 py-2.5 text-[13.5px] focus:border-[#2F7D32] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {addressError && (
                <div className="flex items-center gap-2 rounded-[14px] bg-red-50 px-3.5 py-2.5 text-[12px] font-semibold text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{addressError}</span>
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              {/* Order Summary */}
              <div className="pe-card rounded-[22px] p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[14px] font-extrabold text-[#0B3D24]">Bill Summary</h3>
                  <span className="rounded-full bg-[#E7F3DB] px-2.5 py-0.5 text-[10.5px] font-bold text-[#0B3D24]">
                    {orderRef}
                  </span>
                </div>
                <div className="mt-3 space-y-1.5 text-[13px]">
                  <div className="flex justify-between text-[#435749]">
                    <span>{service.title} (Compact)</span>
                    <span className="tabular font-semibold">{formatINR(breakdown.basePrice)}</span>
                  </div>
                  {breakdown.sizeAdjustment > 0 && (
                    <div className="flex justify-between text-[#435749]">
                      <span>Size upgrade ({SIZE_MULTIPLIERS[size].label})</span>
                      <span className="tabular font-semibold">+{formatINR(breakdown.sizeAdjustment)}</span>
                    </div>
                  )}
                  {breakdown.discount > 0 && (
                    <div className="flex justify-between text-[#2F7D32]">
                      <span>Coupon ({breakdown.appliedCoupon?.code})</span>
                      <span className="tabular font-bold">-{formatINR(breakdown.discount)}</span>
                    </div>
                  )}
                  <div className="mt-2 flex justify-between border-t border-dashed border-[#D5DCCB] pt-2.5 text-[16px] font-extrabold text-[#0B3D24]">
                    <span>Total Payable</span>
                    <span className="tabular">{formatINR(breakdown.totalPrice)}</span>
                  </div>
                </div>
              </div>

              {/* Payment Options */}
              <div>
                <h3 className="text-[13.5px] font-bold text-[#0B3D24]">Choose Payment Method</h3>
                <div className="mt-2 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('razorpay')}
                    className={`flex w-full items-start gap-3 rounded-[20px] border p-3.5 text-left transition-all ${
                      paymentMethod === 'razorpay'
                        ? 'border-[#0B3D24] bg-[#E7F3DB]/70'
                        : 'border-[#E5E7DC] bg-white'
                    }`}
                  >
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[#0B3D24] text-white">
                      <CreditCard className="h-4.5 w-4.5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13.5px] font-bold text-[#0B3D24]">
                          Razorpay Online
                        </span>
                        <span className="rounded-full bg-[#FDE2CF] px-2 py-0.5 text-[9.5px] font-bold uppercase text-[#8A3D17]">
                          {settings.razorpayKeyId ? settings.razorpayMode : 'Sandbox Ready'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11.5px] text-[#526658]">
                        UPI, Debit/Credit Cards, NetBanking & Wallets.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('upi')}
                    className={`flex w-full items-start gap-3 rounded-[20px] border p-3.5 text-left transition-all ${
                      paymentMethod === 'upi'
                        ? 'border-[#0B3D24] bg-[#E7F3DB]/70'
                        : 'border-[#E5E7DC] bg-white'
                    }`}
                  >
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[#2F7D32] text-white">
                      <Smartphone className="h-4.5 w-4.5" />
                    </div>
                    <div className="flex-1">
                      <span className="text-[13.5px] font-bold text-[#0B3D24]">
                        Direct UPI (GPay / PhonePe / Paytm)
                      </span>
                      <p className="mt-0.5 text-[11.5px] text-[#526658]">
                        Pay directly to <span className="font-semibold">{settings.upiId}</span>
                      </p>
                    </div>
                  </button>

                  {settings.codEnabled && (
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('cod')}
                      className={`flex w-full items-start gap-3 rounded-[20px] border p-3.5 text-left transition-all ${
                        paymentMethod === 'cod'
                          ? 'border-[#0B3D24] bg-[#E7F3DB]/70'
                          : 'border-[#E5E7DC] bg-white'
                      }`}
                    >
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[#AED582] text-[#0B3D24]">
                        <Wallet className="h-4.5 w-4.5" />
                      </div>
                      <div className="flex-1">
                        <span className="text-[13.5px] font-bold text-[#0B3D24]">
                          Pay After Visit (Cash / UPI)
                        </span>
                        <p className="mt-0.5 text-[11.5px] text-[#526658]">
                          Pay once the gardener completes the setup.
                        </p>
                      </div>
                    </button>
                  )}
                </div>
              </div>

              {paymentMethod === 'upi' && (
                <div className="pe-card rounded-[20px] p-4 space-y-2.5">
                  <a
                    href={upiLink}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#2F7D32] px-4 py-2.5 text-[13px] font-bold text-white"
                  >
                    <span>Open UPI App · {formatINR(breakdown.totalPrice)}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <input
                    type="text"
                    value={upiRef}
                    onChange={(e) => setUpiRef(e.target.value)}
                    placeholder="Enter UTR / Transaction ID (optional now)"
                    className="w-full rounded-[12px] border border-[#DCE3D4] bg-[#F7F6F0] px-3 py-2 text-[12.5px] focus:border-[#2F7D32] focus:outline-none"
                  />
                  <p className="text-[10.5px] text-[#526658]">
                    You can also confirm now and verify the UTR with Admin after paying.
                  </p>
                </div>
              )}

              {paymentError && (
                <div className="flex items-center gap-2 rounded-[14px] bg-red-50 px-3.5 py-2.5 text-[12px] font-semibold text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{paymentError}</span>
                </div>
              )}

              <div className="flex items-center gap-2 text-[11px] text-[#526658]">
                <ShieldCheck className="h-4 w-4 text-[#2F7D32] shrink-0" />
                <span>
                  Managed by {settings.managedBy} · Support: {settings.supportEmail}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Sticky Button */}
        <div className="absolute inset-x-0 bottom-0 border-t border-[#E5E7DC] bg-[#F7F6F0]/95 px-5 py-3.5 pb-safe backdrop-blur-md">
          {step < 3 ? (
            <button
              type="button"
              onClick={() => {
                if (step === 2 && !validateAddress()) return;
                setStep((s) => (s + 1) as 2 | 3);
              }}
              className="flex w-full items-center justify-between rounded-full bg-[#0B3D24] px-6 py-3.5 text-[14.5px] font-bold text-white shadow-lg active:scale-[0.98]"
            >
              <span>{step === 1 ? 'Continue to Address' : 'Continue to Payment'}</span>
              <span className="tabular text-[#AED582]">{formatINR(breakdown.totalPrice)}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={processing}
              onClick={handlePayAndConfirm}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#0B3D24] px-6 py-3.5 text-[15px] font-bold text-white shadow-lg active:scale-[0.98] disabled:opacity-60"
            >
              {processing && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {paymentMethod === 'cod'
                  ? `Confirm Booking · ${formatINR(breakdown.totalPrice)}`
                  : paymentMethod === 'upi'
                    ? `Confirm UPI Booking · ${formatINR(breakdown.totalPrice)}`
                    : `Pay ${formatINR(breakdown.totalPrice)} via Razorpay`}
              </span>
            </button>
          )}
        </div>

        {/* Transparent Sandbox Modal when Razorpay Keys Aren't Configured Yet */}
        {showSandboxModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#061A10]/70 p-4">
            <div className="w-full max-w-[360px] rounded-[28px] bg-white p-5 shadow-2xl">
              <span className="inline-block rounded-full bg-[#FDE2CF] px-3 py-1 text-[10.5px] font-bold text-[#8A3D17]">
                DEMO / TEST MODE (NO REAL CHARGE)
              </span>
              <h3 className="mt-3 text-[18px] font-extrabold text-[#0B3D24]">
                Razorpay Sandbox Checkout
              </h3>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#526658]">
                Live Razorpay keys are not added yet (Admin → Settings → Razorpay Key ID). Simulate a
                test payment below to verify the full booking flow.
              </p>
              <div className="mt-4 rounded-[18px] bg-[#F7F6F0] p-3 text-[12.5px]">
                <div className="flex justify-between">
                  <span className="text-[#526658]">Merchant</span>
                  <span className="font-bold text-[#0B3D24]">{settings.appName}</span>
                </div>
                <div className="mt-1 flex justify-between">
                  <span className="text-[#526658]">Order Ref</span>
                  <span className="font-bold text-[#0B3D24]">{orderRef}</span>
                </div>
                <div className="mt-1 flex justify-between">
                  <span className="text-[#526658]">Test Amount</span>
                  <span className="tabular font-extrabold text-[#2F7D32]">
                    {formatINR(breakdown.totalPrice)}
                  </span>
                </div>
              </div>
              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowSandboxModal(false);
                    finalizeBooking('paid', 'test', `pay_test_${orderRef}`);
                  }}
                  className="w-full rounded-full bg-[#2F7D32] py-3 text-[14px] font-bold text-white active:scale-95"
                >
                  Simulate Test Payment Success
                </button>
                <button
                  type="button"
                  onClick={() => setShowSandboxModal(false)}
                  className="w-full rounded-full border border-[#DCE3D4] py-2.5 text-[13px] font-semibold text-[#526658]"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
