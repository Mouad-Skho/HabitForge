import "dotenv/config";
import request from "supertest";
import { app } from "../src/app.js";

const email = `test_${Date.now()}@habitforge.test`;
const agent = request(app);

const reg = await agent
  .post("/api/auth/register")
  .send({ name: "Test User", email, password: "Password123!", timezone: "Africa/Casablanca" });
console.log("register:", reg.status, reg.status === 201 ? "OK" : JSON.stringify(reg.body));
if (reg.status !== 201) process.exit(1);

const token = reg.body.token as string;
const auth = { Authorization: `Bearer ${token}` };

const create = await agent.post("/api/habits").set(auth).send({
  title: "Lire 10 pages",
  goal: "Lire chaque jour",
  frequency: "DAILY",
  scheduledDays: [],
  scheduledTime: "08:00",
  preferredTime: "MORNING",
});
console.log("createHabit:", create.status, create.body?.habit?.id ?? JSON.stringify(create.body));
if (create.status !== 201) process.exit(1);
const habitId = create.body.habit.id as string;

const ci = await agent
  .post(`/api/habits/${habitId}/check-ins`)
  .set(auth)
  .send({ status: "FULL_COMPLETED" });
console.log("checkIn:", ci.status, "streak =", ci.body?.habit?.currentStreak);

const dash = await agent.get("/api/dashboard/summary").set(auth);
console.log(
  "dashboard:",
  dash.status,
  JSON.stringify({
    totalHabits: dash.body.totalHabits,
    todayCompleted: dash.body.todayCompleted,
    bestCurrentStreak: dash.body.bestCurrentStreak,
  }),
);

const list = await agent.get("/api/habits").set(auth);
console.log("listHabits:", list.status, "count =", list.body?.habits?.length);

console.log("FLOW_OK");
process.exit(0);
