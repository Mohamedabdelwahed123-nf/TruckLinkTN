import type { Metadata } from "next";
import { LegalPage } from "@/components/shell/legal-page";
import { COMMISSION_RATE } from "@/core/domain/money";

export const metadata: Metadata = { title: "Conditions d'utilisation" };

const SECTIONS = [
  ["Rôle de TruckGo", "TruckGo met en relation des clients et des chauffeurs indépendants. Le transport est réalisé par le chauffeur."],
  ["Prix et commission", `Le client paie le prix convenu avec le chauffeur, sans supplément. TruckGo garde ${COMMISSION_RATE * 100} % de ce prix, déduits de la part du chauffeur.`],
  ["Annulation", "Une réservation peut être annulée tant qu'elle n'est pas payée. Un trajet dont une réservation est payée ne peut plus être annulé par le chauffeur."],
  ["Marchandises", "Le client déclare la nature et le poids réels de sa marchandise. Les produits interdits par la loi tunisienne sont refusés."],
] as const;

export default function TermsPage() {
  return <LegalPage title="Conditions d'utilisation" sections={SECTIONS} />;
}
