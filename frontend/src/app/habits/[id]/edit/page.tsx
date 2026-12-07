import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import { HabitForm } from "../../../../components/HabitForm";
import { Spinner } from "../../../../components/Spinner";
import { habitsApi } from "../../../../lib/api";
import type { HabitInput } from "../../../../types";

export default function EditHabitPage() {
  const { id } = useParams();
  const habitId = id ?? "";
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["habit", habitId],
    queryFn: () => habitsApi.get(habitId),
    enabled: Boolean(habitId),
  });

  const update = useMutation({
    mutationFn: (input: HabitInput) => habitsApi.update(habitId, input),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["habit", habitId] });
      navigate(`/habits/${res.habit.id}`);
    },
  });

  if (isLoading) return <Spinner label="Chargement..." />;

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Modifier l'habitude</h1>

      {update.isError ? (
        <p className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">
          L'enregistrement a échoué. Vérifie les champs et réessaie.
        </p>
      ) : null}

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <HabitForm
          initial={data?.habit}
          submitting={update.isPending}
          submitLabel="Enregistrer"
          onSubmit={(input) => update.mutate(input)}
        />
      </div>
    </div>
  );
}
