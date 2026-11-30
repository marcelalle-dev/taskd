// Page "/dashboard/offers/<id>" : le détail d'une offre et de ses tâches.
import type { Metadata } from "next";
import { OfferDetail } from "@/components/dashboard/OfferDetail";
import { RequireAuth } from "@/components/RequireAuth";

export const metadata: Metadata = { title: "Détail de l'offre" };

type Props = { params: Promise<{ offerId: string }> };

export default async function OfferDetailPage({ params }: Props) {
  const { offerId } = await params;
  return (
    <RequireAuth role="delegator">
      <OfferDetail offerId={offerId} />
    </RequireAuth>
  );
}
