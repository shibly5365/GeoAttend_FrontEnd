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

const mapPositionToLocation = (position) => ({
  latitude: position.coords.latitude,
  longitude: position.coords.longitude,
  accuracy: position.coords.accuracy
});

const getResolvedLocationErrorMessage = (error) => {
  if (typeof error?.code === "number") {
    return getLocationErrorMessage(error);
  }

  return error?.message || "Unable to read your location.";
};

export const requestCurrentLocation = () =>
  new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Geolocation is not supported by this browser."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve(mapPositionToLocation(position));
      },
      (error) => {
        reject(new Error(getLocationErrorMessage(error)));
      },
      GEOLOCATION_OPTIONS
    );
  });

export const useLocation = (shopLocation) => {
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const updateLocation = (nextLocation) => {
    setLocation(nextLocation);
    setLoading(false);
    setError("");
  };

  const updateLocationError = (geoError) => {
    setError(getResolvedLocationErrorMessage(geoError));
    setLoading(false);
  };

  const refreshLocation = () => {
    setLoading(true);
    requestCurrentLocation().then(updateLocation).catch(updateLocationError);
  };

  useEffect(() => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by this browser.");
      setLoading(false);
      return undefined;
    }

    refreshLocation();

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        updateLocation(mapPositionToLocation(position));
      },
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
