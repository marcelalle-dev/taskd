// Page "/tasks" : "Chercher une tâche", ouverte à tous (même sans compte).
import type { Metadata } from "next";
import { TaskSearch } from "@/components/TaskSearch";

export const metadata: Metadata = { title: "Chercher une tâche" };

export default function TasksPage() {
  return <TaskSearch />;
}
