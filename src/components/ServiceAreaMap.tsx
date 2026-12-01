import { useEffect, useRef, useState } from 'react';
import L, { type Circle, type Map as LeafletMap, type Marker } from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface ServiceAreaMapProps {
  latitude: number | null;
  longitude: number | null;
  radiusKm: number;
  onLocationChange: (latitude: number, longitude: number) => void;
}

const INDIA_CENTRE: L.LatLngExpression = [22.9734, 78.6569];

const centreIcon = L.divIcon({
  className: 'service-area-centre-icon',
  html: '<span></span>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

function hasCoordinates(
  latitude: number | null,
  longitude: number | null,
): latitude is number {
  return (
    latitude !== null &&
    longitude !== null &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

export default function ServiceAreaMap({
  latitude,
  longitude,
  radiusKm,
  onLocationChange,
}: ServiceAreaMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const circleRef = useRef<Circle | null>(null);
  const radiusRef = useRef(radiusKm);
  const onLocationChangeRef = useRef(onLocationChange);
  const initialLatitudeRef = useRef(latitude);
  const initialLongitudeRef = useRef(longitude);
  const placePointRef = useRef<
    (latitude: number, longitude: number, emitChange: boolean) => void
  >(() => undefined);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialLatitude = initialLatitudeRef.current;
    const initialLongitude = initialLongitudeRef.current;
    const hasInitialPoint = hasCoordinates(
      initialLatitude,
      initialLongitude,
    );
    const initialPoint: L.LatLngExpression = hasInitialPoint
      ? [initialLatitude, initialLongitude as number]
      : INDIA_CENTRE;
    const map = L.map(containerRef.current, {
      zoomControl: true,
      scrollWheelZoom: true,
    }).setView(initialPoint, hasInitialPoint ? 12 : 5);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    const placePoint = (
      nextLatitude: number,
      nextLongitude: number,
      emitChange: boolean,
    ) => {
      const point = L.latLng(nextLatitude, nextLongitude);

      if (!markerRef.current) {
        const marker = L.marker(point, {
          draggable: true,
          icon: centreIcon,
          title: 'Service-area centre',
        }).addTo(map);

        marker.on('dragend', () => {
          const dragged = marker.getLatLng();
          placePoint(dragged.lat, dragged.lng, true);
        });
        markerRef.current = marker;
      } else {
        markerRef.current.setLatLng(point);
      }

      if (!circleRef.current) {
        circleRef.current = L.circle(point, {
          radius: Math.max(radiusRef.current, 0) * 1000,
          color: '#d97706',
          weight: 2,
          fillColor: '#fbbf24',
          fillOpacity: 0.18,
        }).addTo(map);
      } else {
        circleRef.current
          .setLatLng(point)
          .setRadius(Math.max(radiusRef.current, 0) * 1000);
      }

      if (emitChange) {
        onLocationChangeRef.current(nextLatitude, nextLongitude);
      }
    };

    placePointRef.current = placePoint;
    map.on('click', (event) => {
      placePoint(event.latlng.lat, event.latlng.lng, true);
    });

    if (hasInitialPoint) {
      placePoint(initialLatitude, initialLongitude as number, false);
    }

    mapRef.current = map;
    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 0);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      circleRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!hasCoordinates(latitude, longitude)) return;
    placePointRef.current(latitude, longitude as number, false);
  }, [latitude, longitude]);

  useEffect(() => {
    onLocationChangeRef.current = onLocationChange;
  }, [onLocationChange]);

  useEffect(() => {
    radiusRef.current = radiusKm;
    circleRef.current?.setRadius(Math.max(radiusKm, 0) * 1000);
  }, [radiusKm]);

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Location access is not supported by this browser.');
      return;
    }

    setLocating(true);
    setLocationError('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextLatitude = position.coords.latitude;
        const nextLongitude = position.coords.longitude;
        placePointRef.current(nextLatitude, nextLongitude, true);
        mapRef.current?.setView([nextLatitude, nextLongitude], 13);
        setLocating(false);
      },
      () => {
        setLocationError(
          'Could not access your location. Allow location permission or click the map.',
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
      <div className="flex flex-col gap-3 border-b border-gray-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-gray-900">Coverage map</p>
          <p className="text-sm text-gray-500">
            Click the map or drag the marker to set the centre.
          </p>
        </div>
        <button
          type="button"
          onClick={useCurrentLocation}
          disabled={locating}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          {locating ? 'Finding location...' : 'Use my location'}
        </button>
      </div>
      {locationError && (
        <p className="border-b border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {locationError}
        </p>
      )}
      <div ref={containerRef} className="h-[420px] w-full" />
      <div className="border-t border-gray-200 bg-white px-4 py-2 text-sm text-gray-500">
        The amber circle shows the current {Number.isFinite(radiusKm) ? radiusKm : 0} km service radius.
      </div>
    </div>
  );
}
