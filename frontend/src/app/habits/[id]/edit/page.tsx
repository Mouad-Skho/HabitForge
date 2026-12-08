import { ArrowLeft } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Card } from "@/components/ui/card";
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
    <div className="mx-auto max-w-2xl space-y-7 animate-fade-up">
      <Link
        to={`/habits/${habitId}`}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft size={16} /> Retour à l&apos;habitude
      </Link>

      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-muted-foreground">
          Ajuster
        </p>
        <h1 className="mt-2 text-4xl">Modifier l&apos;habitude</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Les changements s&apos;appliquent aux prochaines occurrences.
        </p>
      </div>

      {update.isError ? (
        <div className="rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {update.error?.message ?? "L'enregistrement a échoué. Vérifie les champs et réessaie."}
        </div>
      ) : null}

      <Card className="p-6 sm:p-8">
        <HabitForm
          initial={data?.habit}
          submitting={update.isPending}
          submitLabel="Enregistrer"
          onSubmit={(input) => update.mutate(input)}
        />
      </Card>
    </div>
  );
}
