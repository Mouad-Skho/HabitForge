import { Flame, Sparkles, Target } from "lucide-react";
import { Navigate, Outlet } from "react-router-dom";
import { Spinner } from "../../components/Spinner";
import { useAuth } from "../../context/auth-context";

const highlights = [
  {
    icon: Target,
    title: "Micro-habitudes",
    copy: "Des actions de 2 minutes qui créent un élan durable.",
  },
  {
    icon: Flame,
    title: "Séries qui tiennent",
    copy: "Visualise ta régularité et ne casse jamais la chaîne.",
  },
  {
    icon: Sparkles,
    title: "Coach IA",
    copy: "Des bilans hebdomadaires concrets, sans culpabilisation.",
  },
];

export default function AuthLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <Spinner label="Chargement..." />
      </div>
    );
  }

  if (user) return <Navigate to="/" replace />;

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Editorial panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-border/70 bg-surface/60 p-12 lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            backgroundImage:
              "radial-gradient(680px 420px at 80% 8%, rgba(198,242,78,0.10), transparent 60%), radial-gradient(520px 380px at 8% 92%, rgba(255,255,255,0.03), transparent 55%)",
          }}
        />

        <div className="relative">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-lime text-primary-foreground shadow-[0_10px_30px_-12px_rgba(198,242,78,0.9)]">
              <Flame size={20} strokeWidth={2.2} />
            </span>
            <span className="font-display text-2xl tracking-tight">HabitForge</span>
          </div>
        </div>

        <div className="relative max-w-md">
          <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-lime/80">
            Obsidian Editorial
          </p>
          <h1 className="mt-5 text-balance text-5xl leading-[1.04]">
            Forge des habitudes <span className="italic text-lime">qui tiennent.</span>
          </h1>
          <p className="mt-5 text-[15px] leading-relaxed text-muted-foreground">
            Un espace sobre et précis pour construire ta régularité, une micro-action à la fois.
          </p>

          <ul className="mt-10 space-y-5">
            {highlights.map(({ icon: Icon, title, copy }) => (
              <li key={title} className="flex items-start gap-3.5">
                <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg border border-border/80 bg-surface-2 text-lime">
                  <Icon size={16} />
                </span>
                <div>
                  <p className="text-sm font-medium text-foreground">{title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{copy}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-muted-foreground/70">
          Micro-habitudes, grands résultats.
        </p>
      </aside>

      {/* Form column */}
      <main className="flex min-h-screen items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <span className="grid size-9 place-items-center rounded-xl bg-lime text-primary-foreground">
              <Flame size={18} strokeWidth={2.2} />
            </span>
            <span className="font-display text-xl tracking-tight">HabitForge</span>
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
