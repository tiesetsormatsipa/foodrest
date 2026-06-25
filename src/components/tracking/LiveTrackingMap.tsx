'use client';

import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const DRIVER_ICON = new L.DivIcon({
  html: `<div style="background:#E05A28;border-radius:50%;width:40px;height:40px;border:3px solid white;box-shadow:0 4px 12px rgba(224,90,40,0.4);display:flex;align-items:center;justify-content:center;font-size:20px;transition:all 0.3s;">🏍️</div>`,
  iconSize: [40, 40], iconAnchor: [20, 20], className: '',
});

const RESTAURANT_ICON = new L.DivIcon({
  html: `<div style="background:#1A0E08;border-radius:50%;width:36px;height:36px;border:3px solid #E05A28;display:flex;align-items:center;justify-content:center;font-size:18px;">🍽️</div>`,
  iconSize: [36, 36], iconAnchor: [18, 18], className: '',
});

const CUSTOMER_ICON = new L.DivIcon({
  html: `<div style="background:#16A34A;border-radius:50%;width:36px;height:36px;border:3px solid white;box-shadow:0 2px 8px rgba(22,163,74,0.4);display:flex;align-items:center;justify-content:center;font-size:18px;">📍</div>`,
  iconSize: [36, 36], iconAnchor: [18, 18], className: '',
});

function FitBounds({ positions }: { positions: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (positions.length >= 2) {
      const bounds = L.latLngBounds(positions);
      map.fitBounds(bounds, { padding: [40, 40], animate: true });
    } else if (positions.length === 1) {
      map.setView(positions[0], 15, { animate: true });
    }
  }, [positions, map]);
  return null;
}

interface LiveTrackingMapProps {
  driverLocation?: { lat: number; lng: number } | null;
  restaurantLocation?: { lat: number; lng: number } | null;
  customerAddress?: string | null;
  restaurantName?: string;
  height?: string;
}

const DEFAULT_CENTER: [number, number] = [-26.2041, 28.0473];

export default function LiveTrackingMap({
  driverLocation,
  restaurantLocation,
  restaurantName,
  height = '100%',
}: LiveTrackingMapProps) {
  const allPoints: [number, number][] = [];
  if (driverLocation) allPoints.push([driverLocation.lat, driverLocation.lng]);
  if (restaurantLocation) allPoints.push([restaurantLocation.lat, restaurantLocation.lng]);

  const center: [number, number] = allPoints[0] || DEFAULT_CENTER;

  return (
    <div style={{ height, width: '100%' }}>
      <MapContainer center={center} zoom={14} style={{ height: '100%', width: '100%' }} zoomControl={false} attributionControl={false}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

        {driverLocation && (
          <Marker position={[driverLocation.lat, driverLocation.lng]} icon={DRIVER_ICON}>
            <Popup>🏍️ Your driver</Popup>
          </Marker>
        )}

        {restaurantLocation && (
          <Marker position={[restaurantLocation.lat, restaurantLocation.lng]} icon={RESTAURANT_ICON}>
            <Popup>🍽️ {restaurantName || 'Restaurant'}</Popup>
          </Marker>
        )}

        {driverLocation && restaurantLocation && (
          <Polyline
            positions={[[driverLocation.lat, driverLocation.lng], [restaurantLocation.lat, restaurantLocation.lng]]}
            pathOptions={{ color: '#E05A28', weight: 4, opacity: 0.8, dashArray: '10 6' }}
          />
        )}

        {allPoints.length > 0 && <FitBounds positions={allPoints} />}
      </MapContainer>
    </div>
  );
}
