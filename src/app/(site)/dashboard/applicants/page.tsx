import type { Metadata } from "next";
import { ApplicantsList } from "@/components/dashboard/ApplicantsList";
import { RequireAuth } from "@/components/RequireAuth";

export const metadata: Metadata = { title: "Trouver un postulant" };

export default function ApplicantsPage() {
  return (
    <RequireAuth role="client">
      <ApplicantsList />
    </RequireAuth>
  );
}
