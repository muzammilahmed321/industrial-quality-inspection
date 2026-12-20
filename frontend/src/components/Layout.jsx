
import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { api } from "../api";

export default function Layout() {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    async function getUser() {
      const res = await api("/api/v1/auth/me");
      if (res.ok) setUser(await res.json());
    }
    getUser();
  }, []);

  function logout() {
    localStorage.removeItem("token");
    navigate("/login");
  }

  function linkStyle({ isActive }) {
    return isActive
      ? "group flex items-center gap-3 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-950/30 transition-all duration-300"
      : "group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-400 transition-all duration-300 hover:bg-slate-800 hover:text-white";
  }

  return (
    <div className="flex min-h-screen bg-slate-50">

      {/* Sidebar */}
      <aside className="relative flex w-64 shrink-0 flex-col border-r border-slate-800 bg-slate-950 p-5 text-white">

        {/* Brand */}
        <div className="mb-10 flex items-center gap-3 px-2">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-linear-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/20">
            <span className="text-xl font-black">Q</span>
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight">QualityAI</h1>
            <p className="text-xs text-slate-500">Inspection Platform</p>
          </div>
        </div>

        {/* Navigation */}
        <div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
          Workspace
        </div>

        <nav className="flex flex-col gap-2">
          <NavLink to="/" end className={linkStyle}>
            <span className="text-lg">▦</span>
            Dashboard
          </NavLink>

          <NavLink to="/new" className={linkStyle}>
            <span className="text-lg">✚</span>
            New Inspection
          </NavLink>

          <NavLink to="/history" className={linkStyle}>
            <span className="text-lg">◷</span>
            Inspection History
          </NavLink>
        </nav>

        {/* Bottom user section */}
        <div className="mt-auto pt-8">
          <div className="mb-4 rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <div className="mb-3 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-linear-to-br from-blue-500 to-violet-600 font-bold text-white">
                {user?.full_name?.charAt(0)?.toUpperCase() || "U"}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">
                  {user ? user.full_name : "Loading..."}
                </p>
                <p className="text-xs text-slate-500">Workspace Member</p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
              System connected
            </div>
          </div>

          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-400 transition-all duration-300 hover:bg-red-500/10 hover:text-red-400"
          >
            <span className="text-lg">↪</span>
            Log out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="min-w-0 flex-1 overflow-x-hidden bg-slate-50">
        <div className="min-h-screen p-5 sm:p-8 lg:p-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
