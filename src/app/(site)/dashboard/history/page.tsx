import type { Metadata } from "next";
import { TasksBoard } from "@/components/dashboard/TasksBoard";

export const metadata: Metadata = { title: "Historiques" };

export default function HistoryPage() {
  return <TasksBoard mode="history" />;
}
