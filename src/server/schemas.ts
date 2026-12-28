import { z } from "zod";
import { CITY_NAMES, findCity } from "@/core/domain/geo";
import { startOfTunisDay, withTunisZone } from "@/core/domain/time";
import { TRUCK_TYPES } from "@/core/domain/truck";

const TUNISIAN_PHONE = /^\+216[2-9]\d{7}$/;
const MAX_PRICE_TND = 50_000;
const MAX_WEIGHT_KG = 40_000;

z.config(z.locales.fr());

const id = z.string().min(1, "Identifiant manquant.");
const text = (label: string, max: number) =>
  z.string().trim().min(2, `${label} : 2 caractères minimum.`).max(max, `${label} : ${max} caractères maximum.`);
const price = z.coerce
  .number({ error: "Indiquez un prix." })
  .positive("Le prix doit être supérieur à 0 TND.")
  .max(MAX_PRICE_TND, "Ce prix est trop élevé.");
const weight = z.coerce
  .number({ error: "Indiquez un poids." })
  .positive("Le poids doit être supérieur à 0 kg.")
  .max(MAX_WEIGHT_KG, "Le poids maximal est de 40 000 kg.");
const optionalNote = z.string().trim().max(500, "500 caractères maximum.").optional();

const city = z.string().transform((value, ctx) => {
  const found = findCity(value);
  if (found) return found.name;
  ctx.addIssue({ code: "custom", message: `Ville inconnue. Choisissez parmi : ${CITY_NAMES.slice(0, 3).join(", ")}…` });
  return z.NEVER;
});

/** Accepts "22 123 456" or "+216 22 123 456" and stores a single form. */
export const phoneSchema = z
  .string()
  .transform((value) => value.replace(/[\s.-]/g, "").replace(/^(00216|216)?(?=\d{8}$)/, "+216"))
  .refine((value) => TUNISIAN_PHONE.test(value), "Numéro tunisien à 8 chiffres attendu, par exemple 22 123 456.");

export const passwordSchema = z
  .string()
  .min(8, "Le mot de passe doit contenir au moins 8 caractères.")
  .max(72, "Le mot de passe ne peut pas dépasser 72 caractères.");

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email("Adresse email invalide."));

export const registerSchema = z.object({
  firstName: text("Prénom", 60),
  lastName: text("Nom", 60),
  phoneNumber: phoneSchema,
  email: emailSchema,
  password: passwordSchema,
  role: z.enum(["CLIENT", "DRIVER"], { error: "Choisissez client ou chauffeur." }),
});

export const profileSchema = z.object({ name: text("Nom", 120), phoneNumber: phoneSchema });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Indiquez votre mot de passe actuel."),
  newPassword: passwordSchema,
});

export const createBookingSchema = z.object({
  tripId: id,
  cargoType: text("Marchandise", 80),
  weight,
  pickupAddress: text("Adresse d'enlèvement", 200),
  dropoffAddress: text("Adresse de livraison", 200),
  offer: price.optional(),
});

export const answerOfferSchema = z.object({
  bookingId: id,
  action: z.enum(["ACCEPT", "REJECT", "COUNTER"]),
  amount: price.optional(),
  message: optionalNote,
});

export const bookingIdSchema = z.object({ bookingId: id });
export const payBookingSchema = z.object({ bookingId: id, method: z.enum(["CASH", "ONLINE"]) });
export const reviewSchema = z.object({
  bookingId: id,
  rating: z.coerce.number().int().min(1, "Choisissez une note.").max(5),
  comment: optionalNote,
});

export const tripIdSchema = z.object({ tripId: id });
export const publishTripSchema = z
  .object({
    truckId: id,
    departureCity: city,
    arrivalCity: city,
    departureDate: z.preprocess(withTunisZone, z.coerce.date({ error: "Indiquez une date de départ." })),
    capacityAvailable: weight,
    driverProposedPrice: price,
  })
  .refine((trip) => trip.departureCity !== trip.arrivalCity, {
    message: "Les villes de départ et d'arrivée doivent être différentes.",
    path: ["arrivalCity"],
  })
  .refine((trip) => trip.departureDate >= startOfTunisDay(), {
    message: "La date de départ ne peut pas être passée.",
    path: ["departureDate"],
  });

export const truckSchema = z.object({
  id: z.string().min(1).optional(),
  vin: z.string().trim().toUpperCase().min(5, "Numéro de série : 5 caractères minimum.").max(40),
  brand: text("Marque", 40),
  model: z.string().trim().min(1, "Indiquez le modèle.").max(40),
  year: z.coerce
    .number({ error: "Indiquez l'année." })
    .int()
    .min(1980, "Année trop ancienne.")
    .max(new Date().getFullYear() + 1, "Année invalide."),
  payloadMax: z.coerce
    .number({ error: "Indiquez la charge utile." })
    .positive("La charge utile doit être supérieure à 0.")
    .max(MAX_WEIGHT_KG / 1000, "La charge utile maximale est de 40 tonnes."),
  truckType: z.enum(TRUCK_TYPES, { error: "Choisissez un type de camion." }),
});

export const approveDriverSchema = z.object({ driverId: id, documentIds: z.array(id).max(50) });
export const rejectDriverSchema = z.object({ driverId: id, note: text("Motif", 300) });
export const truckIdSchema = z.object({ truckId: id });
export const paymentIdSchema = z.object({ paymentId: id });
export const changeRoleSchema = z.object({ userId: id, role: z.enum(["CLIENT", "DRIVER", "ADMIN"]) });
