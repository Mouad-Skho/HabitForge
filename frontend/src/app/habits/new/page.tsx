import { IconArrowLeft } from "@tabler/icons-react";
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
    <div className="mx-auto max-w-xl space-y-5">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <IconArrowLeft size={16} /> Retour au tableau de bord
      </Link>

      <div>
        <h1 className="text-2xl font-semibold">Nouvelle habitude</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Commence simple : 2 minutes suffisent. Tu pourras générer une action de démarrage IA
          juste après.
        </p>
      </div>

      {create.isError ? (
        <div className="rounded-md border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {create.error?.message ?? "L'enregistrement a échoué. Vérifie les champs et réessaie."}
        </div>
      ) : null}

      <Card className="p-5">
        <HabitForm
          submitting={create.isPending}
          submitLabel="Créer l'habitude"
          onSubmit={(input) => create.mutate(input)}
        />
      </Card>
    </div>
  );
}
