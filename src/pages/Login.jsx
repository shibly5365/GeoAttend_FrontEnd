import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import { useAuth } from "../context/AuthContext";
import { useShopConfig } from "../context/ShopConfigContext";
import { requestCurrentLocation } from "../hooks/useLocation";
import { extractApiError, loginUser } from "../services/api";

export default function Login() {
  const navigate = useNavigate();
  const { isAuthenticated, login } = useAuth();
  const shopLocation = useShopConfig();

  const [formData, setFormData] = useState({
    name: "",
    userId: ""
  });
  const [submitting, setSubmitting] = useState(false);
  const [requestingLocation, setRequestingLocation] = useState(false);
  const [locationReady, setLocationReady] = useState(false);
  const [locationMessage, setLocationMessage] = useState(
    "Turn on location access before signing in so the attendance dashboard can verify your GPS."
  );

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/dashboard", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((currentValue) => ({
      ...currentValue,
      [name]: value
    }));
  };

  const ensureLocationAccess = async (forceRequest = false) => {
    if (locationReady && !forceRequest) {
      return true;
    }

    setRequestingLocation(true);

    try {
      await requestCurrentLocation();
      setLocationReady(true);
      setLocationMessage("Location access is ready. You can continue to the dashboard.");
      return true;
    } catch (error) {
      const nextMessage =
        error.message ||
        "Location access is required to continue. Please turn on location and try again.";

      setLocationReady(false);
      setLocationMessage(nextMessage);
      toast.error(nextMessage);
      return false;
    } finally {
      setRequestingLocation(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const hasLocationAccess = await ensureLocationAccess(true);

    if (!hasLocationAccess) {
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        name: formData.name.trim(),
        userId: formData.userId.trim()
      };
      const { data } = await loginUser(payload);
      const authPayload = data?.data && !data?.token ? data.data : data;

      login({
        token: authPayload?.token,
        user: authPayload?.user
      });

      toast.success("Welcome back. Your secure attendance session is ready.");
      navigate("/dashboard", { replace: true });
    } catch (error) {
      toast.error(extractApiError(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] max-w-6xl gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="relative overflow-hidden rounded-[32px] bg-ink px-6 py-10 text-white shadow-soft sm:px-10">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(19,179,167,0.36),transparent_38%),radial-gradient(circle_at_bottom_right,rgba(245,158,11,0.22),transparent_30%)]" />
          <div className="relative z-10 flex h-full flex-col justify-between">
            <div className="animate-fade-in-up">
              <span className="inline-flex rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-white/75">
                GeoAttend
              </span>

              <h1 className="mt-6 max-w-xl font-display text-4xl leading-tight text-balance sm:text-5xl">
                GPS and selfie verified attendance for shop-floor teams.
              </h1>

              <p className="mt-5 max-w-lg text-base leading-7 text-white/72">
                Employees can mark attendance only when they are physically near the shop and have
                captured a live selfie. The workflow is fast, traceable, and mobile-friendly.
              </p>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              <div className="rounded-[24px] border border-white/10 bg-white/8 p-5">
                <p className="text-xs uppercase tracking-[0.22em] text-white/55">Shop Latitude</p>
                <p className="mt-3 font-display text-2xl">{shopLocation.latitude}</p>
              </div>

              <div className="rounded-[24px] border border-white/10 bg-white/8 p-5">
                <p className="text-xs uppercase tracking-[0.22em] text-white/55">Shop Longitude</p>
                <p className="mt-3 font-display text-2xl">{shopLocation.longitude}</p>
              </div>

              <div className="rounded-[24px] border border-white/10 bg-white/8 p-5">
                <p className="text-xs uppercase tracking-[0.22em] text-white/55">Attendance Rule</p>
                <p className="mt-3 text-lg font-semibold">
                  Within {shopLocation.radiusInMeters} meters
                </p>
              </div>

              <div className="rounded-[24px] border border-white/10 bg-white/8 p-5">
                <p className="text-xs uppercase tracking-[0.22em] text-white/55">Verification</p>
                <p className="mt-3 text-lg font-semibold">Live GPS + Selfie</p>
              </div>
            </div>
          </div>
        </section>

        <section className="section-shell flex items-center">
          <div className="w-full animate-fade-in-up">
            <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Secure Sign In</p>
            <h2 className="mt-2 font-display text-4xl text-ink">Start attendance session</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Enter your name and user ID to generate a JWT-backed session. You will then be able
              to check in and out from the dashboard.
            </p>

            <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="name">
                  Name
                </label>
                <input
                  autoComplete="name"
                  className="field-shell"
                  id="name"
                  name="name"
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  required
                  type="text"
                  value={formData.name}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="userId">
                  User ID
                </label>
                <input
                  autoComplete="username"
                  className="field-shell"
                  id="userId"
                  name="userId"
                  onChange={handleChange}
                  placeholder="Enter your employee ID"
                  required
                  type="text"
                  value={formData.userId}
                />
              </div>

              <div
                className={`rounded-[24px] border px-4 py-4 text-sm ${
                  locationReady
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                <p className="font-semibold">
                  {locationReady ? "Location access ready" : "Location access required"}
                </p>
                <p className="mt-2 leading-6">{locationMessage}</p>

                {!locationReady ? (
                  <button
                    className="button-secondary mt-4"
                    disabled={requestingLocation || submitting}
                    onClick={ensureLocationAccess}
                    type="button"
                  >
                    {requestingLocation ? "Requesting location..." : "Turn On Location"}
                  </button>
                ) : null}
              </div>

              <button
                className="button-primary w-full"
                disabled={submitting || requestingLocation}
                type="submit"
              >
                {submitting
                  ? "Signing in..."
                  : requestingLocation
                    ? "Requesting location..."
                    : "Continue to Dashboard"}
              </button>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}
