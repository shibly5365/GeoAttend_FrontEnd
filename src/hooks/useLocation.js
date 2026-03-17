import { useEffect, useState } from "react";

import { calculateDistanceInMeters } from "../utils/attendance";

const GEOLOCATION_OPTIONS = {
  enableHighAccuracy: true,
  timeout: 10000,
  maximumAge: 0
};

const getLocationErrorMessage = (error) => {
  switch (error.code) {
    case 1:
      return "Location access was denied. Please enable GPS permissions and try again.";
    case 2:
      return "Your current location could not be determined. Please retry outdoors or with stronger GPS.";
    case 3:
      return "Location request timed out. Please try again.";
    default:
      return "Unable to read your location.";
  }
};

export const useLocation = (shopLocation) => {
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const updateLocation = (position) => {
    setLocation({
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy
    });
    setLoading(false);
    setError("");
  };

  const updateLocationError = (geoError) => {
    setError(getLocationErrorMessage(geoError));
    setLoading(false);
  };

  const refreshLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by this browser.");
      setLoading(false);
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      updateLocation,
      updateLocationError,
      GEOLOCATION_OPTIONS
    );
  };

  useEffect(() => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by this browser.");
      setLoading(false);
      return undefined;
    }

    refreshLocation();

    const watchId = navigator.geolocation.watchPosition(
      updateLocation,
      updateLocationError,
      GEOLOCATION_OPTIONS
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [shopLocation.latitude, shopLocation.longitude]);

  const distanceInMeters = location
    ? calculateDistanceInMeters(
        location.latitude,
        location.longitude,
        shopLocation.latitude,
        shopLocation.longitude
      )
    : null;

  return {
    location,
    loading,
    error,
    distanceInMeters,
    isWithinRange:
      distanceInMeters != null &&
      Number(distanceInMeters) <= Number(shopLocation.radiusInMeters || 100),
    refreshLocation
  };
};
