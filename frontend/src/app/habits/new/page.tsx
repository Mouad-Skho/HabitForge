import { ArrowLeft } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { HabitForm } from "../../../components/HabitForm";
import { habitsApi } from "../../../lib/api";
import type { HabitInput } from "../../../types";

export default function NewHabitPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const create = useMutation({
    mutationFn: (input: HabitInput) => habitsApi.create(input),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      navigate(`/habits/${res.habit.id}`);
    },
  });

  return (
    <div className="mx-auto max-w-2xl space-y-7 animate-fade-up">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft size={16} /> Retour au tableau de bord
      </Link>

      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-muted-foreground">
          Nouveau rituel
        </p>
        <h1 className="mt-2 text-4xl">Nouvelle habitude</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Commence simple : 2 minutes suffisent. Tu pourras générer une action de démarrage IA juste
          après.
        </p>
      </div>

      {create.isError ? (
        <div className="rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {create.error?.message ?? "L'enregistrement a échoué. Vérifie les champs et réessaie."}
        </div>
      ) : null}

      <Card className="p-6 sm:p-8">
        <HabitForm
          submitting={create.isPending}
          submitLabel="Créer l'habitude"
          onSubmit={(input) => create.mutate(input)}
        />
      </Card>
    </div>
  );
}
