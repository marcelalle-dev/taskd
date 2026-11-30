import type { Metadata } from "next";
import { TasksBoard } from "@/components/dashboard/TasksBoard";
import { RequireAuth } from "@/components/RequireAuth";

export const metadata: Metadata = { title: "Historiques" };

export default function HistoryPage() {
  return (
    <RequireAuth role="delegator">
      <TasksBoard mode="history" />
    </RequireAuth>
  );
}
