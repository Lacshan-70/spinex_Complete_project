import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";

function navClass({ isActive }: { isActive: boolean }) {
  return `flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${
    isActive
      ? "bg-cyan-500/15 text-cyan-100 shadow-[0_0_20px_rgba(34,211,238,0.08)]"
      : "text-white/55 hover:bg-white/[0.04] hover:text-white/90"
  }`;
}

export function AppLayout() {
  const nav = useNavigate();
  const role = localStorage.getItem("spinex_role") || "doctor";

  function signOut() {
    localStorage.removeItem("spinex_token");
    localStorage.removeItem("spinex_role");
    localStorage.removeItem("spinex_patient_id");
    nav("/");
  }

  return (
    <div className="relative z-[1] flex min-h-screen">
      <aside className="sticky top-0 flex h-screen w-[248px] shrink-0 flex-col overflow-y-auto border-r border-white/[0.06] bg-[linear-gradient(180deg,#0a0e14_0%,#070a0f_100%)] px-4 py-6">
        <Link to="/" className="mb-6 flex items-center gap-2 px-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-500/25 bg-cyan-500/10 text-xs font-bold text-cyan-200">
            Sx
          </span>
          <span className="font-display text-base font-semibold text-white">SPINEX</span>
        </Link>

        <p className="mb-2 px-2 text-[10px] font-medium uppercase tracking-[0.2em] text-white/35">Clinical</p>
        <nav className="mb-6 flex flex-col gap-1">
          <NavLink to="/dashboard" className={navClass}>
            Monitor
          </NavLink>
          {role === "doctor" && (
            <>
              <NavLink to="/patients" className={navClass}>
                Patients
              </NavLink>
              <NavLink to="/patients/new" className={navClass}>
                Register patient
              </NavLink>
              <NavLink to="/devices" className={navClass}>
                Devices
              </NavLink>
            </>
          )}
        </nav>

        <p className="mb-2 px-2 text-[10px] font-medium uppercase tracking-[0.2em] text-white/35">Workspace</p>
        <nav className="mb-6 flex flex-col gap-1">
          <NavLink to="/help" className={navClass}>
            Help
          </NavLink>
          <NavLink to="/settings" className={navClass}>
            Settings
          </NavLink>
        </nav>

        <div className="mt-auto space-y-2 border-t border-white/[0.06] pt-4">
          <Link
            to="/resources"
            className="block rounded-xl px-3 py-2 text-sm text-white/45 hover:bg-white/[0.04] hover:text-white/75"
          >
            Resources
          </Link>
          <Link
            to="/about"
            className="block rounded-xl px-3 py-2 text-sm text-white/45 hover:bg-white/[0.04] hover:text-white/75"
          >
            About
          </Link>
          <button
            type="button"
            onClick={signOut}
            className="w-full rounded-xl border border-white/10 px-3 py-2 text-left text-sm text-white/60 hover:border-rose-400/30 hover:text-rose-200/90"
          >
            Sign out
          </button>
        </div>
      </aside>
      <div className="min-h-screen flex-1 overflow-x-hidden">
        <Outlet />
      </div>
    </div>
  );
}
