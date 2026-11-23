// Page "/dashboard/applicants/<id>" : le profil d'un postulant vu par le client.
// [applicantId] = partie variable de l'URL (voir delegate/[offerId]/page.tsx).
import type { Metadata } from "next";
import { ApplicantProfile } from "@/components/dashboard/ApplicantProfile";
import { RequireAuth } from "@/components/RequireAuth";

export const metadata: Metadata = { title: "Profil du postulant" };

type Props = { params: Promise<{ applicantId: string }> };

export default async function ApplicantPage({ params }: Props) {
  const { applicantId } = await params;
  return (
    <RequireAuth role="client">
      <ApplicantProfile applicantId={applicantId} />
    </RequireAuth>
  );
}
