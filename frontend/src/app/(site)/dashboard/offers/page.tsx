import type { Metadata } from "next";
import { OffersList } from "@/components/dashboard/OffersList";
import { RequireAuth } from "@/components/RequireAuth";

export const metadata: Metadata = { title: "Mes offres" };

export default function OffersPage() {
  return (
    <RequireAuth role="delegator">
      <OffersList />
    </RequireAuth>
  );
}
