import { Navigate, Outlet, useLocation } from "react-router-dom";

export function ProtectedRoute() {
  const token = localStorage.getItem("spinex_token");
  const loc = useLocation();
  if (!token) {
    return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  }
  return <Outlet />;
}
