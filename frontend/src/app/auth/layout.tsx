import { Navigate, Outlet } from "react-router-dom";
import { ArrowUpRight, Check, Leaf, Sparkles } from "lucide-react";
import { Spinner } from "../../components/Spinner";
import { ThemeToggle } from "../../components/ThemeToggle";
import { useAuth } from "../../context/auth-context";

export default function AuthLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <Spinner label="Loading..." />
      </div>
    );
  }

  if (user) return <Navigate to="/" replace />;

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-4 py-10 sm:px-6">
      <div className="pointer-events-none absolute -right-20 -top-24 size-80 rounded-full bg-primary/10 blur-3xl" />
      <div className="absolute right-4 top-4 z-10 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>
      <div className="grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-border/80 bg-card shadow-[0_28px_80px_-44px_rgba(19,64,43,0.38)] lg:grid-cols-[1.05fr_0.95fr]">
        <aside className="relative hidden min-h-[590px] flex-col justify-between overflow-hidden bg-[#153f2e] p-10 text-white lg:flex xl:p-14">
          <div className="pointer-events-none absolute -bottom-20 -right-16 size-80 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -bottom-8 -right-4 size-56 rounded-full border border-white/10" />
          <div className="relative z-10 flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/15"><Leaf size={21} /></span>
            <span className="text-sm font-semibold tracking-[0.15em]">HABITFORGE</span>
          </div>
          <div className="relative z-10 max-w-md">
            <span className="mb-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs text-white/80 ring-1 ring-white/10"><Sparkles size={14} /> Small steps, lasting change</span>
            <h2 className="text-4xl font-semibold leading-[1.08] tracking-[-0.045em] xl:text-5xl">Build a life that feels like yours.</h2>
            <p className="mt-5 max-w-sm text-sm leading-7 text-white/70">Turn the habits you care about into gentle daily rituals. Start small, keep showing up.</p>
            <div className="mt-9 flex items-center gap-3 text-sm text-white/85"><span className="grid size-7 place-items-center rounded-full bg-white/12"><Check size={15} /></span>Two minutes is a real beginning.<ArrowUpRight size={15} className="ml-auto text-white/45" /></div>
          </div>
          <p className="relative z-10 text-xs text-white/45">Your pace. Your progress.</p>
        </aside>
        <div className="flex items-center justify-center p-7 sm:p-11 lg:p-12">
          <div className="w-full max-w-md"><Outlet /></div>
        </div>
      </div>

      <p className="mt-6 text-xs text-muted-foreground">HabitForge — small habits, big results.</p>
    </div>
  );
}
