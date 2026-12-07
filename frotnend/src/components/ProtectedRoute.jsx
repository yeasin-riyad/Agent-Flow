
import { useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";

const ProtectedRoute = () => {
  const { isAuthenticated, initialized } = useSelector(
    (state) => state.auth
  );

  if (!initialized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080B16] px-4">
        <div className="flex max-w-sm flex-col items-center text-center">

          {/* Animated Loader */}
          <div className="relative flex h-16 w-16 items-center justify-center">
            <div className="absolute inset-0 animate-spin rounded-full border-2 border-violet-500/20 border-t-violet-500" />

            <div className="h-3 w-3 rounded-full bg-violet-400 shadow-[0_0_20px_rgba(139,92,246,0.8)]" />
          </div>

          {/* Server Status */}
          <h2 className="mt-7 text-base font-semibold text-white">
            Waking up AgentFlow servers...
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Our servers are starting up. This may take a
            moment on the first visit. Thanks for your patience!
          </p>

          {/* Status Indicator */}
          <div className="mt-6 flex items-center gap-2 rounded-full border border-white/5 bg-white/[0.03] px-4 py-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>

            <span className="text-xs font-medium text-slate-400">
              Initializing backend services
            </span>
          </div>

          <p className="mt-5 text-[11px] text-slate-600">
            AgentFlow · AI-powered automation platform
          </p>
        </div>
      </div>
    );
  }

  return isAuthenticated ? (
    <Outlet />
  ) : (
    <Navigate to="/login" replace />
  );
};

export default ProtectedRoute;
