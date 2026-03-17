export const DEFAULT_SHOP_LOCATION = {
  latitude: 9.9312,
  longitude: 76.2673
};

export const DEFAULT_MAX_DISTANCE_METERS = 100;
export const ATTENDANCE_TIMEZONE = import.meta.env.VITE_ATTENDANCE_TIMEZONE || "Asia/Kolkata";

const EARTH_RADIUS_IN_METERS = 6_371_000;

const toRadians = (degrees) => (degrees * Math.PI) / 180;

export const calculateDistanceInMeters = (lat1, lon1, lat2, lon2) => {
  const deltaLatitude = toRadians(lat2 - lat1);
  const deltaLongitude = toRadians(lon2 - lon1);
  const latitudeValue = Math.sin(deltaLatitude / 2) * Math.sin(deltaLatitude / 2);
  const longitudeValue =
    Math.cos(toRadians(lat1)) *
    Math.cos(toRadians(lat2)) *
    Math.sin(deltaLongitude / 2) *
    Math.sin(deltaLongitude / 2);
  const haversineValue = latitudeValue + longitudeValue;
  const centralAngle =
    2 * Math.atan2(Math.sqrt(haversineValue), Math.sqrt(1 - haversineValue));

  return EARTH_RADIUS_IN_METERS * centralAngle;
};

export const formatCoordinate = (value) =>
  value == null ? "--" : Number(value).toFixed(6);

export const formatDistance = (distanceInMeters) => {
  if (distanceInMeters == null) {
    return "--";
  }

  if (distanceInMeters < 1000) {
    return `${distanceInMeters.toFixed(distanceInMeters < 10 ? 1 : 0)} m`;
  }

  return `${(distanceInMeters / 1000).toFixed(2)} km`;
};

export const formatDateTime = (dateValue) => {
  if (!dateValue) {
    return "--";
  }

  const parsedDate = new Date(dateValue);

  if (Number.isNaN(parsedDate.getTime())) {
    return "--";
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(parsedDate);
};

export const formatTimeOnly = (dateValue) => {
  if (!dateValue) {
    return "--";
  }

  const parsedDate = new Date(dateValue);

  if (Number.isNaN(parsedDate.getTime())) {
    return "--";
  }

  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit"
  }).format(parsedDate);
};

export const formatDateKey = (dateKey) => {
  if (!dateKey) {
    return "--";
  }

  const [year, month, day] = dateKey.split("-").map(Number);

  if (!year || !month || !day) {
    return dateKey;
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeZone: ATTENDANCE_TIMEZONE
  }).format(new Date(year, month - 1, day));
};

export const getAttendanceStatus = (attendance) => {
  if (attendance?.checkOut) {
    return "Checked out";
  }

  if (attendance?.checkIn) {
    return "Checked in";
  }

  return "Not marked";
};
