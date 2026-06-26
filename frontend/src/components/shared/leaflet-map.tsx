'use client';

import React, { useEffect, useRef, useState } from 'react';

interface LeafletMapProps {
  lat: number;
  lng: number;
  radius: number;
  isEditable?: boolean;
  onLocationChange?: (lat: number, lng: number) => void;
}

export default function LeafletMap({
  lat,
  lng,
  radius,
  isEditable = false,
  onLocationChange,
}: LeafletMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const circleRef = useRef<any>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!isClient || !mapContainerRef.current) return;

    let mapInstance: any;

    const initMap = async () => {
      // Dynamically load leaflet and styles on client side only to avoid SSR issues
      const L = await import('leaflet');
      // @ts-ignore
      await import('leaflet/dist/leaflet.css');

      // Resolve Leaflet default marker icons relative path issue with Next.js/Webpack
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
      });

      // Avoid double initialization
      if (mapRef.current) {
        mapRef.current.remove();
      }

      const initialLat = lat || 13.7563;
      const initialLng = lng || 100.5018;

      if (!mapContainerRef.current) return;
      mapInstance = L.map(mapContainerRef.current).setView([initialLat, initialLng], 16);
      mapRef.current = mapInstance;

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
      }).addTo(mapInstance);

      // Create Radius circle
      const circle = L.circle([initialLat, initialLng], {
        color: '#3b82f6', // Tailwind blue-500
        fillColor: '#3b82f6',
        fillOpacity: 0.15,
        radius: radius || 200,
      }).addTo(mapInstance);
      circleRef.current = circle;

      // Create Marker
      const marker = L.marker([initialLat, initialLng], {
        draggable: isEditable,
      }).addTo(mapInstance);
      markerRef.current = marker;

      if (isEditable && onLocationChange) {
        // Dragging marker updates coordinate fields
        marker.on('dragend', () => {
          const position = marker.getLatLng();
          onLocationChange(position.lat, position.lng);
          circle.setLatLng(position);
        });

        // Clicking map moves marker and updates coordinates
        mapInstance.on('click', (e: any) => {
          const { lat, lng } = e.latlng;
          marker.setLatLng([lat, lng]);
          circle.setLatLng([lat, lng]);
          onLocationChange(lat, lng);
        });
      }
    };

    initMap();

    return () => {
      if (mapInstance) {
        mapInstance.remove();
        mapRef.current = null;
      }
    };
  }, [isClient]);

  // Update marker and circle position if lat/lng props change (without recreating map)
  useEffect(() => {
    if (mapRef.current && markerRef.current && circleRef.current) {
      const newLat = lat || 13.7563;
      const newLng = lng || 100.5018;

      markerRef.current.setLatLng([newLat, newLng]);
      circleRef.current.setLatLng([newLat, newLng]);
      mapRef.current.panTo([newLat, newLng]);
    }
  }, [lat, lng]);

  // Update circle radius dynamically when radius prop changes
  useEffect(() => {
    if (circleRef.current) {
      circleRef.current.setRadius(radius || 200);
    }
  }, [radius]);

  return (
    <div className="relative w-full h-[300px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-inner z-10">
      {!isClient && (
        <div className="w-full h-full flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-400 text-xs">
          กำลังเตรียมแผนที่...
        </div>
      )}
      <div ref={mapContainerRef} className="w-full h-full" />
    </div>
  );
}
