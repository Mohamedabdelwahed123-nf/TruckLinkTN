import type { Metadata } from "next";
import { LegalPage } from "@/components/shell/legal-page";

export const metadata: Metadata = { title: "Confidentialité" };

const SECTIONS = [
  ["Données enregistrées", "Votre nom, email, téléphone et réservations. Pour les chauffeurs, aussi les camions et les documents envoyés pour la vérification."],
  ["Qui les voit", "Les documents d'un chauffeur sont visibles uniquement par lui et par l'équipe de vérification. Les numéros de téléphone sont échangés une fois la réservation payée."],
  ["Mots de passe", "Ils sont chiffrés de façon irréversible. Personne chez TruckGo ne peut les lire."],
  ["Cookies", "Un seul cookie sert à garder votre session ouverte. Aucun suivi publicitaire."],
] as const;

export default function PrivacyPage() {
  return <LegalPage title="Confidentialité" sections={SECTIONS} />;
}
