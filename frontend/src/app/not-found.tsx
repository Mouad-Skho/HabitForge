import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="grid min-h-screen place-items-center bg-background px-4 text-center">
      <div className="max-w-md">
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
          Error 404
        </p>
        <p className="mt-4 text-[7rem] font-semibold leading-none text-primary">404</p>
        <p className="mt-2 text-balance text-xl leading-snug text-foreground">
          This page doesn&apos;t exist — or no longer does.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Your ritual is still intact. Get back to what matters.
        </p>
        <Button asChild size="lg" className="mt-8">
          <Link to="/">
            <ArrowLeft size={16} />
            Back to Today
          </Link>
        </Button>
      </div>
    </div>
  );
}
