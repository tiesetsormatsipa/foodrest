import { PrismaClient, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();
const DEMO_PASSWORD = 'Password123!';
const passwordHash = bcrypt.hashSync(DEMO_PASSWORD, 12);

async function upsertUser(email: string, role: UserRole, name: string, phone: string) {
  return prisma.user.upsert({
    where: { email },
    update: {
      name,
      role,
      phone,
      password: passwordHash,
      isActive: true,
      deletedAt: null,
    },
    create: {
      name,
      email,
      role,
      phone,
      password: passwordHash,
      isActive: true,
    },
  });
}

async function upsertMenuCategory(restaurantId: string, name: string, sortOrder: number) {
  const existing = await prisma.menuCategory.findFirst({ where: { restaurantId, name } });
  if (existing) {
    return prisma.menuCategory.update({ where: { id: existing.id }, data: { sortOrder, isActive: true } });
  }
  return prisma.menuCategory.create({ data: { restaurantId, name, sortOrder } });
}

async function upsertMenuItem(data: {
  restaurantId: string;
  menuCategoryId: string;
  name: string;
  description: string;
  price: number;
  image?: string;
  tags?: string[];
  isFeatured?: boolean;
  prepTime?: number;
}) {
  const existing = await prisma.menuItem.findFirst({ where: { restaurantId: data.restaurantId, name: data.name } });
  if (existing) {
    return prisma.menuItem.update({
      where: { id: existing.id },
      data: { ...data, deletedAt: null, isAvailable: true },
    });
  }
  return prisma.menuItem.create({ data: { ...data, tags: data.tags || [], allergens: [] } });
}

async function seedCategories() {
  const rows = [
    ['kota-sphatlo', 'Kota & Sphatlo', 'Township street-food classics', '#E05A28'],
    ['braai-grills', 'Braai & Grills', 'Wood-fired grills and braai plates', '#DC2626'],
    ['cape-malay', 'Cape Malay', 'Cape curries, biryani, and heritage dishes', '#D97706'],
    ['home-kitchen', 'Home Kitchen', 'Home-based food businesses and caterers', '#DB2777'],
    ['bakery-desserts', 'Bakery & Desserts', 'Bakers, biscuits, cakes, and sweet treats', '#EC4899'],
    ['events-catering', 'Events & Catering', 'Packages for weddings, funerals, schools, and corporate events', '#0891B2'],
  ] as const;

  return Promise.all(
    rows.map(([slug, name, description, color], sortOrder) =>
      prisma.category.upsert({
        where: { slug },
        update: { name, description, color, sortOrder: sortOrder + 1, isActive: true },
        create: { slug, name, description, color, sortOrder: sortOrder + 1, isActive: true },
      }),
    ),
  );
}

async function seedRestaurant(ownerId: string, categoryId: string) {
  const restaurant = await prisma.restaurant.upsert({
    where: { slug: 'mama-joyces-home-kitchen' },
    update: {
      ownerId,
      categoryId,
      status: 'ACTIVE',
      isVerified: true,
      isOpen: true,
      isAcceptingOrders: true,
    },
    create: {
      slug: 'mama-joyces-home-kitchen',
      name: "Mama Joyce's Home Kitchen",
      tagline: 'Real South African comfort food and event catering',
      description:
        'A Soweto home kitchen serving daily meals, family trays, and catering packages for birthdays, funerals, church events, and corporate lunches.',
      ownerId,
      categoryId,
      tags: ['home-cooked', 'catering', 'soweto', 'events'],
      address: '142 Vilakazi Street',
      suburb: 'Orlando West',
      city: 'Soweto',
      province: 'Gauteng',
      postalCode: '1804',
      latitude: -26.2485,
      longitude: 27.8633,
      phone: '+27825550101',
      email: 'vendor@example.com',
      coverImage: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=1200&q=80',
      logoImage: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&q=80',
      status: 'ACTIVE',
      isVerified: true,
      isFeatured: true,
      isOpen: true,
      isAcceptingOrders: true,
      serviceType: 'BOTH',
      deliveryEnabled: true,
      pickupEnabled: true,
      deliveryFee: 25,
      minOrderAmount: 80,
      avgPrepTime: 35,
      maxDeliveryRadius: 12,
      quotationLeadTime: 48,
      avgRating: 4.8,
      totalReviews: 127,
      totalOrders: 843,
      profileViews: 3210,
    },
  });

  await Promise.all(
    [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) =>
      prisma.restaurantHours.upsert({
        where: { restaurantId_dayOfWeek: { restaurantId: restaurant.id, dayOfWeek } },
        update: { openTime: dayOfWeek === 0 ? '10:00' : '08:00', closeTime: dayOfWeek > 4 ? '21:00' : '20:00', isClosed: false },
        create: {
          restaurantId: restaurant.id,
          dayOfWeek,
          openTime: dayOfWeek === 0 ? '10:00' : '08:00',
          closeTime: dayOfWeek > 4 ? '21:00' : '20:00',
          isClosed: false,
        },
      }),
    ),
  );

  await prisma.deliveryZone.deleteMany({ where: { restaurantId: restaurant.id } });
  await prisma.deliveryZone.createMany({
    data: [
      { restaurantId: restaurant.id, name: 'Soweto Local', radiusKm: 6, fee: 20, minOrder: 80 },
      { restaurantId: restaurant.id, name: 'Greater Johannesburg Events', radiusKm: 30, fee: 120, minOrder: 1500 },
    ],
  });

  return restaurant;
}

async function seedMenu(restaurantId: string) {
  const mains = await upsertMenuCategory(restaurantId, 'Daily Meals', 1);
  const platters = await upsertMenuCategory(restaurantId, 'Family & Event Trays', 2);
  const drinks = await upsertMenuCategory(restaurantId, 'Drinks', 3);

  const oxtail = await upsertMenuItem({
    restaurantId,
    menuCategoryId: mains.id,
    name: 'Oxtail Stew with Pap',
    description: 'Slow-cooked oxtail, rich gravy, pap, and chakalaka.',
    price: 95,
    image: 'https://images.unsplash.com/photo-1608877907149-a206d75ba011?w=600&q=80',
    tags: ['traditional', 'popular'],
    isFeatured: true,
    prepTime: 20,
  });

  await upsertMenuItem({
    restaurantId,
    menuCategoryId: mains.id,
    name: 'Chicken Curry & Rice',
    description: 'Cape-spiced chicken curry with rice and sambals.',
    price: 75,
    image: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=600&q=80',
    tags: ['curry', 'comfort'],
    prepTime: 15,
  });

  await upsertMenuItem({
    restaurantId,
    menuCategoryId: platters.id,
    name: 'Sunday Lunch Tray',
    description: 'Feeds 8 to 10 people: chicken, rice, pap, spinach, chakalaka, and gravy.',
    price: 640,
    tags: ['family', 'catering'],
    isFeatured: true,
    prepTime: 90,
  });

  await upsertMenuItem({
    restaurantId,
    menuCategoryId: drinks.id,
    name: 'Homemade Ginger Beer',
    description: 'Traditional non-alcoholic ginger beer, 500ml.',
    price: 18,
    tags: ['local', 'cold'],
    prepTime: 2,
  });

  return { oxtail };
}

async function seedQuotationPackage(restaurantId: string) {
  const existing = await prisma.quotationPackage.findFirst({ where: { restaurantId, slug: 'community-event-feast' } });
  const data = {
    restaurantId,
    type: 'COMMUNITY_EVENT' as const,
    title: 'Community Event Feast',
    slug: 'community-event-feast',
    description:
      'A flexible catering package for church gatherings, funerals, school events, and community meetings. Includes mains, starches, sides, and serving guidance.',
    images: ['https://images.unsplash.com/photo-1555244162-803834f70033?w=1200&q=80'],
    includedItems: ['Chicken curry tray', 'Rice or pap', 'Chakalaka', 'Spinach', 'Disposable serving spoons'],
    minQuantity: 25,
    maxQuantity: 250,
    basePrice: 1800,
    pricePerPerson: 72,
    leadTimeHours: 48,
    pickupAvailable: true,
    deliveryAvailable: true,
    deliveryCost: 120,
    estimatedCompletionTime: 180,
    isActive: true,
    sortOrder: 1,
  };

  const pkg = existing
    ? await prisma.quotationPackage.update({ where: { id: existing.id }, data })
    : await prisma.quotationPackage.create({ data });

  await prisma.quotationPackageItem.deleteMany({ where: { quotationPackageId: pkg.id } });
  await prisma.quotationPackageItem.createMany({
    data: [
      { quotationPackageId: pkg.id, name: 'Chicken curry tray', quantity: 3, unit: 'tray', sortOrder: 1 },
      { quotationPackageId: pkg.id, name: 'Pap or rice', quantity: 3, unit: 'tray', sortOrder: 2 },
      { quotationPackageId: pkg.id, name: 'Chakalaka and spinach', quantity: 2, unit: 'tray', sortOrder: 3 },
    ],
  });
}

async function seedOrder(customerId: string, restaurantId: string, menuItemId: string) {
  const orderNumber = 'FR-DEMO-0001';
  const subtotal = 190;
  const deliveryFee = 25;
  const serviceFee = 5;
  const total = subtotal + deliveryFee + serviceFee;
  const commissionAmount = Math.round(subtotal * 0.15 * 100) / 100;
  const restaurantPayoutAmount = subtotal - commissionAmount;

  const order = await prisma.order.upsert({
    where: { orderNumber },
    update: {
      customerId,
      restaurantId,
      status: 'CONFIRMED',
      subtotal,
      deliveryFee,
      serviceFee,
      total,
    },
    create: {
      orderNumber,
      customerId,
      restaurantId,
      status: 'CONFIRMED',
      serviceType: 'DELIVERY',
      subtotal,
      deliveryFee,
      serviceFee,
      total,
      deliveryAddress: '45 Freedom Square',
      deliverySuburb: 'Kliptown',
      deliveryCity: 'Soweto',
      deliveryNotes: 'Call on arrival',
      confirmedAt: new Date(),
    },
  });

  await prisma.orderItem.deleteMany({ where: { orderId: order.id } });
  await prisma.orderItem.create({
    data: {
      orderId: order.id,
      menuItemId,
      name: 'Oxtail Stew with Pap',
      price: 95,
      quantity: 2,
      subtotal,
      notes: 'Extra gravy please',
    },
  });

  await prisma.payment.upsert({
    where: { orderId: order.id },
    update: {
      amount: total,
      status: 'COMPLETED',
      provider: 'test',
      platformCommissionRate: 0.15,
      commissionAmount,
      restaurantPayoutAmount,
    },
    create: {
      orderId: order.id,
      amount: total,
      status: 'COMPLETED',
      provider: 'test',
      providerRef: 'TEST-DEMO-ORDER-0001',
      platformCommissionRate: 0.15,
      commissionAmount,
      restaurantPayoutAmount,
    },
  });

  await prisma.delivery.upsert({
    where: { orderId: order.id },
    update: { status: 'ASSIGNED', estimatedPickup: new Date(Date.now() + 15 * 60 * 1000), estimatedDropoff: new Date(Date.now() + 45 * 60 * 1000) },
    create: { orderId: order.id, status: 'ASSIGNED', estimatedPickup: new Date(Date.now() + 15 * 60 * 1000), estimatedDropoff: new Date(Date.now() + 45 * 60 * 1000) },
  });
}

async function seedQuotation(customerId: string, restaurantId: string) {
  const quotationNumber = 'Q-DEMO-0001';
  const quotation = await prisma.quotation.upsert({
    where: { quotationNumber },
    update: {
      customerId,
      restaurantId,
      status: 'ACCEPTED',
      subtotal: 2400,
      deliveryFee: 120,
      total: 2520,
    },
    create: {
      quotationNumber,
      customerId,
      restaurantId,
      status: 'ACCEPTED',
      eventDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      eventType: 'Birthday Party',
      headCount: 30,
      serviceType: 'DELIVERY',
      deliveryAddress: '12 Adderley Street, Cape Town',
      notes: 'Need a birthday lunch package with dessert options.',
      businessNotes: 'We can prepare a full warm lunch package with delivery and setup guidance.',
      subtotal: 2400,
      deliveryFee: 120,
      total: 2520,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.quotationItem.deleteMany({ where: { quotationId: quotation.id } });
  await prisma.quotationItem.createMany({
    data: [
      { quotationId: quotation.id, name: 'Chicken curry trays', quantity: 3, unitPrice: 480, total: 1440 },
      { quotationId: quotation.id, name: 'Rice, pap, and sides', quantity: 2, unitPrice: 360, total: 720 },
      { quotationId: quotation.id, name: 'Dessert platter', quantity: 1, unitPrice: 240, total: 240 },
    ],
  });
}

async function main() {
  console.log('Seeding FoodRest production demo data...');

  const categories = await seedCategories();
  const categoryBySlug = new Map(categories.map((category) => [category.slug, category]));

  const [customer, vendor, admin, superadmin, driver] = await Promise.all([
    upsertUser('thabo@example.com', 'CUSTOMER', 'Thabo Mokoena', '+27825550001'),
    upsertUser('vendor@example.com', 'VENDOR', 'Demo Vendor', '+27825550002'),
    upsertUser('admin@foodrest.co.za', 'ADMIN', 'FoodRest Admin', '+27825550003'),
    upsertUser('superadmin@foodrest.co.za', 'SUPERADMIN', 'TechTur Super Admin', '+27825550004'),
    upsertUser('driver@example.com', 'DRIVER', 'FoodRest Driver', '+27825550005'),
  ]);

  await prisma.driver.upsert({
    where: { userId: driver.id },
    update: { status: 'AVAILABLE', applicationStatus: 'APPROVED', vehicleType: 'MOTORBIKE', isOnline: true },
    create: {
      userId: driver.id,
      status: 'AVAILABLE',
      applicationStatus: 'APPROVED',
      vehicleType: 'MOTORBIKE',
      vehicleReg: 'FR DEMO GP',
      currentCity: 'Soweto',
      isOnline: true,
    },
  });

  const restaurant = await seedRestaurant(vendor.id, categoryBySlug.get('home-kitchen')!.id);
  const { oxtail } = await seedMenu(restaurant.id);
  await seedQuotationPackage(restaurant.id);
  await seedOrder(customer.id, restaurant.id, oxtail.id);
  await seedQuotation(customer.id, restaurant.id);

  await prisma.restaurantBalance.upsert({
    where: { restaurantId: restaurant.id },
    update: {
      grossRevenue: 220,
      commissionTotal: 28.5,
      pendingPayoutAmount: 161.5,
      lastCalculatedAt: new Date(),
    },
    create: {
      restaurantId: restaurant.id,
      grossRevenue: 220,
      commissionTotal: 28.5,
      pendingPayoutAmount: 161.5,
    },
  });

  await prisma.adminAction.create({
    data: {
      adminId: superadmin.id,
      targetType: 'seed',
      targetId: restaurant.id,
      action: 'production_demo_seeded',
      notes: 'Seeded required demo accounts, menu, order, quotation, package, and finance balance.',
    },
  });

  console.log('Seed complete.');
  console.log('Demo password for every seeded account: Password123!');
  console.log('Customer: thabo@example.com');
  console.log('Vendor: vendor@example.com');
  console.log('Driver: driver@example.com');
  console.log('Admin: admin@foodrest.co.za');
  console.log('Super Admin: superadmin@foodrest.co.za');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
