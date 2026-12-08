import { useEffect, useState } from "react";
import { Flame, LayoutGrid, LogOut, Menu, Plus, X } from "lucide-react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "../context/auth-context";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { to: "/", label: "Tableau de bord", icon: LayoutGrid, end: true },
  { to: "/habits/new", label: "Nouvelle habitude", icon: Plus, end: false },
];

function initials(name?: string | null): string {
  if (!name) return "HF";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function pageTitle(pathname: string): string {
  if (pathname === "/") return "Tableau de bord";
  if (pathname === "/habits/new") return "Nouvelle habitude";
  if (pathname.endsWith("/edit")) return "Modifier l'habitude";
  if (pathname.startsWith("/habits/")) return "Détail de l'habitude";
  return "HabitForge";
}

function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link
      to="/"
      onClick={onNavigate}
      className="group inline-flex items-center gap-3"
    >
      <span className="grid size-9 place-items-center rounded-xl bg-lime text-primary-foreground shadow-[0_8px_24px_-10px_rgba(198,242,78,0.8)] transition-transform duration-300 group-hover:scale-105">
        <Flame size={18} strokeWidth={2.2} />
      </span>
      <span className="font-display text-xl tracking-tight text-foreground">
        HabitForge
      </span>
    </Link>
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1">
      <p className="px-3 pb-2 text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground/70">
        Espace
      </p>
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-accent text-foreground"
                : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
            )
          }
        >
          {({ isActive }) => (
            <>
              <span
                className={cn(
                  "absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-lime transition-opacity",
                  isActive ? "opacity-100" : "opacity-0",
                )}
              />
              <Icon size={17} className={cn(isActive ? "text-lime" : "text-muted-foreground/80")} />
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function MotivationCard() {
  return (
    <div className="rounded-xl border border-border/80 bg-surface-2/60 p-4">
      <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-lime/80">
        Rappel
      </p>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        La constance bat l&apos;intensité. Deux minutes aujourd&apos;hui valent mieux
        qu&apos;une heure demain.
      </p>
    </div>
  );
}

function UserPanel({ onLogout }: { onLogout: () => void }) {
  const { user } = useAuth();
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border/80 bg-surface-2/60 p-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold text-lime">
        {initials(user?.name)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{user?.name ?? "Invité"}</p>
        <p className="truncate text-xs text-muted-foreground">{user?.email ?? ""}</p>
      </div>
      <Button
        variant="ghost"
        size="icon"
        onClick={onLogout}
        aria-label="Se déconnecter"
        title="Se déconnecter"
        className="shrink-0 text-muted-foreground hover:text-destructive"
      >
        <LogOut size={16} />
      </Button>
    </div>
  );
}

export default function AppLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  function handleLogout() {
    logout();
    navigate("/auth/login");
  }

  const title = pageTitle(location.pathname);

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border/80 bg-surface/70 px-4 py-6 backdrop-blur-xl lg:flex">
        <Brand />
        <div className="mt-9 flex-1 overflow-y-auto no-scrollbar">
          <NavList />
          <div className="mt-8">
            <MotivationCard />
          </div>
        </div>
        <div className="pt-4">
          <UserPanel onLogout={handleLogout} />
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Fermer la navigation"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-fade-in"
          />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-border bg-surface px-4 py-5 shadow-2xl animate-fade-up">
            <div className="flex items-center justify-between">
              <Brand onNavigate={() => setMobileOpen(false)} />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileOpen(false)}
                aria-label="Fermer"
              >
                <X size={18} />
              </Button>
            </div>
            <div className="mt-8 flex-1 overflow-y-auto no-scrollbar">
              <NavList onNavigate={() => setMobileOpen(false)} />
              <div className="mt-8">
                <MotivationCard />
              </div>
            </div>
            <div className="pt-4">
              <UserPanel onLogout={handleLogout} />
            </div>
          </div>
        </div>
      ) : null}

      {/* Main column */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-border/70 bg-background/80 backdrop-blur-xl">
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="icon"
                className="lg:hidden"
                onClick={() => setMobileOpen(true)}
                aria-label="Ouvrir la navigation"
              >
                <Menu size={18} />
              </Button>
              <div className="flex items-center gap-2 lg:hidden">
                <span className="grid size-7 place-items-center rounded-lg bg-lime text-primary-foreground">
                  <Flame size={15} strokeWidth={2.2} />
                </span>
                <span className="font-display text-lg tracking-tight">HabitForge</span>
              </div>
              <p className="hidden text-[11px] font-medium uppercase tracking-[0.22em] text-muted-foreground lg:block">
                {title}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button asChild size="sm" className="hidden sm:inline-flex">
                <Link to="/habits/new">
                  <Plus size={15} /> Nouvelle habitude
                </Link>
              </Button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-10">
          <Outlet />
        </main>

        <footer className="mx-auto w-full max-w-6xl px-4 pb-8 sm:px-6 lg:px-10">
          <div className="flex flex-col items-center justify-between gap-2 border-t border-border/60 pt-5 text-xs text-muted-foreground sm:flex-row">
            <span>HabitForge — micro-habitudes, grands résultats.</span>
            <span className="tracking-brand text-muted-foreground/60">OBSIDIAN EDITORIAL</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
