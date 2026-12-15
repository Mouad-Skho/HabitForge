import { useEffect, useState } from "react";
import { BarChart3, Bot, House, LogOut, Menu, Plus, Settings, Target, X } from "lucide-react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SidebarLeaves } from "@/components/Botanical";
import { useAuth } from "../context/auth-context";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { to: "/", label: "Home", icon: House, end: true },
  { to: "/habits", label: "Habits", icon: Target, end: false },
  { to: "/analytics", label: "Analytics", icon: BarChart3, end: true },
  { to: "/coach", label: "AI Coach", icon: Bot, end: true },
  { to: "/settings", label: "Settings", icon: Settings, end: true },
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
  if (pathname === "/") return "Home";
  if (pathname === "/habits") return "Habits";
  if (pathname === "/habits/new") return "New habit";
  if (pathname.endsWith("/edit")) return "Edit habit";
  if (pathname.startsWith("/habits/")) return "Habit details";
  if (pathname === "/analytics") return "Analytics";
  if (pathname === "/coach") return "AI Coach";
  if (pathname === "/settings") return "Settings";
  return "HabitForge";
}

function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link
      to="/"
      onClick={onNavigate}
      className="flex justify-center rounded-xl px-2 py-1"
    >
      <img
        src="/habitforge-logo.png"
        alt="HabitForge logo"
        draggable={false}
        className="h-16 w-auto max-w-full object-contain"
      />
    </Link>
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1.5">
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-mint text-primary"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )
          }
        >
          {({ isActive }) => (
            <>
              <Icon
                size={18}
                strokeWidth={2}
                className={cn(isActive ? "text-primary" : "text-muted-foreground")}
              />
              <span>{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function UserPanel({ onLogout }: { onLogout: () => void }) {
  const { user } = useAuth();
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-surface-2 p-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-mint text-xs font-semibold text-primary">
        {initials(user?.name)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{user?.name ?? "Guest"}</p>
        <p className="truncate text-xs text-muted-foreground">{user?.email ?? ""}</p>
      </div>
      <Button
        variant="ghost"
        size="icon"
        onClick={onLogout}
        aria-label="Log out"
        title="Log out"
        className="shrink-0 text-muted-foreground hover:text-destructive"
      >
        <LogOut size={16} />
      </Button>
    </div>
  );
}

function SidebarContent({
  onLogout,
  onNavigate,
}: {
  onLogout: () => void;
  onNavigate?: () => void;
}) {
  return (
    <>
      <Brand onNavigate={onNavigate} />
      <div className="mt-4 h-px shrink-0 bg-border" />
      <div className="mt-4 flex-1 overflow-y-auto no-scrollbar">
        <NavList onNavigate={onNavigate} />
      </div>
      <div className="space-y-3 pt-4">
        <Button asChild className="w-full">
          <Link to="/habits/new" onClick={onNavigate}>
            <Plus size={16} /> New habit
          </Link>
        </Button>
        <UserPanel onLogout={onLogout} />
      </div>
    </>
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
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-5 left-5 z-30 hidden w-[260px] flex-col overflow-hidden rounded-[1.75rem] border border-border/75 bg-card/95 p-4 shadow-[0_18px_48px_-34px_rgba(19,64,43,0.4)] backdrop-blur-xl lg:flex">
        <SidebarLeaves className="pointer-events-none absolute -bottom-10 -left-10 h-48 w-48 text-leaf" />
        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
          <SidebarContent onLogout={handleLogout} />
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-black/40"
          />
          <div className="absolute inset-y-4 left-4 flex w-[270px] max-w-[85vw] flex-col overflow-hidden rounded-2xl border border-border bg-card p-4 shadow-xl">
            <SidebarLeaves className="pointer-events-none absolute -bottom-10 -left-10 h-48 w-48 text-leaf" />
            <div className="relative z-10 flex justify-end">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileOpen(false)}
                aria-label="Close"
              >
                <X size={18} />
              </Button>
            </div>
            <div className="relative z-10 flex min-h-0 flex-1 flex-col">
              <SidebarContent onLogout={handleLogout} onNavigate={() => setMobileOpen(false)} />
            </div>
          </div>
        </div>
      ) : null}

      {/* Main column */}
      <div className="lg:pl-[19rem]">
        <header className="sticky top-0 z-20 border-b border-border/70 bg-background/75 backdrop-blur-xl">
          <div className="mx-auto flex h-[68px] w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="icon"
                className="lg:hidden"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation"
              >
                <Menu size={18} />
              </Button>
              <div className="flex items-center gap-2 lg:hidden">
                <img
                  src="/habitforge-logo.png"
                  alt="HabitForge logo"
                  draggable={false}
                  className="h-8 w-auto object-contain"
                />
              </div>
              <p className="hidden text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground lg:block">
                {title}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <ThemeToggle className="h-9 w-9" />
              <Button asChild size="sm" className="hidden sm:inline-flex">
                <Link to="/habits/new">
                  <Plus size={15} /> New habit
                </Link>
              </Button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-10">
          <Outlet />
        </main>

        <footer className="mx-auto w-full max-w-6xl px-4 pb-8 sm:px-6 lg:px-10">
          <div className="flex flex-col items-center justify-between gap-2 border-t border-border pt-5 text-xs text-muted-foreground sm:flex-row">
            <span>HabitForge — small habits, big results.</span>
            <span>Two minutes at a time.</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
