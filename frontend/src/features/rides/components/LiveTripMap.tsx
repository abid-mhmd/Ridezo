import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Maximize2, Minus, Plus } from 'lucide-react';
import { useEffect, useRef } from 'react';

import type { LiveDriverLocation } from '../types/active-trip-types';
import type { RideLocation } from '../types/ride.types';
import { toLatLng, type LatLngTuple } from '../utils/trip-telemetry.utils';

interface LiveTripMapProps {
  waypoints: RideLocation[];
  routePolyline: LatLngTuple[];
  liveLocation: LiveDriverLocation | null;
  driverName?: string;
  heightClassName?: string;
  interactive?: boolean;
}

function createPinIcon(color: string, ringColor: string, label: string) {
  return L.divIcon({
    className: 'ridezo-map-pin',
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);">
        <div style="width:14px;height:14px;border-radius:9999px;background:${color};border:3px solid #080b12;box-shadow:0 0 0 4px ${ringColor}, 0 0 14px ${color};"></div>
        <span style="margin-top:6px;white-space:nowrap;border-radius:6px;background:rgba(13,16,28,0.92);border:1px solid rgba(255,255,255,0.12);padding:2px 7px;font-size:10px;font-weight:600;color:#e2e8f0;box-shadow:0 4px 12px rgba(0,0,0,0.5);">
          ${label}
        </span>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function createDriverIcon(
  heading: number | null,
  driverLabel: string,
  speedKmh: number | null,
) {
  const rotation = typeof heading === 'number' ? heading : 0;
  const badgeText =
    speedKmh !== null ? `${driverLabel} · ${speedKmh} km/h` : driverLabel;

  return L.divIcon({
    className: 'ridezo-driver-pin',
    html: `
      <div style="position:relative;display:flex;align-items:center;transform:translate(-16px,-16px);">
        <div style="position:relative;width:32px;height:32px;display:flex;align-items:center;justify-content:center;">
          <span style="position:absolute;inset:-6px;border-radius:9999px;background:rgba(236,72,153,0.28);animation:ping 1.8s cubic-bezier(0,0,0.2,1) infinite;"></span>
          <div style="position:relative;width:30px;height:30px;border-radius:9999px;background:linear-gradient(135deg,#ec4899,#8b5cf6);border:2px solid #ffffff;display:flex;align-items:center;justify-content:center;box-shadow:0 0 18px rgba(236,72,153,0.75);transform:rotate(${rotation}deg);">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2L19 21L12 17L5 21L12 2Z" />
            </svg>
          </div>
        </div>
        <span style="margin-left:8px;white-space:nowrap;border-radius:8px;background:rgba(13,16,28,0.95);border:1px solid rgba(236,72,153,0.45);padding:3px 9px;font-size:11px;font-weight:700;color:#ffffff;box-shadow:0 6px 18px rgba(0,0,0,0.55);">
          ${badgeText}
        </span>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export default function LiveTripMap({
  waypoints,
  routePolyline,
  liveLocation,
  driverName = 'Driver',
  heightClassName = 'h-[430px]',
  interactive = true,
}: LiveTripMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const driverMarkerRef = useRef<L.Marker | null>(null);
  const hasFittedRef = useRef(false);

  // 1. Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter: LatLngTuple =
      waypoints.length > 0 ? toLatLng(waypoints[0]) : [9.9312, 76.2673];

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: 12,
      zoomControl: false,
      attributionControl: false,
      dragging: interactive,
      scrollWheelZoom: interactive,
      doubleClickZoom: interactive,
      touchZoom: interactive,
    });

    L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      {
        subdomains: 'abcd',
        maxZoom: 19,
      },
    ).addTo(map);

    routeLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      routeLayerRef.current = null;
      driverMarkerRef.current = null;
      hasFittedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Render route polyline & waypoint markers whenever route/waypoints change
  useEffect(() => {
    const map = mapRef.current;
    const group = routeLayerRef.current;
    if (!map || !group) return;

    group.clearLayers();

    const pathPoints =
      routePolyline.length >= 2 ? routePolyline : waypoints.map(toLatLng);

    if (pathPoints.length >= 2) {
      // Soft outer glow
      L.polyline(pathPoints, {
        color: '#c084fc',
        weight: 8,
        opacity: 0.22,
        lineJoin: 'round',
        lineCap: 'round',
      }).addTo(group);

      // Crisp inner corridor line
      L.polyline(pathPoints, {
        color: '#ec4899',
        weight: 3.5,
        opacity: 0.95,
        lineJoin: 'round',
        lineCap: 'round',
      }).addTo(group);
    }

    waypoints.forEach((wp, idx) => {
      const isOrigin = idx === 0;
      const isDestination = idx === waypoints.length - 1;
      const shortName = escapeHtml(wp.name.split(',')[0]);

      const color = isOrigin
        ? '#a855f7'
        : isDestination
          ? '#10b981'
          : '#94a3b8';
      const ringColor = isOrigin
        ? 'rgba(168,85,247,0.3)'
        : isDestination
          ? 'rgba(16,185,129,0.3)'
          : 'rgba(148,163,184,0.25)';

      const prefix = isOrigin ? 'Pickup: ' : isDestination ? 'Drop-off: ' : '';

      L.marker(toLatLng(wp), {
        icon: createPinIcon(color, ringColor, `${prefix}${shortName}`),
        interactive: false,
      }).addTo(group);
    });

    if (!hasFittedRef.current && pathPoints.length >= 2) {
      map.fitBounds(L.latLngBounds(pathPoints), { padding: [56, 56] });
      hasFittedRef.current = true;
    }
  }, [waypoints, routePolyline]);

  // 3. Update live driver marker smoothly whenever GPS updates arrive
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!liveLocation) {
      if (driverMarkerRef.current) {
        driverMarkerRef.current.remove();
        driverMarkerRef.current = null;
      }
      return;
    }

    const pos: LatLngTuple = [liveLocation.lat, liveLocation.lng];
    const icon = createDriverIcon(
      liveLocation.heading,
      escapeHtml(driverName),
      liveLocation.speedKmh,
    );

    if (!driverMarkerRef.current) {
      driverMarkerRef.current = L.marker(pos, {
        icon,
        zIndexOffset: 1000,
      }).addTo(map);
    } else {
      driverMarkerRef.current.setLatLng(pos);
      driverMarkerRef.current.setIcon(icon);
    }
  }, [liveLocation, driverName]);

  const handleRecenterDriver = () => {
    const map = mapRef.current;
    if (!map) return;
    if (liveLocation) {
      map.setView([liveLocation.lat, liveLocation.lng], 15, { animate: true });
    } else if (waypoints.length > 0) {
      map.setView(toLatLng(waypoints[0]), 13, { animate: true });
    }
  };

  const handleFitRoute = () => {
    const map = mapRef.current;
    if (!map) return;
    const points =
      routePolyline.length >= 2 ? routePolyline : waypoints.map(toLatLng);
    if (points.length >= 2) {
      map.fitBounds(L.latLngBounds(points), { padding: [56, 56] });
    }
  };

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-[#252e3e] bg-[#080b12] ${heightClassName}`}
    >
      <div ref={containerRef} className="h-full w-full z-0" />

      {interactive && (
        <div className="absolute bottom-4 right-4 z-[400] flex flex-col gap-2">
          <button
            type="button"
            title="Center on driver"
            onClick={handleRecenterDriver}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-fuchsia-500/40 bg-[#121628]/90 text-fuchsia-300 shadow-lg backdrop-blur transition hover:bg-fuchsia-500/20"
          >
            <Crosshair size={16} />
          </button>
          <button
            type="button"
            title="Zoom in"
            onClick={() => mapRef.current?.zoomIn()}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-[#121628]/90 text-slate-200 shadow-lg backdrop-blur transition hover:bg-white/10"
          >
            <Plus size={16} />
          </button>
          <button
            type="button"
            title="Zoom out"
            onClick={() => mapRef.current?.zoomOut()}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-[#121628]/90 text-slate-200 shadow-lg backdrop-blur transition hover:bg-white/10"
          >
            <Minus size={16} />
          </button>
          <button
            type="button"
            title="Fit full route"
            onClick={handleFitRoute}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-[#121628]/90 text-slate-200 shadow-lg backdrop-blur transition hover:bg-white/10"
          >
            <Maximize2 size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
