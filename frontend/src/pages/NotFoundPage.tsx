import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 py-20 text-center">
      <p className="text-6xl font-display font-semibold text-white/20">404</p>
      <h1 className="mt-4 font-display text-2xl text-white/90">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-white/45">That route does not exist in SPINEX.</p>
      <Link to="/" className="mt-8 text-sm font-medium text-cyan-400 hover:text-cyan-300">
        Back to home
      </Link>
    </div>
  );
}
