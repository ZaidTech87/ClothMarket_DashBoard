import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import Spinner from "./Spinner.jsx";

export default function ProtectedRoute({ children }) {
  const { admin, booting } = useAuth();
  const location = useLocation();

  if (booting) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Spinner label="Checking session..." />
      </div>
    );
  }
  if (!admin) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return children;
}
