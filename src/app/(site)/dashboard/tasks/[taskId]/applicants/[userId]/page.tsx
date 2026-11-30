// Page "/dashboard/tasks/<tâche>/applicants/<utilisateur>" : profil d'un candidat vu par le délégueur.
import type { Metadata } from "next";
import { ApplicantProfile } from "@/components/dashboard/ApplicantProfile";
import { RequireAuth } from "@/components/RequireAuth";

export const metadata: Metadata = { title: "Profil du candidat" };

type Props = { params: Promise<{ taskId: string; userId: string }> };

export default async function ApplicantPage({ params }: Props) {
  const { taskId, userId } = await params;
  return (
    <RequireAuth role="delegator">
      <ApplicantProfile taskId={taskId} userId={userId} />
    </RequireAuth>
  );
}
