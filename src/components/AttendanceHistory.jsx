import {
  formatDateKey,
  formatDistance,
  formatTimeOnly,
  getAttendanceStatus
} from "../utils/attendance";

const statusTone = {
  "Checked in": "bg-amber-100 text-amber-700",
  "Checked out": "bg-lagoon-100 text-lagoon-700",
  "Not marked": "bg-slate-100 text-slate-600"
};

export default function AttendanceHistory({ history, loading }) {
  return (
    <section className="section-shell animate-fade-in-up">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Attendance History</p>
          <h2 className="mt-2 font-display text-3xl text-ink">Recent records</h2>
        </div>

        <span className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
          {history.length} record{history.length === 1 ? "" : "s"}
        </span>
      </div>

      {loading ? (
        <div className="mt-6 grid gap-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              className="h-24 animate-pulse rounded-3xl bg-slate-100"
              key={`attendance-skeleton-${index}`}
            />
          ))}
        </div>
      ) : history.length === 0 ? (
        <div className="mt-6 rounded-[24px] border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center text-sm text-slate-500">
          No attendance has been recorded yet. Your first check-in will appear here.
        </div>
      ) : (
        <>
          <div className="mt-6 hidden overflow-x-auto lg:block">
            <table className="min-w-full overflow-hidden rounded-3xl border border-slate-200 bg-white">
              <thead className="bg-slate-50">
                <tr className="text-left text-xs uppercase tracking-[0.2em] text-slate-500">
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Check In</th>
                  <th className="px-5 py-4">Check Out</th>
                  <th className="px-5 py-4">Distance</th>
                </tr>
              </thead>
              <tbody>
                {history.map((attendance) => {
                  const status = getAttendanceStatus(attendance);

                  return (
                    <tr className="border-t border-slate-100 text-sm text-slate-700" key={attendance._id}>
                      <td className="px-5 py-4 font-medium text-slate-900">
                        {formatDateKey(attendance.date)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`status-pill ${statusTone[status] || statusTone["Not marked"]}`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="px-5 py-4">{formatTimeOnly(attendance.checkIn?.time)}</td>
                      <td className="px-5 py-4">{formatTimeOnly(attendance.checkOut?.time)}</td>
                      <td className="px-5 py-4">
                        {attendance.checkOut
                          ? formatDistance(attendance.checkOut.distanceInMeters)
                          : formatDistance(attendance.checkIn?.distanceInMeters)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-6 grid gap-4 lg:hidden">
            {history.map((attendance) => {
              const status = getAttendanceStatus(attendance);

              return (
                <article
                  className="rounded-[24px] border border-slate-200 bg-white p-5"
                  key={attendance._id}
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-semibold text-slate-900">{formatDateKey(attendance.date)}</h3>
                    <span className={`status-pill ${statusTone[status] || statusTone["Not marked"]}`}>
                      {status}
                    </span>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div className="data-chip p-3">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Check In</p>
                      <p className="mt-2 font-medium text-slate-900">
                        {formatTimeOnly(attendance.checkIn?.time)}
                      </p>
                    </div>

                    <div className="data-chip p-3">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Check Out</p>
                      <p className="mt-2 font-medium text-slate-900">
                        {formatTimeOnly(attendance.checkOut?.time)}
                      </p>
                    </div>

                    <div className="data-chip p-3">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Distance</p>
                      <p className="mt-2 font-medium text-slate-900">
                        {attendance.checkOut
                          ? formatDistance(attendance.checkOut.distanceInMeters)
                          : formatDistance(attendance.checkIn?.distanceInMeters)}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}

