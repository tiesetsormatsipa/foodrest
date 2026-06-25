import { z } from 'zod';

// ===== Auth =====

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().email('Please enter a valid email'),
  phone: z.string().optional(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Must contain at least one number'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Please enter a valid email'),
});

// ===== Restaurant onboarding (multi-step) =====

export const onboardingStep1Schema = z.object({
  businessName: z.string().min(2, 'Business name required').max(100),
  tagline: z.string().max(150).optional(),
  description: z.string().min(30, 'Please write at least 30 characters about your business').max(1000),
  categoryId: z.string().min(1, 'Please select a category'),
  businessType: z.string().min(1, 'Please select a business type'),
  phone: z.string().min(10, 'Enter a valid phone number'),
  email: z.string().email('Enter a valid email'),
  website: z.string().url().optional().or(z.literal('')),
  instagram: z.string().optional(),
  facebook: z.string().optional(),
});

export const onboardingStep2Schema = z.object({
  address: z.string().min(5, 'Enter a valid street address'),
  suburb: z.string().optional(),
  city: z.string().min(2, 'Enter your city'),
  province: z.string().min(2, 'Select a province'),
  postalCode: z.string().optional(),
});

export const onboardingStep3Schema = z.object({
  deliveryEnabled: z.boolean(),
  pickupEnabled: z.boolean(),
  deliveryFee: z.number().min(0).optional(),
  minOrderAmount: z.number().min(0).optional(),
  avgPrepTime: z.number().min(1).max(240).optional(),
  maxDeliveryRadius: z.number().min(0.5).max(100).optional(),
  quotationLeadTime: z.number().min(1).max(168).optional(),
}).refine((data) => data.deliveryEnabled || data.pickupEnabled, {
  message: 'At least one service option (delivery or pickup) must be enabled',
  path: ['deliveryEnabled'],
});

// ===== Menu =====

export const menuCategorySchema = z.object({
  name: z.string().min(1, 'Category name required').max(60),
  description: z.string().max(200).optional(),
  sortOrder: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

export const menuItemSchema = z.object({
  name: z.string().min(1, 'Item name required').max(100),
  description: z.string().max(500).optional(),
  price: z.number().min(0, 'Price must be 0 or more'),
  compareAtPrice: z.number().min(0).optional(),
  menuCategoryId: z.string().min(1, 'Category required'),
  tags: z.array(z.string()).optional(),
  allergens: z.array(z.string()).optional(),
  calories: z.number().int().min(0).optional(),
  prepTime: z.number().int().min(0).optional(),
  isAvailable: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

// ===== Quotation request =====

export const quotationRequestSchema = z.object({
  restaurantId: z.string().min(1),
  eventDate: z.string().min(1, 'Event date is required'),
  eventType: z.string().optional(),
  headCount: z.number().int().min(1).optional(),
  serviceType: z.enum(['DELIVERY', 'PICKUP']),
  deliveryAddress: z.string().optional(),
  notes: z.string().max(2000).optional(),
  items: z.array(z.object({
    menuItemId: z.string().optional(),
    name: z.string().min(1),
    quantity: z.number().int().min(1),
    unitPrice: z.number().min(0).optional(),
    notes: z.string().optional(),
  })).min(1, 'Add at least one item'),
});

export const quotationPackageSchema = z.object({
  restaurantId: z.string().min(1).optional(),
  type: z.enum(['CATERING', 'EVENT', 'BIRTHDAY', 'WEDDING', 'CORPORATE', 'SCHOOL_EVENT', 'COMMUNITY_EVENT', 'CUSTOM']).default('CATERING'),
  title: z.string().min(2, 'Package title is required').max(120),
  slug: z.string().min(2).max(140).optional(),
  description: z.string().min(20, 'Describe what this package includes').max(3000),
  images: z.array(z.string()).default([]),
  includedItems: z.array(z.string().min(1)).default([]),
  minQuantity: z.number().int().min(1).default(1),
  maxQuantity: z.number().int().min(1).optional(),
  basePrice: z.number().min(0),
  pricePerPerson: z.number().min(0).optional(),
  leadTimeHours: z.number().int().min(1).max(720).default(48),
  pickupAvailable: z.boolean().default(true),
  deliveryAvailable: z.boolean().default(true),
  deliveryCost: z.number().min(0).default(0),
  estimatedCompletionTime: z.number().int().min(1).optional(),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
  items: z.array(z.object({
    name: z.string().min(1).max(120),
    description: z.string().max(500).optional(),
    quantity: z.number().int().min(1).default(1),
    unit: z.string().max(40).optional(),
    sortOrder: z.number().int().min(0).default(0),
  })).default([]),
}).refine((data) => data.pickupAvailable || data.deliveryAvailable, {
  message: 'At least one fulfilment option must be available',
  path: ['pickupAvailable'],
});

// ===== Quotation response (vendor) =====

export const quotationResponseSchema = z.object({
  action: z.enum(['accept', 'decline', 'revise']),
  businessNotes: z.string().max(2000).optional(),
  revisionNotes: z.string().max(2000).optional(),
  subtotal: z.number().min(0).optional(),
  deliveryFee: z.number().min(0).optional(),
  expiresAt: z.string().optional(),
});

// ===== Checkout =====

export const checkoutSchema = z.object({
  serviceType: z.enum(['DELIVERY', 'PICKUP']),
  deliveryAddress: z.string().optional(),
  deliverySuburb: z.string().optional(),
  deliveryCity: z.string().optional(),
  deliveryNotes: z.string().optional(),
  notes: z.string().optional(),
  couponCode: z.string().optional(),
  scheduledAt: z.string().optional(),
  paymentProvider: z.string().default('test'),
}).refine((data) => {
  if (data.serviceType === 'DELIVERY' && !data.deliveryAddress) {
    return false;
  }
  return true;
}, { message: 'Delivery address is required', path: ['deliveryAddress'] });

// ===== Review =====

export const reviewSchema = z.object({
  restaurantId: z.string().min(1),
  orderId: z.string().optional(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(10, 'Comment must be at least 10 characters').max(1000).optional(),
});

// ===== Restaurant settings =====

export const restaurantSettingsSchema = z.object({
  name: z.string().min(2).max(100),
  tagline: z.string().max(150).optional(),
  description: z.string().min(20).max(1000),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  website: z.string().url().optional().or(z.literal('')),
  address: z.string().optional(),
  suburb: z.string().optional(),
  city: z.string().optional(),
  province: z.string().optional(),
  postalCode: z.string().optional(),
  deliveryEnabled: z.boolean(),
  pickupEnabled: z.boolean(),
  deliveryFee: z.number().min(0),
  minOrderAmount: z.number().min(0),
  avgPrepTime: z.number().int().min(1),
  maxDeliveryRadius: z.number().min(0),
  quotationLeadTime: z.number().int().min(1),
  isOpen: z.boolean(),
  isAcceptingOrders: z.boolean(),
});

// ===== Hours =====

export const hoursSchema = z.array(z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  openTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid time format'),
  closeTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid time format'),
  isClosed: z.boolean(),
}));

// ===== Admin =====

export const adminRestaurantActionSchema = z.object({
  action: z.enum(['approve', 'reject', 'suspend', 'reactivate', 'feature', 'unfeature']),
  notes: z.string().max(500).optional(),
});

export const adminUserActionSchema = z.object({
  action: z.enum(['activate', 'deactivate', 'change_role']),
  role: z.enum(['SUPERADMIN', 'CUSTOMER', 'VENDOR', 'DRIVER', 'ADMIN']).optional(),
  notes: z.string().max(500).optional(),
});

// ===== Type exports =====
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type OnboardingStep1Input = z.infer<typeof onboardingStep1Schema>;
export type OnboardingStep2Input = z.infer<typeof onboardingStep2Schema>;
export type OnboardingStep3Input = z.infer<typeof onboardingStep3Schema>;
export type MenuCategoryInput = z.infer<typeof menuCategorySchema>;
export type MenuItemInput = z.infer<typeof menuItemSchema>;
export type QuotationRequestInput = z.infer<typeof quotationRequestSchema>;
export type QuotationPackageInput = z.infer<typeof quotationPackageSchema>;
export type QuotationResponseInput = z.infer<typeof quotationResponseSchema>;
export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type ReviewInput = z.infer<typeof reviewSchema>;
export type RestaurantSettingsInput = z.infer<typeof restaurantSettingsSchema>;
export type HoursInput = z.infer<typeof hoursSchema>;
export type AdminRestaurantActionInput = z.infer<typeof adminRestaurantActionSchema>;
export type AdminUserActionInput = z.infer<typeof adminUserActionSchema>;
