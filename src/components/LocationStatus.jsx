import {
  formatCoordinate,
  formatDistance
} from "../utils/attendance";

export default function LocationStatus({
  shopLocation,
  location,
  loading,
  error,
  distanceInMeters,
  isWithinRange,
  onRefresh
}) {
  const rangeLabel = isWithinRange ? "Within attendance radius" : "Outside attendance radius";
  const radiusInMeters = Number(shopLocation?.radiusInMeters || 100);

  return (
    <section className="section-shell animate-fade-in-up bg-hero-glow">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-slate-500">GPS Verification</p>
          <h2 className="mt-2 font-display text-3xl text-ink">Live location status</h2>
          <p className="mt-3 max-w-2xl text-sm text-slate-600">
            Attendance is enabled only when your live location is within{" "}
            <strong>{radiusInMeters} meters</strong> of the configured shop coordinates.
          </p>
          {shopLocation?.isTestOverrideActive ? (
            <p className="mt-3 inline-flex rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">
              Test location override active
            </p>
          ) : null}
        </div>

        <button className="button-secondary" onClick={onRefresh} type="button">
          Refresh GPS
        </button>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="data-chip">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Shop Coordinates</p>
          <p className="mt-3 font-medium text-slate-900">
            {formatCoordinate(shopLocation.latitude)}, {formatCoordinate(shopLocation.longitude)}
          </p>
        </div>

        <div className="data-chip">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Your Coordinates</p>
          <p className="mt-3 font-medium text-slate-900">
            {location
              ? `${formatCoordinate(location.latitude)}, ${formatCoordinate(location.longitude)}`
              : "Waiting for GPS..."}
          </p>
        </div>

        <div className="data-chip">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Distance from Shop</p>
          <p className="metric-value mt-3">{loading ? "Locating..." : formatDistance(distanceInMeters)}</p>
        </div>

        <div
          className={`data-chip ${
            isWithinRange ? "border-lagoon-200 bg-lagoon-50/80" : "border-rose-200 bg-rose-50"
          }`}
        >
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Radius Status</p>
          <p className="mt-3 font-semibold text-slate-900">{loading ? "Checking..." : rangeLabel}</p>
          {location?.accuracy ? (
            <p className="mt-2 text-sm text-slate-500">
              GPS accuracy: {Math.round(location.accuracy)} meters
            </p>
          ) : null}
        </div>
      </div>

      {error ? (
        <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}
    </section>
  );
}
