import { createServer } from 'http';
import { parse } from 'url';
import next from 'next';
import { Server as SocketIOServer, Socket } from 'socket.io';

const dev = process.env.NODE_ENV !== 'production';
const hostname = process.env.HOST || 'localhost';
const port = parseInt(process.env.PORT || '3500', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

// ===================================================================
// SOCKET ROOM NAMING CONVENTION
// ===================================================================
// restaurant:{id}  — restaurant staff/owners watching new orders
// order:{id}       — customer watching their specific order
// driver:{id}      — admin/restaurant watching a specific driver
// broadcast:city   — all available drivers in a city
// admin:global     — admin watching platform activity
// ===================================================================

export type OrderStatusUpdate = {
  orderId: string;
  status: string;
  message?: string;
  timestamp: string;
};

export type DriverLocationUpdate = {
  driverId: string;
  orderId?: string;
  lat: number;
  lng: number;
  heading?: number;
  speed?: number;
  timestamp: string;
};

export type DeliveryBroadcast = {
  deliveryId: string;
  orderId: string;
  restaurantName: string;
  restaurantAddress: string;
  restaurantLat: number;
  restaurantLng: number;
  customerAddress: string;
  customerLat?: number;
  customerLng?: number;
  estimatedDistanceKm: number;
  estimatedEarning: number;
  expiresIn: number; // seconds to accept
  excludeDriverIds?: string[]; // drivers who already rejected — don't re-offer to them
};

app.prepare().then(() => {
  const httpServer = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url!, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('[Server] Error handling request:', err);
      res.statusCode = 500;
      res.end('Internal server error');
    }
  });

  // =========================================================
  // SOCKET.IO SETUP
  // =========================================================

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL || `http://localhost:${port}`,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Make io available globally for use in API routes
  (global as any).__socketIO = io;

  // =========================================================
  // CONNECTION HANDLER
  // =========================================================

  io.on('connection', (socket: Socket) => {
    const clientId = socket.id;
    console.log(`[Socket] Client connected: ${clientId}`);

    // ---- Room subscriptions ----

    socket.on('subscribe:order', (orderId: string) => {
      socket.join(`order:${orderId}`);
    });

    socket.on('subscribe:restaurant', (restaurantId: string) => {
      socket.join(`restaurant:${restaurantId}`);
    });

    socket.on('subscribe:admin', () => {
      socket.join('admin:global');
    });

    socket.on('driver:online', (data: { driverId: string; city: string; lat: number; lng: number }) => {
      socket.join(`driver:${data.driverId}`);
      socket.join(`broadcast:${data.city?.toLowerCase() || 'all'}`);
      socket.data.driverId = data.driverId;
      socket.data.city = data.city;
      console.log(`[Socket] Driver online: ${data.driverId} in ${data.city}`);
    });

    socket.on('driver:offline', () => {
      if (socket.data.driverId) {
        io.to('admin:global').emit('driver:went_offline', { driverId: socket.data.driverId });
      }
    });

    // ---- Driver location updates ----

    socket.on('driver:location_update', (data: DriverLocationUpdate) => {
      // Broadcast to customer tracking this order
      if (data.orderId) {
        io.to(`order:${data.orderId}`).emit('driver:location', data);
      }
      // Broadcast to admin
      io.to('admin:global').emit('driver:location', data);
    });

    // ---- Driver delivery responses ----

    socket.on('delivery:accepted', (data: { deliveryId: string; driverId: string; orderId: string }) => {
      // Notify restaurant and customer
      io.to(`order:${data.orderId}`).emit('delivery:driver_assigned', {
        deliveryId: data.deliveryId,
        driverId: data.driverId,
        message: 'A driver has been assigned to your order!',
      });
    });

    socket.on('delivery:rejected', (data: { deliveryId: string; driverId: string }) => {
      // Could re-broadcast to next driver
      console.log(`[Socket] Driver ${data.driverId} rejected delivery ${data.deliveryId}`);
    });

    socket.on('delivery:picked_up', (data: { deliveryId: string; orderId: string }) => {
      io.to(`order:${data.orderId}`).emit('order:status_update', {
        orderId: data.orderId,
        status: 'OUT_FOR_DELIVERY',
        message: 'Your order has been picked up and is on the way!',
        timestamp: new Date().toISOString(),
      });
    });

    // ---- Disconnect ----

    socket.on('disconnect', (reason) => {
      console.log(`[Socket] Client disconnected: ${clientId} (${reason})`);
    });
  });

  // =========================================================
  // HELPER: Broadcast functions (called from API routes)
  // =========================================================

  // These attach to global so Next.js API routes can emit events

  (global as any).socketEmit = {
    newOrder: (restaurantId: string, orderData: any) => {
      io.to(`restaurant:${restaurantId}`).emit('order:new', orderData);
      io.to('admin:global').emit('order:new', orderData);
    },

    orderStatusUpdate: (orderId: string, update: OrderStatusUpdate) => {
      io.to(`order:${orderId}`).emit('order:status_update', update);
    },

    broadcastDelivery: (city: string, broadcast: DeliveryBroadcast) => {
      io.to(`broadcast:${city.toLowerCase()}`).emit('delivery:available', broadcast);
      console.log(`[Socket] Broadcast delivery to drivers in ${city}`);
    },

    deliveryAssigned: (orderId: string, driverInfo: any) => {
      io.to(`order:${orderId}`).emit('delivery:driver_assigned', driverInfo);
    },

    quotationUpdate: (customerId: string, quotationData: any) => {
      // We'd need customer socket rooms — for now emit to admin
      io.to('admin:global').emit('quotation:updated', quotationData);
    },

    newNotification: (userId: string, notification: any) => {
      io.to(`user:${userId}`).emit('notification:new', notification);
    },
  };

  // =========================================================
  // START SERVER
  // =========================================================

  httpServer.listen(port, hostname, () => {
    console.log(`\n🍽️  Foodrest server running on http://${hostname}:${port}`);
    console.log(`   ↳ Next.js (${dev ? 'development' : 'production'}) mode`);
    console.log(`   ↳ Socket.io real-time layer active`);
    console.log(`   ↳ Database: ${process.env.DATABASE_URL?.replace(/\/\/.*@/, '//***@') || 'not set'}\n`);
  });
});
