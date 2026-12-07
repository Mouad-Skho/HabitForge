import { IconFlame } from "@tabler/icons-react";
import { Navigate, Outlet } from "react-router-dom";
import { Spinner } from "../../components/Spinner";
import { useAuth } from "../../context/auth-context";

export default function AuthLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center">
        <Spinner label="Chargement..." />
      </div>
    );
  }

  if (user) return <Navigate to="/" replace />;

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary text-primary-foreground">
            <IconFlame size={20} />
          </span>
          <h1 className="text-xl font-semibold">HabitForge</h1>
          <p className="text-sm text-muted-foreground">Micro-habitudes, grands résultats.</p>
        </div>
        <Outlet />
      </div>
    </div>
  );
}
