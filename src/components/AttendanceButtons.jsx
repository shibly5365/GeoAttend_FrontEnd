import { formatDistance } from "../utils/attendance";

export default function AttendanceButtons({
  todayAttendance,
  locationReady,
  isWithinRange,
  locationError,
  distanceInMeters,
  radiusInMeters,
  deviceAccessHint,
  submittingAction,
  onCheckIn,
  onCheckOut
}) {
  const canCheckIn =
    locationReady && isWithinRange && !todayAttendance?.checkIn && !submittingAction;
  const canCheckOut =
    locationReady &&
    isWithinRange &&
    Boolean(todayAttendance?.checkIn) &&
    !todayAttendance?.checkOut &&
    !submittingAction;

  const allowedRadiusInMeters = Number(radiusInMeters || 100);
  const helperMessage = !locationReady
    ? locationError || "Waiting for your live GPS position before attendance can be marked."
    : !isWithinRange
      ? distanceInMeters != null
        ? `You are currently ${formatDistance(distanceInMeters)} away from the shop. Move within ${allowedRadiusInMeters} meters to enable selfie capture.`
        : "You are not near the shop. Please move closer to mark attendance."
      : todayAttendance?.checkOut
        ? "Today's attendance is complete. Both check-in and check-out have been recorded."
        : todayAttendance?.checkIn
          ? "Check-in is already recorded. You can complete the day with a check-out selfie."
          : "You are within the allowed radius. Continue with a selfie to mark check-in.";

  return (
    <section className="section-shell animate-fade-in-up">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Attendance Actions</p>
          <h2 className="mt-2 font-display text-3xl text-ink">Check in with GPS + selfie</h2>
        </div>

        <span className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
          Live selfie required
        </span>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <button
          className="button-primary min-h-14 w-full"
          disabled={!canCheckIn}
          onClick={onCheckIn}
          type="button"
        >
          {submittingAction === "checkin" ? "Submitting check-in..." : "Check In"}
        </button>

        <button
          className="button-secondary min-h-14 w-full"
          disabled={!canCheckOut}
          onClick={onCheckOut}
          type="button"
        >
          {submittingAction === "checkout" ? "Submitting check-out..." : "Check Out"}
        </button>
      </div>

      <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-4 text-sm text-slate-600">
        {helperMessage}
      </div>

      {deviceAccessHint ? (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-800">
          {deviceAccessHint}
        </div>
      ) : null}
    </section>
  );
}
