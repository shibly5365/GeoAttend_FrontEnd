import { lazy, Suspense } from "react";
import { Navigate, Outlet, Route, Routes } from "react-router-dom";

import { useAuth } from "./context/AuthContext";

const LoginPage = lazy(() => import("./pages/Login"));
const DashboardPage = lazy(() => import("./pages/Dashboard"));

const LoadingScreen = () => (
  <div className="flex min-h-screen items-center justify-center px-6">
    <div className="panel-surface w-full max-w-md p-8 text-center shadow-soft">
      <div className="mx-auto mb-4 h-14 w-14 animate-float rounded-2xl bg-gradient-to-br from-lagoon-400 to-ember-300" />
      <p className="font-display text-2xl text-ink">Loading GeoAttend</p>
      <p className="mt-2 text-sm text-slate-500">
        Preparing the attendance workspace and syncing your session.
      </p>
    </div>
  </div>
);

const ProtectedRoute = () => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Outlet /> : <Navigate replace to="/login" />;
};

const GuestOnlyRoute = () => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate replace to="/dashboard" /> : <Outlet />;
};

export default function App() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <Routes>
        <Route element={<GuestOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardPage />} />
        </Route>

        <Route path="*" element={<Navigate replace to="/dashboard" />} />
      </Routes>
    </Suspense>
  );
}

