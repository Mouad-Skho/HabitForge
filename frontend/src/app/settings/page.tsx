import { LogOut, Settings as SettingsIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "../../context/auth-context";

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/auth/login");
  }

  return (
    <div className="space-y-7">
      <section>
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
          Preferences
        </p>
        <h1 className="mt-1.5 text-3xl font-semibold tracking-tight sm:text-4xl">Settings</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Manage your account and app preferences.
        </p>
      </section>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">Account</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" value={user?.name ?? "—"} />
            <Field label="Email" value={user?.email ?? "—"} />
            <Field label="Timezone" value={user?.timezone ?? "—"} />
            <Field label="Role" value={user?.globalRole ?? "—"} />
          </dl>
        </CardContent>
      </Card>

      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center gap-3 px-6 py-12 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-mint text-primary">
            <SettingsIcon size={22} />
          </span>
          <p className="text-base font-semibold">More settings are coming soon.</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Notifications, reminders and account options will live here.
          </p>
        </CardContent>
      </Card>

      <div>
        <Button variant="outline" onClick={handleLogout}>
          <LogOut size={16} /> Log out
        </Button>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 truncate text-sm text-foreground">{value}</dd>
    </div>
  );
}
