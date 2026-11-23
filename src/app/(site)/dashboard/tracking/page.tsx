import type { Metadata } from "next";
import { TasksBoard } from "@/components/dashboard/TasksBoard";

export const metadata: Metadata = { title: "Suivi de tâches" };

export default function TrackingPage() {
  return <TasksBoard mode="tracking" />;
}
