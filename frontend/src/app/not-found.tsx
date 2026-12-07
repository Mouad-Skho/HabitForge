import { IconArrowLeft } from "@tabler/icons-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <p className="text-6xl font-bold">404</p>
        <p className="mt-3 text-muted-foreground">Cette page n&apos;existe pas.</p>
        <Button asChild className="mt-6">
          <Link to="/">
            <IconArrowLeft size={16} />
            Retour à l&apos;accueil
          </Link>
        </Button>
      </div>
    </div>
  );
}
