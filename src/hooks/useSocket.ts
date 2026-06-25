'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

let globalSocket: Socket | null = null;

function getSocket(): Socket {
  if (!globalSocket || !globalSocket.connected) {
    globalSocket = io(
      typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3500',
      {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 10,
      }
    );
  }
  return globalSocket;
}

// ===== Generic socket hook =====

export function useSocket() {
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const socket = getSocket();
    socketRef.current = socket;

    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    setIsConnected(socket.connected);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, []);

  const emit = useCallback((event: string, data?: any) => {
    socketRef.current?.emit(event, data);
  }, []);

  const on = useCallback((event: string, handler: (data: any) => void) => {
    socketRef.current?.on(event, handler);
    return () => socketRef.current?.off(event, handler);
  }, []);

  return { socket: socketRef.current, isConnected, emit, on };
}

// ===== Order tracking hook (customer) =====

export function useOrderTracking(orderId: string | null) {
  const [status, setStatus] = useState<string | null>(null);
  const [driverLocation, setDriverLocation] = useState<{ lat: number; lng: number; heading?: number } | null>(null);
  const [driverAssigned, setDriverAssigned] = useState<any>(null);
  const [lastMessage, setLastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!orderId) return;
    const socket = getSocket();

    socket.emit('subscribe:order', orderId);

    const handleStatusUpdate = (data: any) => {
      setStatus(data.status);
      setLastMessage(data.message || null);
    };

    const handleDriverLocation = (data: any) => {
      if (data.orderId === orderId) {
        setDriverLocation({ lat: data.lat, lng: data.lng, heading: data.heading });
      }
    };

    const handleDriverAssigned = (data: any) => {
      setDriverAssigned(data);
      setLastMessage('Your driver is on the way to the restaurant!');
    };

    socket.on('order:status_update', handleStatusUpdate);
    socket.on('driver:location', handleDriverLocation);
    socket.on('delivery:driver_assigned', handleDriverAssigned);

    return () => {
      socket.off('order:status_update', handleStatusUpdate);
      socket.off('driver:location', handleDriverLocation);
      socket.off('delivery:driver_assigned', handleDriverAssigned);
    };
  }, [orderId]);

  return { status, driverLocation, driverAssigned, lastMessage };
}

// ===== Restaurant order hook (vendor/staff) =====

export function useRestaurantOrders(restaurantId: string | null) {
  const [newOrder, setNewOrder] = useState<any>(null);
  const [orderUpdate, setOrderUpdate] = useState<any>(null);

  useEffect(() => {
    if (!restaurantId) return;
    const socket = getSocket();
    socket.emit('subscribe:restaurant', restaurantId);

    const handleNewOrder = (order: any) => setNewOrder(order);
    const handleUpdate = (update: any) => setOrderUpdate(update);

    socket.on('order:new', handleNewOrder);
    socket.on('order:status_update', handleUpdate);

    return () => {
      socket.off('order:new', handleNewOrder);
      socket.off('order:status_update', handleUpdate);
    };
  }, [restaurantId]);

  return { newOrder, orderUpdate };
}

// ===== Driver delivery hook =====

export function useDriverDeliveries(driverId: string | null, city: string | null) {
  const [availableDelivery, setAvailableDelivery] = useState<any>(null);
  const [currentDeliveryUpdate, setCurrentDeliveryUpdate] = useState<any>(null);

  useEffect(() => {
    if (!driverId || !city) return;
    const socket = getSocket();

    socket.emit('driver:online', { driverId, city, lat: 0, lng: 0 });

    const handleAvailable = (delivery: any) => {
      // Don't show a delivery this driver already rejected
      if (delivery.excludeDriverIds?.includes(driverId)) return;
      setAvailableDelivery(delivery);
    };
    const handleUpdate = (update: any) => setCurrentDeliveryUpdate(update);

    socket.on('delivery:available', handleAvailable);
    socket.on('delivery:update', handleUpdate);

    return () => {
      socket.emit('driver:offline');
      socket.off('delivery:available', handleAvailable);
      socket.off('delivery:update', handleUpdate);
    };
  }, [driverId, city]);

  const sendLocation = useCallback((lat: number, lng: number, orderId?: string, heading?: number) => {
    const socket = getSocket();
    socket.emit('driver:location_update', {
      driverId,
      orderId,
      lat,
      lng,
      heading,
      timestamp: new Date().toISOString(),
    });
  }, [driverId]);

  const acceptDelivery = useCallback((deliveryId: string, orderId: string) => {
    const socket = getSocket();
    socket.emit('delivery:accepted', { deliveryId, driverId, orderId });
    setAvailableDelivery(null);
  }, [driverId]);

  // Rejection now also clears local state immediately; the actual persistence
  // and re-broadcast to other drivers happens via the API call in the dashboard
  // (PATCH /api/driver/deliveries/:id with action=reject), not here.
  const rejectDelivery = useCallback((deliveryId: string) => {
    const socket = getSocket();
    socket.emit('delivery:rejected', { deliveryId, driverId });
    setAvailableDelivery(null);
  }, [driverId]);

  return { availableDelivery, currentDeliveryUpdate, sendLocation, acceptDelivery, rejectDelivery };
}
