import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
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
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Nouvelle habitude</h1>

      {create.isError ? (
        <p className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">
          L'enregistrement a échoué. Vérifie les champs et réessaie.
        </p>
      ) : null}

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <HabitForm
          submitting={create.isPending}
          submitLabel="Créer l'habitude"
          onSubmit={(input) => create.mutate(input)}
        />
      </div>
    </div>
  );
}
