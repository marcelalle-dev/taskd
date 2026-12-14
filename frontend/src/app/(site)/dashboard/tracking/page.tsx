import type { Metadata } from "next";
import { TasksBoard } from "@/components/dashboard/TasksBoard";
import { RequireAuth } from "@/components/RequireAuth";

export const metadata: Metadata = { title: "Suivi de tâches" };

export default function TrackingPage() {
  return (
    <RequireAuth role="delegator">
      <TasksBoard mode="tracking" />
    </RequireAuth>
  );
}
