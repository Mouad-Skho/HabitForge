import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden px-4 text-center">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "radial-gradient(560px 360px at 50% 20%, rgba(198,242,78,0.08), transparent 60%)",
        }}
      />
      <div className="relative max-w-md animate-fade-up">
        <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-muted-foreground">
          Erreur 404
        </p>
        <p className="mt-4 font-display text-[7rem] leading-none text-lime">404</p>
        <p className="mt-2 text-balance text-xl leading-snug text-foreground">
          Cette page n&apos;existe pas — ou plus.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Le rituel, lui, reste intact. Reviens à l&apos;essentiel.
        </p>
        <Button asChild size="lg" className="mt-8">
          <Link to="/">
            <ArrowLeft size={16} />
            Retour à l&apos;accueil
          </Link>
        </Button>
      </div>
    </div>
  );
}
