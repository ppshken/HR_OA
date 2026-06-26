'use client';

import React, { useEffect, useRef, useState } from 'react';

interface AttendanceMapProps {
  branchLat: number;
  branchLng: number;
  branchRadius: number;
  userLat: number;
  userLng: number;
  isSimulated: boolean;
  onUserLocationChange?: (lat: number, lng: number) => void;
}

export default function AttendanceMap({
  branchLat,
  branchLng,
  branchRadius,
  userLat,
  userLng,
  isSimulated,
  onUserLocationChange,
}: AttendanceMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const branchMarkerRef = useRef<any>(null);
  const userMarkerRef = useRef<any>(null);
  const circleRef = useRef<any>(null);
  const [isClient, setIsClient] = useState(false);

  // Distance calculation helper
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371000; // Earth radius in meters
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) *
        Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const distance = calculateDistance(userLat, userLng, branchLat, branchLng);
  const isInside = distance <= branchRadius;

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!isClient || !mapContainerRef.current) return;

    let mapInstance: any;

    const initMap = async () => {
      const L = await import('leaflet');
      // @ts-ignore
      await import('leaflet/dist/leaflet.css');

      // Double initialization safety
      if (mapRef.current) {
        mapRef.current.remove();
      }

      // Initialize map centered between branch and user
      const centerLat = (branchLat + userLat) / 2;
      const centerLng = (branchLng + userLng) / 2;

      if (!mapContainerRef.current) return;
      mapInstance = L.map(mapContainerRef.current).setView([centerLat, centerLng], 15);
      mapRef.current = mapInstance;

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
      }).addTo(mapInstance);

      // Create Custom Icons
      const branchHtml = `
        <div class="flex items-center justify-center w-8 h-8 rounded-full bg-blue-600 text-white shadow-lg border-2 border-white">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/></svg>
        </div>
      `;

      const getUserHtml = (inside: boolean) => `
        <div class="relative flex items-center justify-center w-8 h-8 rounded-full ${inside ? 'bg-emerald-600' : 'bg-rose-600'} text-white shadow-lg border-2 border-white">
          <span class="absolute inline-flex h-full w-full rounded-full ${inside ? 'bg-emerald-400' : 'bg-rose-450'} opacity-75 animate-ping"></span>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
        </div>
      `;

      const branchIcon = L.divIcon({
        html: branchHtml,
        className: '',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const userIcon = L.divIcon({
        html: getUserHtml(isInside),
        className: '',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      // Add branch marker
      const branchMarker = L.marker([branchLat, branchLng], { icon: branchIcon })
        .addTo(mapInstance)
        .bindPopup('<b>ที่ตั้งสำนักงาน</b>')
        .openPopup();
      branchMarkerRef.current = branchMarker;

      // Add branch radius circle
      const circle = L.circle([branchLat, branchLng], {
        color: isInside ? '#10b981' : '#ef4444', // Green if inside, Red if outside
        fillColor: isInside ? '#10b981' : '#ef4444',
        fillOpacity: 0.12,
        radius: branchRadius,
      }).addTo(mapInstance);
      circleRef.current = circle;

      // Add user marker
      const userMarker = L.marker([userLat, userLng], {
        icon: userIcon,
        draggable: isSimulated,
      }).addTo(mapInstance);
      userMarkerRef.current = userMarker;

      // Drag listener for user location simulation
      if (isSimulated && onUserLocationChange) {
        userMarker.on('drag', (e: any) => {
          const position = e.target.getLatLng();
          onUserLocationChange(position.lat, position.lng);
        });
      }

      // Fit map bounds to show both markers nicely
      const group = L.featureGroup([branchMarker, userMarker]);
      mapInstance.fitBounds(group.getBounds().pad(0.2));
    };

    initMap();

    return () => {
      if (mapInstance) {
        mapInstance.remove();
        mapRef.current = null;
      }
    };
  }, [isClient, branchLat, branchLng, branchRadius, isSimulated]);

  // Update map state dynamically when user location changes
  useEffect(() => {
    if (mapRef.current && userMarkerRef.current && circleRef.current) {
      const L = require('leaflet');
      const curDistance = calculateDistance(userLat, userLng, branchLat, branchLng);
      const curInside = curDistance <= branchRadius;

      userMarkerRef.current.setLatLng([userLat, userLng]);

      // Update user marker icon color dynamically
      const userHtml = `
        <div class="relative flex items-center justify-center w-8 h-8 rounded-full ${curInside ? 'bg-emerald-600' : 'bg-rose-600'} text-white shadow-lg border-2 border-white">
          <span class="absolute inline-flex h-full w-full rounded-full ${curInside ? 'bg-emerald-400' : 'bg-rose-450'} opacity-75 animate-ping"></span>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
        </div>
      `;
      userMarkerRef.current.setIcon(
        L.divIcon({
          html: userHtml,
          className: '',
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        })
      );

      // Update circle color dynamically
      circleRef.current.setStyle({
        color: curInside ? '#10b981' : '#ef4444',
        fillColor: curInside ? '#10b981' : '#ef4444',
      });
    }
  }, [userLat, userLng]);

  return (
    <div className="relative w-full h-[320px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm z-10">
      {!isClient && (
        <div className="w-full h-full flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-400 text-xs">
          กำลังเตรียมแผนที่ลงเวลา...
        </div>
      )}
      <div ref={mapContainerRef} className="w-full h-full" />
    </div>
  );
}
