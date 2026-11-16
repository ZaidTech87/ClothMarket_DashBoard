import React from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { FileText, LogOut, Shirt, Users } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

const linkClass = ({ isActive }) =>
  `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? "bg-brand-soft text-brand-dark" : "text-slate-600 hover:bg-slate-100"
  }`;

// The whole navigation: Posts, Users, Logout. Nothing else.
export default function Layout() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white">
                <Shirt className="h-4 w-4" />
              </span>
              <span className="hidden sm:inline">ClothMarket Admin</span>
            </div>
            <nav className="flex items-center gap-1">
              <NavLink to="/posts" className={linkClass}>
                <FileText className="h-4 w-4" /> Posts
              </NavLink>
              <NavLink to="/users" className={linkClass}>
                <Users className="h-4 w-4" /> Users
              </NavLink>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-slate-500 md:inline">{admin?.name}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
