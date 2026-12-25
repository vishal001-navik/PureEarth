import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type {
  AppSettings,
  AppTab,
  Booking,
  Coupon,
  GardenerPartner,
  PureEarthState,
  ServiceItem,
} from './types';
import { loadState, pushStateToServer, resetState, saveState } from './lib/storage';
import { BottomNav } from './components/BottomNav';
import { ServiceDetailSheet } from './components/ServiceDetailSheet';
import { BookingModal } from './components/BookingModal';
import { HomePage } from './pages/HomePage';
import { ServicesPage } from './pages/ServicesPage';
import { BookingsPage } from './pages/BookingsPage';
import { PartnerPage } from './pages/PartnerPage';
import { AdminPage } from './pages/AdminPage';

export function App() {
  const [state, setState] = useState<PureEarthState>(() => loadState());
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [selectedCity, setSelectedCity] = useState<string>(
    () => state.settings.cities[0] ?? 'Mumbai'
  );
  const [detailService, setDetailService] = useState<ServiceItem | null>(null);
  const [bookingService, setBookingService] = useState<ServiceItem | null>(null);
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveState(state);
    if (state.settings.backendUrl.trim()) {
      const timer = setTimeout(() => {
        void pushStateToServer(state.settings.backendUrl, state);
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const showToast = (msg: string) => setToast(msg);

  const pendingBookingsCount = useMemo(
    () => state.bookings.filter((b) => b.status !== 'completed' && b.status !== 'cancelled').length,
    [state.bookings]
  );
  const pendingGardenersCount = useMemo(
    () => state.gardeners.filter((g) => g.approval === 'pending').length,
    [state.gardeners]
  );

  const handleConfirmBooking = (booking: Booking) => {
    setState((prev) => ({
      ...prev,
      bookings: [booking, ...prev.bookings],
      services: prev.services.map((s) =>
        s.id === booking.serviceId ? { ...s, bookingsCount: s.bookingsCount + 1 } : s
      ),
    }));
    setBookingService(null);
    setDetailService(null);
    setActiveTab('bookings');
    showToast(`Booking ${booking.id} confirmed!`);
  };

  const handleRateBooking = (bookingId: string, rating: number, review: string) => {
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId ? { ...b, rating, review, updatedAt: new Date().toISOString() } : b
      ),
    }));
    showToast('Thanks for rating PureEarth!');
  };

  const handleRegisterGardener = (partner: GardenerPartner) => {
    setState((prev) => ({
      ...prev,
      gardeners: [partner, ...prev.gardeners],
    }));
    showToast(`Gardener registration submitted for ${partner.name}`);
  };

  const handleUpdateBooking = (id: string, patch: Partial<Booking>) => {
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === id ? { ...b, ...patch, updatedAt: new Date().toISOString() } : b
      ),
    }));
  };

  const handleUpdateGardener = (id: string, patch: Partial<GardenerPartner>) => {
    setState((prev) => ({
      ...prev,
      gardeners: prev.gardeners.map((g) => (g.id === id ? { ...g, ...patch } : g)),
    }));
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const handleSaveService = (service: ServiceItem) => {
    setState((prev) => {
      const exists = prev.services.some((s) => s.id === service.id);
      return {
        ...prev,
        services: exists
          ? prev.services.map((s) => (s.id === service.id ? service : s))
          : [service, ...prev.services],
      };
    });
    showToast(`Saved "${service.title}"`);
  };

  const handleDeleteService = (id: string) => {
    setState((prev) => ({
      ...prev,
      services: prev.services.filter((s) => s.id !== id),
    }));
    showToast('Service removed');
  };

  const handleSaveCoupon = (coupon: Coupon) => {
    setState((prev) => {
      const exists = prev.coupons.some((c) => c.id === coupon.id);
      return {
        ...prev,
        coupons: exists
          ? prev.coupons.map((c) => (c.id === coupon.id ? coupon : c))
          : [coupon, ...prev.coupons],
      };
    });
  };

  const handleDeleteCoupon = (id: string) => {
    setState((prev) => ({
      ...prev,
      coupons: prev.coupons.filter((c) => c.id !== id),
    }));
  };

  return (
    <div className="min-h-dvh w-full bg-[#E9E9DF] flex justify-center">
      {/* Mobile-first app frame: full-bleed on phones/APK, sleek centered shell on desktop */}
      <main className="relative min-h-dvh w-full max-w-[440px] bg-[#F7F6F0] shadow-xl">
        {activeTab === 'home' && (
          <HomePage
            services={state.services}
            settings={state.settings}
            selectedCity={selectedCity}
            onSelectCity={setSelectedCity}
            onOpenService={setDetailService}
            onNavigate={setActiveTab}
            activeBookingCount={pendingBookingsCount}
          />
        )}

        {activeTab === 'services' && (
          <ServicesPage services={state.services} onOpenService={setDetailService} />
        )}

        {activeTab === 'bookings' && (
          <BookingsPage
            bookings={state.bookings}
            onRateBooking={handleRateBooking}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'partner' && (
          <PartnerPage
            settings={state.settings}
            gardeners={state.gardeners}
            bookings={state.bookings}
            onRegisterGardener={handleRegisterGardener}
            onUpdateBookingStatus={(id, status) => {
              handleUpdateBooking(id, { status });
              showToast(`Visit status updated to ${status.replace('_', ' ')}`);
            }}
            onToggleAvailability={(id) => {
              const g = state.gardeners.find((item) => item.id === id);
              if (!g) return;
              handleUpdateGardener(id, { available: !g.available });
            }}
          />
        )}

        {activeTab === 'admin' && (
          <AdminPage
            state={state}
            unlocked={adminUnlocked}
            onUnlock={() => setAdminUnlocked(true)}
            onLock={() => setAdminUnlocked(false)}
            onUpdateSettings={handleUpdateSettings}
            onSaveService={handleSaveService}
            onDeleteService={handleDeleteService}
            onUpdateBooking={handleUpdateBooking}
            onUpdateGardener={handleUpdateGardener}
            onSaveCoupon={handleSaveCoupon}
            onDeleteCoupon={handleDeleteCoupon}
            onReplaceState={(next) => setState(next)}
            onResetDemo={() => setState(resetState())}
          />
        )}

        <BottomNav
          active={activeTab}
          onChange={(tab) => {
            setActiveTab(tab);
            window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
          }}
          pendingBookingsCount={pendingBookingsCount}
          pendingGardenersCount={pendingGardenersCount}
        />

        <ServiceDetailSheet
          service={detailService}
          settings={state.settings}
          onClose={() => setDetailService(null)}
          onBook={(srv) => {
            setDetailService(null);
            setBookingService(srv);
          }}
        />

        <BookingModal
          service={bookingService}
          settings={state.settings}
          coupons={state.coupons}
          selectedCity={selectedCity}
          onClose={() => setBookingService(null)}
          onConfirm={handleConfirmBooking}
        />

        {toast && (
          <div className="pointer-events-none fixed inset-x-0 top-4 z-[70] flex justify-center px-4">
            <div className="animate-pe-in inline-flex max-w-[380px] items-center gap-2 rounded-full bg-[#0B3D24] px-4 py-2.5 text-[12.5px] font-bold text-white shadow-xl">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#AED582]" />
              <span>{toast}</span>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
