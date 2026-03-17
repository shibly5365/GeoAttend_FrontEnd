import { startTransition, useDeferredValue, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import AttendanceButtons from "../components/AttendanceButtons";
import AttendanceHistory from "../components/AttendanceHistory";
import CameraCapture from "../components/CameraCapture";
import LocationStatus from "../components/LocationStatus";
import { useAuth } from "../context/AuthContext";
import { useShopConfig } from "../context/ShopConfigContext";
import { useLocation } from "../hooks/useLocation";
import {
  extractApiError,
  fetchUserAttendance,
  resetTestShopLocation,
  setTestShopLocation,
  submitAttendance
} from "../services/api";
import {
  formatDateTime,
  formatDistance,
  getAttendanceStatus
} from "../utils/attendance";

const buildMapSource = (location, shopLocation) => {
  if (!location) {
    return `https://maps.google.com/maps?q=${shopLocation.latitude},${shopLocation.longitude}&z=17&output=embed`;
  }

  return `https://maps.google.com/maps?saddr=${location.latitude},${location.longitude}&daddr=${shopLocation.latitude},${shopLocation.longitude}&z=17&output=embed`;
};

const getDeviceAccessHint = () => {
  if (typeof window === "undefined") {
    return "";
  }

  const hostName = window.location.hostname;
  const isLocalhost = ["localhost", "127.0.0.1", "[::1]"].includes(hostName);

  if (!window.isSecureContext && !isLocalhost) {
    return "Camera and GPS permissions are blocked on non-secure pages. If you opened the app with a Wi-Fi IP like http://192.168.x.x:5173, switch to localhost on your computer or use HTTPS on mobile.";
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    return "This browser or device does not support live camera capture for selfies.";
  }

  return "";
};

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const shopLocation = useShopConfig();
  const {
    location,
    loading: locationLoading,
    error: locationError,
    distanceInMeters,
    isWithinRange,
    refreshLocation
  } = useLocation(shopLocation);

  const [history, setHistory] = useState([]);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [attendanceSummary, setAttendanceSummary] = useState({
    totalDays: 0,
    completedDays: 0,
    openDays: 0
  });
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraAction, setCameraAction] = useState("");
  const [submittingAction, setSubmittingAction] = useState("");
  const [updatingTestLocation, setUpdatingTestLocation] = useState(false);

  const deferredHistory = useDeferredValue(history);
  const todayStatus = getAttendanceStatus(todayAttendance);
  const mapSource = buildMapSource(location, shopLocation);
  const deviceAccessHint = getDeviceAccessHint();
  const allowedRadiusInMeters = Number(shopLocation.radiusInMeters || 100);

  const loadAttendanceHistory = async ({ showLoader = true } = {}) => {
    if (!user?.userId) {
      return;
    }

    if (showLoader) {
      setLoadingHistory(true);
    }

    try {
      const { data } = await fetchUserAttendance(user.userId);
      const attendancePayload = data?.data || {};
      const nextHistory = attendancePayload.history || attendancePayload.records || [];

      startTransition(() => {
        setHistory(nextHistory);
        setTodayAttendance(attendancePayload.todayAttendance || null);
        setAttendanceSummary(
          attendancePayload.summary || {
            totalDays: nextHistory.length,
            completedDays: nextHistory.filter((item) => Boolean(item.checkIn && item.checkOut)).length,
            openDays: nextHistory.filter((item) => Boolean(item.checkIn && !item.checkOut)).length
          }
        );
      });
    } catch (error) {
      if (error.response?.status === 401) {
        logout();
        navigate("/login", { replace: true });
        return;
      }

      toast.error(extractApiError(error));
    } finally {
      if (showLoader) {
        setLoadingHistory(false);
      }
    }
  };

  useEffect(() => {
    loadAttendanceHistory();
  }, []);

  const handleUseCurrentLocationAsTestShop = async () => {
    if (!shopLocation.testShopOverrideEnabled) {
      toast.error("Test location override is disabled for this environment.");
      return;
    }

    if (!location) {
      toast.error("Your current GPS location is not ready yet. Please refresh and try again.");
      refreshLocation();
      return;
    }

    setUpdatingTestLocation(true);

    try {
      await setTestShopLocation({
        latitude: location.latitude,
        longitude: location.longitude
      });
      await shopLocation.refreshShopConfig();
      toast.success("Test shop location updated to your current GPS.");
    } catch (error) {
      toast.error(extractApiError(error));
    } finally {
      setUpdatingTestLocation(false);
    }
  };

  const handleResetTestShop = async () => {
    if (!shopLocation.testShopOverrideEnabled) {
      return;
    }

    setUpdatingTestLocation(true);

    try {
      await resetTestShopLocation();
      await shopLocation.refreshShopConfig();
      toast.success("Shop location reset to the assignment coordinates.");
    } catch (error) {
      toast.error(extractApiError(error));
    } finally {
      setUpdatingTestLocation(false);
    }
  };

  const openCameraForAction = (actionType) => {
    if (!location) {
      toast.error("Your current GPS location is not ready yet. Please refresh and try again.");
      refreshLocation();
      return;
    }

    if (!isWithinRange) {
      toast.error("You are not near the shop. Please move closer to mark attendance.");
      return;
    }

    setCameraAction(actionType);
    setCameraOpen(true);
  };

  const closeCamera = () => {
    if (submittingAction) {
      return;
    }

    setCameraOpen(false);
    setCameraAction("");
  };

  const submitAttendanceAction = async (imageBlob) => {
    if (!cameraAction || !location || !user?.userId) {
      toast.error("Attendance could not be submitted because required data is missing.");
      return;
    }

    setSubmittingAction(cameraAction);

    try {
      const formData = new FormData();
      const file = new File([imageBlob], `${cameraAction}-${Date.now()}.jpg`, {
        type: imageBlob.type || "image/jpeg"
      });

      formData.append("user_id", user.userId);
      formData.append("latitude", String(location.latitude));
      formData.append("longitude", String(location.longitude));
      formData.append("timestamp", new Date().toISOString());
      formData.append("image", file);

      const endpoint = cameraAction === "checkin" ? "/attendance/checkin" : "/attendance/checkout";
      const { data } = await submitAttendance(endpoint, formData);

      toast.success(data.message);
      setCameraOpen(false);
      setCameraAction("");
      await loadAttendanceHistory({ showLoader: false });
    } catch (error) {
      toast.error(extractApiError(error));
    } finally {
      setSubmittingAction("");
    }
  };

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="relative overflow-hidden rounded-[32px] bg-ink px-6 py-8 text-white shadow-soft sm:px-8">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(19,179,167,0.42),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(245,158,11,0.26),transparent_24%)]" />
          <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="animate-fade-in-up">
              <p className="text-xs uppercase tracking-[0.3em] text-white/60">Attendance Dashboard</p>
              <h1 className="mt-3 font-display text-4xl text-balance sm:text-5xl">
                Welcome, {user?.name}
              </h1>
              <p className="mt-4 max-w-3xl text-sm leading-7 text-white/75 sm:text-base">
                Track distance in real time, verify your live location, and submit attendance with
                a selfie only when you are near the shop.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 lg:min-w-[420px]">
              <div className="rounded-[24px] border border-white/10 bg-white/8 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-white/55">User ID</p>
                <p className="mt-2 font-semibold text-white">{user?.userId}</p>
              </div>

              <div className="rounded-[24px] border border-white/10 bg-white/8 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-white/55">Today</p>
                <p className="mt-2 font-semibold text-white">{todayStatus}</p>
              </div>

              <button
                className="button-ghost h-full"
                onClick={() => {
                  logout();
                  navigate("/login", { replace: true });
                }}
                type="button"
              >
                Logout
              </button>
            </div>
          </div>
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <LocationStatus
            distanceInMeters={distanceInMeters}
            error={locationError}
            isWithinRange={isWithinRange}
            loading={locationLoading}
            location={location}
            onRefresh={refreshLocation}
            shopLocation={shopLocation}
          />

          <section className="section-shell animate-fade-in-up">
            <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Today's Snapshot</p>
            <h2 className="mt-2 font-display text-3xl text-ink">Attendance summary</h2>

            <div className="mt-6 grid gap-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="data-chip">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Total Days</p>
                  <p className="mt-3 font-display text-3xl text-ink">{attendanceSummary.totalDays}</p>
                </div>

                <div className="data-chip">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Completed</p>
                  <p className="mt-3 font-display text-3xl text-ink">
                    {attendanceSummary.completedDays}
                  </p>
                </div>

                <div className="data-chip">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Open Days</p>
                  <p className="mt-3 font-display text-3xl text-ink">{attendanceSummary.openDays}</p>
                </div>
              </div>

              <div className="data-chip">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Status</p>
                <p className="mt-3 font-display text-3xl text-ink">{todayStatus}</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="data-chip">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Check In</p>
                  <p className="mt-3 font-medium text-slate-900">
                    {formatDateTime(todayAttendance?.checkIn?.time)}
                  </p>
                </div>

                <div className="data-chip">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Check Out</p>
                  <p className="mt-3 font-medium text-slate-900">
                    {formatDateTime(todayAttendance?.checkOut?.time)}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="data-chip">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Live Distance</p>
                  <p className="mt-3 font-semibold text-slate-900">
                    {locationLoading ? "Locating..." : formatDistance(distanceInMeters)}
                  </p>
                </div>

                <div className="data-chip">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Eligibility</p>
                  <p className="mt-3 font-semibold text-slate-900">
                    {isWithinRange
                      ? "Ready to mark attendance"
                      : `Move within ${allowedRadiusInMeters} meters`}
                  </p>
                </div>
              </div>
            </div>
          </section>
        </section>

        {shopLocation.testShopOverrideEnabled ? (
          <section className="section-shell animate-fade-in-up">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Local Testing</p>
                <h2 className="mt-2 font-display text-3xl text-ink">Test a nearby location</h2>
                <p className="mt-3 max-w-3xl text-sm text-slate-600">
                  Use this only for local testing. It temporarily moves the shop destination to
                  your current GPS so you can verify selfie capture and attendance flow while
                  keeping the same {allowedRadiusInMeters}-meter rule.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  className="button-primary"
                  disabled={updatingTestLocation || !location}
                  onClick={handleUseCurrentLocationAsTestShop}
                  type="button"
                >
                  {updatingTestLocation ? "Updating test location..." : "Use My Current Location"}
                </button>

                <button
                  className="button-secondary"
                  disabled={updatingTestLocation || !shopLocation.isTestOverrideActive}
                  onClick={handleResetTestShop}
                  type="button"
                >
                  Reset to Task Location
                </button>
              </div>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div
                className={`data-chip ${
                  shopLocation.isTestOverrideActive
                    ? "border-amber-200 bg-amber-50"
                    : "border-slate-200 bg-slate-50/80"
                }`}
              >
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Current Target</p>
                <p className="mt-3 font-medium text-slate-900">
                  {shopLocation.latitude.toFixed(6)}, {shopLocation.longitude.toFixed(6)}
                </p>
                <p className="mt-2 text-sm text-slate-600">
                  {shopLocation.isTestOverrideActive
                    ? "Test override is active. Attendance now checks distance from your temporary test location."
                    : "Assignment location is active."}
                </p>
              </div>

              <div className="data-chip">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Task Destination</p>
                <p className="mt-3 font-medium text-slate-900">
                  {Number(shopLocation.defaultLocation?.latitude || 9.9312).toFixed(6)},{" "}
                  {Number(shopLocation.defaultLocation?.longitude || 76.2673).toFixed(6)}
                </p>
                <p className="mt-2 text-sm text-slate-600">
                  Reset after testing to restore the original machine-task coordinates.
                </p>
              </div>
            </div>
          </section>
        ) : null}

        <AttendanceButtons
          deviceAccessHint={deviceAccessHint}
          distanceInMeters={distanceInMeters}
          isWithinRange={isWithinRange}
          locationError={locationError}
          locationReady={Boolean(location) && !locationError}
          onCheckIn={() => openCameraForAction("checkin")}
          onCheckOut={() => openCameraForAction("checkout")}
          radiusInMeters={allowedRadiusInMeters}
          submittingAction={submittingAction}
          todayAttendance={todayAttendance}
        />

        <section className="grid gap-6 xl:grid-cols-[1fr_1fr]">
          <section className="section-shell animate-fade-in-up overflow-hidden">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Map Preview</p>
                <h2 className="mt-2 font-display text-3xl text-ink">Shop and route context</h2>
              </div>

              <a
                className="button-secondary"
                href={`https://www.google.com/maps/dir/?api=1&destination=${shopLocation.latitude},${shopLocation.longitude}&travelmode=walking`}
                rel="noreferrer"
                target="_blank"
              >
                Open in Google Maps
              </a>
            </div>

            <div className="mt-6 overflow-hidden rounded-[28px] border border-slate-200 bg-slate-100">
              <iframe
                className="h-[320px] w-full"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                src={mapSource}
                title="Google Maps shop preview"
              />
            </div>

            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-4 text-sm text-slate-600">
              {location
                ? "The map uses your current location as the route start point and the shop as the destination."
                : "Once GPS is available, the map preview will include the route from your current location to the shop."}
            </div>
          </section>

          <section className="section-shell animate-fade-in-up">
            <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Attendance Guardrails</p>
            <h2 className="mt-2 font-display text-3xl text-ink">Validation rules</h2>

            <div className="mt-6 grid gap-4">
              <div className="data-chip">
                <p className="font-semibold text-slate-900">Rule 1</p>
                <p className="mt-2 text-sm text-slate-600">
                  Check-in and check-out are allowed only within {allowedRadiusInMeters} meters of
                  the shop.
                </p>
              </div>

              <div className="data-chip">
                <p className="font-semibold text-slate-900">Rule 2</p>
                <p className="mt-2 text-sm text-slate-600">
                  A live selfie is mandatory for every attendance event and is uploaded with the
                  request using multipart form data.
                </p>
              </div>

              <div className="data-chip">
                <p className="font-semibold text-slate-900">Rule 3</p>
                <p className="mt-2 text-sm text-slate-600">
                  Multiple check-ins on the same day are blocked, and check-out before check-in is
                  rejected by the API.
                </p>
              </div>
            </div>
          </section>
        </section>

        <AttendanceHistory history={deferredHistory} loading={loadingHistory} />
      </div>

      <CameraCapture
        isOpen={cameraOpen}
        loading={Boolean(submittingAction)}
        onCapture={submitAttendanceAction}
        onClose={closeCamera}
        title={cameraAction === "checkout" ? "Capture check-out selfie" : "Capture check-in selfie"}
      />
    </main>
  );
}
