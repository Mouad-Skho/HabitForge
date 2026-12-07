import { Navigate, Outlet } from "react-router-dom";
import { Spinner } from "../../components/Spinner";
import { useAuth } from "../../context/auth-context";

export default function AuthLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50">
        <Spinner label="Chargement..." />
      </div>
    );
  }

  if (user) return <Navigate to="/" replace />;

  return (
    <div className="grid min-h-screen place-items-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-indigo-600">HabitForge</h1>
        </div>
        <Outlet />
      </div>
    </div>
  );
}
