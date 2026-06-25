// Helper to emit socket events from Next.js API routes
// The global socket IO instance is set by server.ts

type SocketEmitInterface = {
  newOrder: (restaurantId: string, orderData: any) => void;
  orderStatusUpdate: (orderId: string, update: any) => void;
  broadcastDelivery: (city: string, broadcast: any) => void;
  deliveryAssigned: (orderId: string, driverInfo: any) => void;
  quotationUpdate: (customerId: string, data: any) => void;
  newNotification: (userId: string, notification: any) => void;
};

function getSocketEmit(): SocketEmitInterface | null {
  if (typeof global !== 'undefined' && (global as any).__socketIO) {
    return (global as any).socketEmit as SocketEmitInterface;
  }
  return null;
}

// Safe emit — gracefully no-ops if socket server isn't running (e.g. during build)
export const socketEmit = {
  newOrder: (restaurantId: string, orderData: any) => {
    getSocketEmit()?.newOrder(restaurantId, orderData);
  },
  orderStatusUpdate: (orderId: string, update: any) => {
    getSocketEmit()?.orderStatusUpdate(orderId, update);
  },
  broadcastDelivery: (city: string, broadcast: any) => {
    getSocketEmit()?.broadcastDelivery(city, broadcast);
  },
  deliveryAssigned: (orderId: string, driverInfo: any) => {
    getSocketEmit()?.deliveryAssigned(orderId, driverInfo);
  },
  quotationUpdate: (customerId: string, data: any) => {
    getSocketEmit()?.quotationUpdate(customerId, data);
  },
  newNotification: (userId: string, notification: any) => {
    getSocketEmit()?.newNotification(userId, notification);
  },
};
