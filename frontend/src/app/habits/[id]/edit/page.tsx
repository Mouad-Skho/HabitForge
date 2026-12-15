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

  if (isLoading) return <Spinner label="Loading..." />;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        to={`/habits/${habitId}`}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft size={16} /> Back to habit
      </Link>

      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
          Adjust
        </p>
        <h1 className="mt-1.5 text-3xl font-semibold tracking-tight sm:text-4xl">Edit habit</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Changes apply to upcoming occurrences.
        </p>
      </div>

      {update.isError ? (
        <div className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {update.error?.message ?? "Saving failed. Check the fields and try again."}
        </div>
      ) : null}

      <Card className="p-6 sm:p-8">
        <HabitForm
          initial={data?.habit}
          submitting={update.isPending}
          submitLabel="Save changes"
          onSubmit={(input) => update.mutate(input)}
        />
      </Card>
    </div>
  );
}
