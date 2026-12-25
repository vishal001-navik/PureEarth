export type AppTab = 'home' | 'services' | 'bookings' | 'partner' | 'admin';

export type ServiceCategory =
  | 'All'
  | 'Balcony'
  | 'Terrace'
  | 'Indoor'
  | 'Lawn'
  | 'Vertical'
  | 'Care';

export type GardenSize = 'compact' | 'standard' | 'large';

export type BookingStatus =
  | 'pending'
  | 'assigned'
  | 'on_the_way'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type PaymentMethod = 'razorpay' | 'upi' | 'cod';
export type PaymentStatus = 'pending' | 'paid' | 'cod_due' | 'refunded';

export type GardenerApproval = 'pending' | 'approved' | 'suspended';

export interface ServiceItem {
  id: string;
  title: string;
  subtitle: string;
  category: Exclude<ServiceCategory, 'All'>;
  image: string;
  price: number; // Base price in INR (customer pays)
  gardenerPayoutPercent?: number; // Optional override (otherwise uses global commission rule)
  duration: string;
  teamSize: string;
  warranty: string;
  toolsIncluded: string;
  rating: number;
  bookingsCount: number;
  badge?: string;
  featured?: boolean;
  active: boolean;
  description: string;
  includes: string[];
}

export interface CustomerAddress {
  fullName: string;
  phone: string;
  flatNo: string;
  street: string;
  landmark: string;
  city: string;
  pincode: string;
}

export interface Booking {
  id: string;
  serviceId: string;
  serviceTitle: string;
  serviceImage: string;
  serviceCategory: Exclude<ServiceCategory, 'All'>;
  size: GardenSize;
  scheduledDate: string;
  timeSlot: string;
  address: CustomerAddress;
  notes: string;
  couponCode?: string;
  basePrice: number;
  sizeAdjustment: number;
  discount: number;
  totalPrice: number; // Amount customer pays
  commissionPercent: number;
  commissionAmount: number; // PureEarth keeps
  gardenerPayout: number; // Gardener receives
  payoutSettled: boolean;
  assignedGardenerId?: string;
  assignedGardenerName?: string;
  assignedGardenerPhone?: string;
  status: BookingStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentRef?: string;
  paymentMode?: 'test' | 'live' | 'upi' | 'cod';
  rating?: number;
  review?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GardenerPartner {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  areas: string;
  experienceYears: number;
  specialties: Exclude<ServiceCategory, 'All'>[];
  expectedDailyRate: number;
  payoutPercentOverride?: number;
  bio: string;
  idProofType: 'Aadhaar' | 'PAN' | 'Voter ID' | 'Driving Licence';
  idLast4: string;
  approval: GardenerApproval;
  available: boolean;
  rating: number;
  completedJobs: number;
  photo: string;
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percent' | 'flat';
  value: number;
  minOrder: number;
  active: boolean;
  label: string;
}

export interface AppSettings {
  appName: string;
  tagline: string;
  managedBy: string;
  supportEmail: string;
  supportPhone: string;
  instagramHandle: string;
  defaultCommissionPercent: number; // Platform share % (e.g. 25 => gardener gets 75%)
  cities: string[];
  razorpayMode: 'test' | 'live';
  razorpayKeyId: string;
  upiId: string;
  upiName: string;
  codEnabled: boolean;
  backendUrl: string;
  firebaseConfigJson: string;
  adminPin: string;
  firstRunPinNoticeDismissed: boolean;
  heroAnnouncement: string;
}

export interface PureEarthState {
  version: number;
  services: ServiceItem[];
  bookings: Booking[];
  gardeners: GardenerPartner[];
  coupons: Coupon[];
  settings: AppSettings;
  lastSyncedAt?: string;
}

export interface PriceBreakdown {
  basePrice: number;
  sizeAdjustment: number;
  subtotal: number;
  discount: number;
  totalPrice: number;
  commissionPercent: number;
  commissionAmount: number;
  gardenerPayout: number;
  appliedCoupon?: Coupon;
}
