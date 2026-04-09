import { Link, NavLink, Outlet } from "react-router-dom";

function navClass({ isActive }: { isActive: boolean }) {
  return `text-sm font-medium transition ${
    isActive ? "text-cyan-300" : "text-white/55 hover:text-white/85"
  }`;
}

export function PublicLayout() {
  const authed = Boolean(localStorage.getItem("spinex_token"));

  return (
    <div className="relative z-[1] flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[linear-gradient(180deg,rgba(7,10,15,0.95),rgba(7,10,15,0.85))] backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <Link to="/" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-cyan-500/15 to-violet-600/10 text-sm font-bold text-cyan-200 shadow-[0_0_24px_rgba(34,211,238,0.12)]">
              Sx
            </span>
            <span className="font-display text-lg font-semibold tracking-tight text-white">SPINEX</span>
          </Link>
          <nav className="flex flex-wrap items-center gap-6">
            <NavLink to="/" end className={navClass}>
              Home
            </NavLink>
            <NavLink to="/about" className={navClass}>
              About
            </NavLink>
            <NavLink to="/resources" className={navClass}>
              Resources
            </NavLink>
            {authed ? (
              <Link
                to="/dashboard"
                className="rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-4 py-2 text-sm font-medium text-cyan-100 hover:bg-cyan-500/20"
              >
                Dashboard
              </Link>
            ) : (
              <Link
                to="/login"
                className="rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2 text-sm font-medium text-white/90 hover:border-cyan-400/35"
              >
                Sign in
              </Link>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-white/[0.06] py-8 text-center text-xs text-white/35">
        SPINEX · Smart spinal orthosis monitoring · Research &amp; demo use
      </footer>
    </div>
  );
}
