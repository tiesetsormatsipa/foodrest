// Core domain types for Foodrest
// Prisma-generated types (User, Restaurant, etc.) resolve after running: npx prisma generate

// ===== Stub types for IDE support before prisma generate =====
// These are replaced by actual Prisma generated types after npx prisma generate

export type User = {
  id: string; name?: string | null; email: string; emailVerified?: Date | null;
  password?: string | null; phone?: string | null; avatar?: string | null;
  role: 'SUPERADMIN' | 'CUSTOMER' | 'VENDOR' | 'DRIVER' | 'ADMIN'; isActive: boolean; createdAt: Date; updatedAt: Date; deletedAt?: Date | null;
};
export type Restaurant = { id: string; slug: string; name: string; [key: string]: any };
export type MenuItem = { id: string; name: string; price: number; [key: string]: any };
export type Order = { id: string; orderNumber: string; status: string; total: number; [key: string]: any };
export type Quotation = { id: string; quotationNumber: string; status: string; total: number; [key: string]: any };
export type Category = { id: string; name: string; slug: string; [key: string]: any };
export type MenuCategory = { id: string; name: string; restaurantId: string; [key: string]: any };
export type Review = { id: string; rating: number; [key: string]: any };
export type Notification = { id: string; type: string; title: string; message: string; isRead: boolean; [key: string]: any };
export type Payment = { id: string; amount: number; status: string; [key: string]: any };


// ===== Extended types with relations =====

export type RestaurantWithRelations = Restaurant & {
  category?: Category | null;
  hours?: any[];
  deliveryZones?: any[];
  menuCategories?: (MenuCategory & { items: MenuItem[] })[];
  reviews?: Review[];
  owner?: Pick<User, 'id' | 'name' | 'email' | 'phone'>;
  _count?: { orders: number; reviews: number; savedBy: number };
};

export type MenuItemWithRelations = MenuItem & {
  variants?: any[];
  addons?: any[];
  menuCategory?: MenuCategory;
};

export type OrderWithRelations = Order & {
  customer?: Pick<User, 'id' | 'name' | 'email' | 'phone'>;
  restaurant?: Pick<Restaurant, 'id' | 'name' | 'slug' | 'logoImage' | 'phone'>;
  items?: any[];
  payment?: Payment | null;
};

export type QuotationWithRelations = Quotation & {
  customer?: Pick<User, 'id' | 'name' | 'email' | 'phone'>;
  restaurant?: Pick<Restaurant, 'id' | 'name' | 'slug' | 'logoImage' | 'phone'>;
  items?: any[];
  payment?: Payment | null;
};

// ===== Cart =====

export interface CartItemVariant {
  name: string;
  selectedOption: string;
  priceAdjust: number;
}

export interface CartItemAddon {
  id: string;
  name: string;
  price: number;
}

export interface CartItem {
  id: string; // unique cart line ID (cuid)
  menuItemId: string;
  restaurantId: string;
  restaurantName: string;
  restaurantSlug: string;
  name: string;
  price: number; // base price
  image?: string | null;
  quantity: number;
  variants: CartItemVariant[];
  addons: CartItemAddon[];
  notes?: string;
  lineTotal: number; // (base + variant adjustments + addons) × quantity
}

export interface CartState {
  items: CartItem[];
  restaurantId: string | null;
  restaurantName: string | null;
  restaurantSlug: string | null;
  couponCode?: string;
  discountAmount?: number;
}

// ===== API Response types =====

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// ===== Filter & Search =====

export interface RestaurantFilters {
  search?: string;
  categorySlug?: string;
  city?: string;
  isOpen?: boolean;
  isVerified?: boolean;
  deliveryEnabled?: boolean;
  pickupEnabled?: boolean;
  minRating?: number;
  maxDeliveryFee?: number;
  sortBy?: 'relevance' | 'rating' | 'newest' | 'distance' | 'deliveryFee';
  lat?: number;
  lng?: number;
  radiusKm?: number;
  page?: number;
  pageSize?: number;
}

// ===== Payment abstraction =====

export interface PaymentIntent {
  id: string;
  amount: number;
  currency: string;
  provider: string;
  checkoutUrl?: string;
  providerRef?: string;
  metadata?: Record<string, unknown>;
}

export interface CreatePaymentInput {
  orderId?: string;
  quotationId?: string;
  amount: number;
  currency?: string;
  successUrl: string;
  cancelUrl: string;
  notifyUrl?: string;
  customerEmail: string;
  customerName: string;
  description: string;
  metadata?: Record<string, unknown>;
}

// ===== Notification =====

export interface NotificationPayload {
  userId: string;
  type: string; // NotificationType — resolves to enum after prisma generate
  title: string;
  message: string;
  data?: Record<string, unknown>;
}

// ===== Auth / Session =====

export interface SessionUser {
  id: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role: 'SUPERADMIN' | 'CUSTOMER' | 'VENDOR' | 'DRIVER' | 'ADMIN';
}

// ===== Form inputs =====

export interface RegisterInput {
  name: string;
  email: string;
  phone?: string;
  password: string;
  confirmPassword: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface OnboardingInput {
  businessName: string;
  tagline?: string;
  description: string;
  categoryId: string;
  businessType: string;
  phone: string;
  email: string;
  address: string;
  suburb?: string;
  city: string;
  province: string;
  postalCode?: string;
  website?: string;
  instagram?: string;
  facebook?: string;
  deliveryEnabled: boolean;
  pickupEnabled: boolean;
  deliveryFee?: number;
  minOrderAmount?: number;
  avgPrepTime?: number;
  maxDeliveryRadius?: number;
  quotationLeadTime?: number;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountHolder?: string;
  bankBranchCode?: string;
  businessRegNumber?: string;
}

export interface QuotationRequestInput {
  restaurantId: string;
  eventDate: string;
  eventType?: string;
  headCount?: number;
  serviceType: 'DELIVERY' | 'PICKUP';
  deliveryAddress?: string;
  notes?: string;
  items: Array<{
    menuItemId?: string;
    name: string;
    quantity: number;
    unitPrice?: number;
    notes?: string;
  }>;
}

export interface CheckoutInput {
  serviceType: 'DELIVERY' | 'PICKUP';
  deliveryAddress?: string;
  deliverySuburb?: string;
  deliveryCity?: string;
  deliveryNotes?: string;
  notes?: string;
  couponCode?: string;
  scheduledAt?: string;
  paymentProvider: string;
}

// ===== UI State =====

export interface ToastType {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message?: string;
  duration?: number;
}

export interface Location {
  lat: number;
  lng: number;
  city?: string;
  suburb?: string;
  label?: string;
}

// ===== Analytics =====

export interface VendorAnalytics {
  totalRevenue: number;
  totalOrders: number;
  totalQuotations: number;
  avgRating: number;
  profileViews: number;
  conversionRate: number;
  quotationAcceptanceRate: number;
  popularItems: Array<{ name: string; totalSold: number; revenue: number }>;
  revenueByDay: Array<{ date: string; revenue: number }>;
  ordersByStatus: Record<string, number>;
}
