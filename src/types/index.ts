/** Shared client/server DTO types used across the app. */

export type Role = "CUSTOMER" | "ADMIN";
export type BookingStatus = "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED" | "REJECTED";
export type PaymentStatus =
  | "PENDING"
  | "SUCCESS"
  | "FAILED"
  | "CANCELLED"
  | "PENDING_ON_ARRIVAL";
export type PaymentMethod = "UPI" | "CARD" | "NET_BANKING" | "CASH_ON_ARRIVAL";
export type Difficulty = "EASY" | "MODERATE" | "CHALLENGING" | "EXPERT";
export type DestinationType =
  | "BEACH"
  | "MOUNTAIN"
  | "HILL_STATION"
  | "HERITAGE"
  | "WILDLIFE"
  | "CITY"
  | "ISLAND"
  | "CULTURAL"
  | "ADVENTURE";
export type TravelStyle = "SOLO" | "FAMILY" | "FRIENDS" | "COUPLE" | "HONEYMOON";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone?: string | null;
  avatarUrl?: string | null;
};

export type ImageItem = { url: string; alt?: string };

export type DestinationCard = {
  id: string;
  name: string;
  slug: string;
  tagline?: string | null;
  city: string;
  state: string;
  country: string;
  priceFrom: number;
  type: DestinationType;
  rating: number;
  reviewCount: number;
  featured: boolean;
  tags: string[];
  image: string;
};

export type DestinationDetail = DestinationCard & {
  description: string;
  overview: string;
  bestTimeToVisit: string;
  thingsToDo: string[];
  attractions: Array<{ name: string; note?: string }>;
  travelInfo: {
    howToReach: string;
    airport?: string;
    railway?: string;
    localTransport: string;
    language: string;
    currency: string;
  };
  latitude: number;
  longitude: number;
  images: string[];
  updatedAt: string;
};

export type PackageCard = {
  id: string;
  name: string;
  slug: string;
  destinationName: string;
  destinationSlug: string;
  destinationCity: string;
  destinationCountry: string;
  categoryName: string;
  categorySlug: string;
  shortDescription: string;
  pricePerPerson: number;
  originalPrice?: number | null;
  durationDays: number;
  durationNights?: number | null;
  difficulty: Difficulty;
  travelStyle?: TravelStyle | null;
  seatsTotal: number;
  rating: number;
  reviewCount: number;
  featured: boolean;
  image: string;
};

export type ItineraryDayDto = {
  dayNumber: number;
  title: string;
  description: string;
  meals: string;
  stay: string;
};

export type TravelDateDto = {
  id: string;
  date: string;
  seatsTotal: number;
  seatsBooked: number;
  priceOverride?: number | null;
  seatsLeft: number;
};

export type ReviewDto = {
  id: string;
  rating: number;
  title?: string | null;
  comment: string;
  isSample: boolean;
  createdAt: string;
  author: string;
  packageId?: string | null;
  destinationId?: string | null;
};

export type PackageDetail = PackageCard & {
  description: string;
  accommodation: string;
  cancellationPolicy: string;
  includes: string[];
  excludes: string[];
  minTravellers: number;
  maxTravellers?: number | null;
  childPrice?: number | null;
  images: string[];
  itinerary: ItineraryDayDto[];
  dates: TravelDateDto[];
  destinationId: string;
  destinationSlug: string;
  destinationLatitude: number;
  destinationLongitude: number;
  destinationDescription: string;
  destinationImages: string[];
};

export type BookingTraveller = {
  type: "ADULT" | "CHILD";
  name: string;
  age: number;
  gender?: string;
};

export type BookingSummary = {
  id: string;
  reference: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  adults: number;
  children: number;
  basePrice: number;
  taxAmount: number;
  discountAmount: number;
  couponCode?: string | null;
  totalAmount: number;
  specialRequests?: string | null;
  cancellationRequested: boolean;
  createdAt: string;
  package: {
    id: string;
    name: string;
    slug: string;
    image: string;
    durationDays: number;
    destinationName: string;
  };
  travelDate: { id: string; date: string };
  travellers: BookingTraveller[];
  payment?: {
    transactionId: string;
    method: PaymentMethod;
    status: PaymentStatus;
    amount: number;
    createdAt: string;
  } | null;
};

export type PricingBreakdown = {
  perAdult: number;
  perChild: number;
  adults: number;
  children: number;
  basePrice: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  couponCode?: string;
  couponMessage?: string;
};

export type Paginated<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};
