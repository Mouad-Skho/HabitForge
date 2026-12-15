import { createBrowserRouter } from "react-router-dom";
import AppLayout from "./app/layout";
import AuthLayout from "./app/auth/layout";
import LoginPage from "./app/auth/login/page";
import RegisterPage from "./app/auth/register/page";
import DashboardPage from "./app/page";
import HabitsPage from "./app/habits/page";
import NewHabitPage from "./app/habits/new/page";
import EditHabitPage from "./app/habits/[id]/edit/page";
import HabitDetailPage from "./app/habits/[id]/page";
import AnalyticsPage from "./app/analytics/page";
import SettingsPage from "./app/settings/page";
import CoachPage from "./app/coach/page";
import NotFoundPage from "./app/not-found";
import { ProtectedRoute } from "./components/ProtectedRoute";

export const router = createBrowserRouter([
  {
    path: "/auth",
    element: <AuthLayout />,
    children: [
      { path: "login", element: <LoginPage /> },
      { path: "register", element: <RegisterPage /> },
    ],
  },
  {
    path: "/",
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "habits", element: <HabitsPage /> },
      { path: "habits/new", element: <NewHabitPage /> },
      { path: "habits/:id", element: <HabitDetailPage /> },
      { path: "habits/:id/edit", element: <EditHabitPage /> },
      { path: "analytics", element: <AnalyticsPage /> },
      { path: "settings", element: <SettingsPage /> },
      { path: "coach", element: <CoachPage /> },
    ],
  },
  { path: "*", element: <NotFoundPage /> },
]);
