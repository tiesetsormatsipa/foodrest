'use client';

import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default Leaflet marker icons in Next.js
const driverIcon = new L.DivIcon({
  html: `<div style="background:#E05A28;border-radius:50%;width:36px;height:36px;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;font-size:18px;">🏍️</div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 18],
  className: '',
});

const restaurantIcon = new L.DivIcon({
  html: `<div style="background:#1A0E08;border-radius:50%;width:32px;height:32px;border:3px solid #E05A28;display:flex;align-items:center;justify-content:center;font-size:16px;">🍽️</div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
  className: '',
});

const customerIcon = new L.DivIcon({
  html: `<div style="background:#16A34A;border-radius:50%;width:32px;height:32px;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;font-size:16px;">🏠</div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
  className: '',
});

interface DriverLiveMapProps {
  driverLocation?: { lat: number; lng: number } | null;
  pickupLocation?: { lat: number; lng: number } | null;
  dropoffLocation?: { lat: number; lng: number } | null;
  customerLocation?: { lat: number; lng: number } | null;
  restaurantName?: string;
  height?: string;
  showControls?: boolean;
}

// Auto-center map when driver moves
function MapController({ driverLocation }: { driverLocation?: { lat: number; lng: number } | null }) {
  const map = useMap();
  useEffect(() => {
    if (driverLocation) {
      map.setView([driverLocation.lat, driverLocation.lng], map.getZoom(), { animate: true });
    }
  }, [driverLocation, map]);
  return null;
}

// Default center: Johannesburg CBD
const DEFAULT_CENTER: [number, number] = [-26.2041, 28.0473];
const DEFAULT_ZOOM = 13;

export default function DriverLiveMap({
  driverLocation,
  pickupLocation,
  dropoffLocation,
  customerLocation,
  restaurantName,
  height = '280px',
  showControls = false,
}: DriverLiveMapProps) {
  const center: [number, number] = driverLocation
    ? [driverLocation.lat, driverLocation.lng]
    : DEFAULT_CENTER;

  // Build route line between known points
  const routePoints: [number, number][] = [];
  if (driverLocation) routePoints.push([driverLocation.lat, driverLocation.lng]);
  if (pickupLocation) routePoints.push([pickupLocation.lat, pickupLocation.lng]);
  if (dropoffLocation) routePoints.push([dropoffLocation.lat, dropoffLocation.lng]);
  if (customerLocation) routePoints.push([customerLocation.lat, customerLocation.lng]);

  return (
    <div style={{ height }} className="w-full rounded-2xl overflow-hidden relative">
      <MapContainer
        center={center}
        zoom={DEFAULT_ZOOM}
        style={{ height: '100%', width: '100%' }}
        zoomControl={showControls}
        attributionControl={false}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />

        {/* Driver marker */}
        {driverLocation && (
          <Marker position={[driverLocation.lat, driverLocation.lng]} icon={driverIcon}>
            <Popup>📍 You are here</Popup>
          </Marker>
        )}

        {/* Restaurant / pickup marker */}
        {pickupLocation && (
          <Marker position={[pickupLocation.lat, pickupLocation.lng]} icon={restaurantIcon}>
            <Popup>🍽️ {restaurantName || 'Pick up here'}</Popup>
          </Marker>
        )}

        {/* Customer / dropoff marker */}
        {(dropoffLocation || customerLocation) && (
          <Marker
            position={dropoffLocation ? [dropoffLocation.lat, dropoffLocation.lng] : [customerLocation!.lat, customerLocation!.lng]}
            icon={customerIcon}
          >
            <Popup>🏠 Deliver here</Popup>
          </Marker>
        )}

        {/* Route line */}
        {routePoints.length >= 2 && (
          <Polyline
            positions={routePoints}
            pathOptions={{ color: '#E05A28', weight: 4, opacity: 0.7, dashArray: '8, 4' }}
          />
        )}

        <MapController driverLocation={driverLocation} />
      </MapContainer>

      {/* Overlay: no location */}
      {!driverLocation && (
        <div className="absolute inset-0 bg-stone-900/60 flex items-center justify-center rounded-2xl">
          <div className="text-center text-white">
            <div className="text-3xl mb-2">📍</div>
            <p className="text-sm font-medium">Go online to activate GPS tracking</p>
          </div>
        </div>
      )}
    </div>
  );
}
