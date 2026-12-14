// Page "/tasks/<tâche>" : détail d'une tâche ouverte et candidature.
import type { Metadata } from "next";
import { OpenTaskView } from "@/components/OpenTaskView";
import { RequireAuth } from "@/components/RequireAuth";

export const metadata: Metadata = { title: "Détail de la tâche" };

type Props = { params: Promise<{ taskId: string }> };

export default async function OpenTaskPage({ params }: Props) {
  const { taskId } = await params;
  return (
    <RequireAuth>
      <OpenTaskView taskId={taskId} />
    </RequireAuth>
  );
}
