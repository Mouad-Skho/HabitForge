import { IconFlame, IconLogout, IconPlus } from "@tabler/icons-react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "../context/auth-context";

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/auth/login");
  }

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"
    }`;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 px-4">
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <span className="grid h-8 w-8 place-items-center rounded-md bg-primary text-primary-foreground">
              <IconFlame size={18} />
            </span>
            HabitForge
          </Link>

          <nav className="hidden items-center gap-5 sm:flex">
            <NavLink to="/" end className={navClass}>
              Tableau de bord
            </NavLink>
            <NavLink to="/habits/new" className={navClass}>
              Nouvelle habitude
            </NavLink>
          </nav>

          <div className="flex items-center gap-2">
            <Button asChild size="sm" className="sm:hidden">
              <Link to="/habits/new">
                <IconPlus size={16} />
                <span className="sr-only">Nouvelle habitude</span>
              </Link>
            </Button>
            <span className="hidden text-sm text-muted-foreground sm:inline">{user?.name}</span>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <IconLogout size={16} />
              Déconnexion
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      <footer className="border-t py-4 text-center text-xs text-muted-foreground">
        HabitForge · micro-habitudes, grands résultats.
      </footer>
    </div>
  );
}
