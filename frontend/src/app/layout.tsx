import { Link, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth-context";

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/auth/login");
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold text-indigo-600">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-600 text-white">H</span>
            HabitForge
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <span className="hidden text-slate-600 sm:inline">{user?.name}</span>
            <button
              onClick={handleLogout}
              className="rounded-lg px-3 py-1.5 font-medium text-slate-600 hover:bg-slate-100"
            >
              Déconnexion
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
