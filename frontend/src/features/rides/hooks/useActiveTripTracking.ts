import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { REALTIME_EVENTS } from '../../../common/constants/realtime.constants';
import { useRealtime } from '../../../context/realtime-context';
import {
  completeRideTrip,
  fetchRoadPolyline,
  getActiveTrip,
  startRideTrip,
} from '../api/active-trip.api';
import type {
  ActiveTripSnapshot,
  LiveDriverLocation,
  RideStatusUpdateEvent,
} from '../types/active-trip-types';
import {
  buildWaypoints,
  calculateBearingDeg,
  computeTripTelemetry,
  type LatLngTuple,
} from '../utils/trip-telemetry.utils';

export function useActiveTripTracking(rideId: string | undefined) {
  const { socket, isConnected, joinRoom, leaveRoom } = useRealtime();

  const [snapshot, setSnapshot] = useState<ActiveTripSnapshot | null>(null);
  const [liveLocation, setLiveLocation] = useState<LiveDriverLocation | null>(
    null,
  );
  const [routePolyline, setRoutePolyline] = useState<LatLngTuple[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Driver broadcast controls
  const [isSharingGps, setIsSharingGps] = useState(false);
  const [isSimulatingDrive, setIsSimulatingDrive] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const watchIdRef = useRef<number | null>(null);
  const simTimerRef = useRef<number | null>(null);
  const simIndexRef = useRef<number>(0);

  const stopGpsWatch = useCallback(() => {
    if (watchIdRef.current !== null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsSharingGps(false);
  }, []);

  const stopSimulator = useCallback(() => {
    if (simTimerRef.current !== null) {
      window.clearInterval(simTimerRef.current);
      simTimerRef.current = null;
    }
    setIsSimulatingDrive(false);
  }, []);

  // 1. Load active trip snapshot from REST
  useEffect(() => {
    if (!rideId) return;
    let isCancelled = false;

    const load = async () => {
      try {
        const data = await getActiveTrip(rideId);
        if (isCancelled) return;
        setSnapshot(data);
        setLiveLocation(
          data.liveLocation ?? data.ride.lastKnownLocation ?? null,
        );
        setError(null);
      } catch (err) {
        if (isCancelled) return;
        setError(
          err instanceof Error ? err.message : 'Unable to load active trip.',
        );
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    void load();
    return () => {
      isCancelled = true;
    };
  }, [rideId]);

  // 2. Fetch OSRM driving polyline once ride origin/stops/destination are loaded
  const origin = snapshot?.ride.origin;
  const stops = snapshot?.ride.stops;
  const destination = snapshot?.ride.destination;

  const waypoints = useMemo(() => {
    if (!origin || !destination) return [];
    return buildWaypoints(origin, stops ?? [], destination);
  }, [origin, stops, destination]);

  useEffect(() => {
    if (waypoints.length < 2) return;
    const controller = new AbortController();

    void fetchRoadPolyline(waypoints, controller.signal).then((coords) => {
      if (!controller.signal.aborted) {
        setRoutePolyline(coords);
      }
    });

    return () => controller.abort();
  }, [waypoints]);

  // 3. Join Socket.IO room "ride:{rideId}" & listen for live GPS + status updates
  const hasSnapshot = Boolean(snapshot);

  useEffect(() => {
    if (!socket || !isConnected || !rideId || !hasSnapshot) return;

    void joinRoom('ride', rideId);

    const handleLocationUpdate = (payload: LiveDriverLocation) => {
      if (payload.rideId && payload.rideId !== rideId) return;
      setLiveLocation(payload);
    };

    const handleStatusUpdate = (payload: RideStatusUpdateEvent) => {
      if (payload.rideId !== rideId) return;
      setSnapshot((prev) =>
        prev
          ? {
              ...prev,
              ride: {
                ...prev.ride,
                status: payload.status,
                startedAt: payload.startedAt ?? prev.ride.startedAt,
                completedAt: payload.completedAt ?? prev.ride.completedAt,
              },
            }
          : prev,
      );

      if (payload.status === 'completed' || payload.status === 'cancelled') {
        stopGpsWatch();
        stopSimulator();
      }
    };

    socket.on(REALTIME_EVENTS.RIDE_LOCATION_UPDATE, handleLocationUpdate);
    socket.on(REALTIME_EVENTS.RIDE_STATUS_UPDATE, handleStatusUpdate);

    return () => {
      socket.off(REALTIME_EVENTS.RIDE_LOCATION_UPDATE, handleLocationUpdate);
      socket.off(REALTIME_EVENTS.RIDE_STATUS_UPDATE, handleStatusUpdate);
      leaveRoom('ride', rideId);
    };
  }, [
    socket,
    isConnected,
    rideId,
    hasSnapshot,
    joinRoom,
    leaveRoom,
    stopGpsWatch,
    stopSimulator,
  ]);

  // Cleanup geolocation & simulator on unmount
  useEffect(() => {
    return () => {
      stopGpsWatch();
      stopSimulator();
    };
  }, [stopGpsWatch, stopSimulator]);

  const emitLocation = useCallback(
    (point: {
      lat: number;
      lng: number;
      speedKmh?: number | null;
      heading?: number | null;
      accuracy?: number | null;
    }) => {
      if (!socket || !rideId) return;
      const nowIso = new Date().toISOString();
      const payload: LiveDriverLocation = {
        rideId,
        lat: point.lat,
        lng: point.lng,
        speedKmh: point.speedKmh ?? null,
        heading: point.heading ?? null,
        accuracy: point.accuracy ?? null,
        updatedAt: nowIso,
      };
      setLiveLocation(payload);
      socket.emit(REALTIME_EVENTS.RIDE_LOCATION_UPDATE, payload);
    },
    [socket, rideId],
  );

  const toggleRealGps = useCallback(() => {
    if (isSharingGps) {
      stopGpsWatch();
      return;
    }

    if (!('geolocation' in navigator)) {
      setGpsError('Browser geolocation is not supported on this device.');
      return;
    }

    stopSimulator();
    setGpsError(null);
    setIsSharingGps(true);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const speedMs = position.coords.speed;
        const speedKmh =
          typeof speedMs === 'number' && !Number.isNaN(speedMs) && speedMs >= 0
            ? Math.round(speedMs * 3.6)
            : null;

        emitLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          speedKmh,
          heading:
            typeof position.coords.heading === 'number' &&
            !Number.isNaN(position.coords.heading)
              ? Math.round(position.coords.heading)
              : null,
          accuracy: Math.round(position.coords.accuracy),
        });
      },
      (geoErr) => {
        setGpsError(geoErr.message || 'Location permission denied.');
        stopGpsWatch();
      },
      {
        enableHighAccuracy: true,
        maximumAge: 2000,
        timeout: 10000,
      },
    );
  }, [isSharingGps, stopGpsWatch, stopSimulator, emitLocation]);

  const toggleSimulateDrive = useCallback(() => {
    if (isSimulatingDrive) {
      stopSimulator();
      return;
    }

    if (routePolyline.length < 2) {
      setGpsError('Route geometry is still loading. Try again in a moment.');
      return;
    }

    stopGpsWatch();
    setGpsError(null);
    setIsSimulatingDrive(true);

    // Sample ~45 smooth points along the road polyline
    const step = Math.max(1, Math.floor(routePolyline.length / 45));
    const sampled: LatLngTuple[] = [];
    for (let i = 0; i < routePolyline.length; i += step) {
      sampled.push(routePolyline[i]);
    }
    const lastPoint = routePolyline[routePolyline.length - 1];
    if (sampled[sampled.length - 1] !== lastPoint) {
      sampled.push(lastPoint);
    }

    simIndexRef.current = 0;

    const pushTick = () => {
      const idx = simIndexRef.current;
      const current = sampled[idx];
      const next = sampled[Math.min(idx + 1, sampled.length - 1)];
      const heading =
        idx < sampled.length - 1 ? calculateBearingDeg(current, next) : 0;

      emitLocation({
        lat: current[0],
        lng: current[1],
        speedKmh: idx < sampled.length - 1 ? 48 + (idx % 12) : 0,
        heading,
        accuracy: 5,
      });

      if (idx >= sampled.length - 1) {
        stopSimulator();
        return;
      }
      simIndexRef.current = idx + 1;
    };

    pushTick();
    simTimerRef.current = window.setInterval(pushTick, 1500);
  }, [
    isSimulatingDrive,
    routePolyline,
    stopGpsWatch,
    stopSimulator,
    emitLocation,
  ]);

  const handleStartTrip = useCallback(async () => {
    if (!rideId || isUpdatingStatus) return;
    setIsUpdatingStatus(true);
    setError(null);
    try {
      const updated = await startRideTrip(rideId);
      setSnapshot((prev) => (prev ? { ...prev, ride: updated } : prev));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start trip.');
    } finally {
      setIsUpdatingStatus(false);
    }
  }, [rideId, isUpdatingStatus]);

  const handleCompleteTrip = useCallback(async () => {
    if (!rideId || isUpdatingStatus) return;
    setIsUpdatingStatus(true);
    setError(null);
    try {
      const updated = await completeRideTrip(rideId);
      stopGpsWatch();
      stopSimulator();
      setSnapshot((prev) => (prev ? { ...prev, ride: updated } : prev));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to complete trip.');
    } finally {
      setIsUpdatingStatus(false);
    }
  }, [rideId, isUpdatingStatus, stopGpsWatch, stopSimulator]);

  const telemetry = useMemo(() => {
    if (!snapshot) return null;
    return computeTripTelemetry(
      snapshot.ride.origin,
      snapshot.ride.destination,
      liveLocation,
      snapshot.ride.status,
    );
  }, [snapshot, liveLocation]);

  return {
    snapshot,
    liveLocation,
    routePolyline,
    waypoints,
    telemetry,
    isLoading,
    error,
    gpsError,
    isConnected,
    isUpdatingStatus,
    isSharingGps,
    isSimulatingDrive,
    handleStartTrip,
    handleCompleteTrip,
    toggleRealGps,
    toggleSimulateDrive,
  };
}
