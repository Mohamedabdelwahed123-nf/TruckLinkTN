import type { BookingStatus, PaymentMethod, Prisma, PrismaClient, SettlementStatus, TripStatus } from "@prisma/client";
import { hash } from "bcryptjs";
import { estimateTrip } from "../../src/core/domain/geo";
import { splitPayment } from "../../src/core/domain/money";
import { PricingService } from "../../src/core/services/pricing.service";
import { assertLocalDatabase } from "../../src/lib/database-url";
import { ADMIN, CLIENTS, DRIVERS, LOCAL_PASSWORDS, ROUTES, type DemoPasswords } from "./data";
import { createSpecimen, type SaveDocument } from "./specimen";

const HASH_ROUNDS = 10;
const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const DOCUMENT_TYPES = ["CIN_FRONT", "CIN_BACK", "DRIVING_LICENSE", "VEHICLE_REGISTRATION", "INSURANCE"] as const;
const DOCUMENTS_STARTED = 2;

const pricing = new PricingService();

function at(daysFromNow: number, hour: number): Date {
  const date = new Date(Date.now() + daysFromNow * DAY_MS);
  date.setHours(hour, 0, 0, 0);
  return date;
}

function tripData(from: string, to: string, departureDate: Date, capacityAvailable: number, ratio: number) {
  const estimate = estimateTrip(from, to);
  const recommendedMaxPrice = pricing.calculateRecommendedMaxPrice({ departureCity: from, arrivalCity: to, weight: capacityAvailable });
  return {
    departureCity: from,
    arrivalCity: to,
    departureDate,
    arrivalDate: new Date(departureDate.getTime() + (estimate?.durationHours ?? 0) * HOUR_MS),
    capacityAvailable,
    estimatedDistanceKm: estimate?.distanceKm,
    recommendedMaxPrice,
    driverProposedPrice: Math.round((recommendedMaxPrice * ratio) / 5) * 5,
  };
}

async function seedPeople(prisma: PrismaClient, save: SaveDocument, passwords: DemoPasswords) {
  const [password, adminPassword] = await Promise.all([hash(passwords.demo, HASH_ROUNDS), hash(passwords.admin, HASH_ROUNDS)]);
  await prisma.user.create({ data: { ...ADMIN, password: adminPassword, role: "ADMIN" } });
  for (const client of CLIENTS) await prisma.user.create({ data: { ...client, password, role: "CLIENT" } });

  for (const { trucks, file, rating, totalTrips, ...person } of DRIVERS) {
    const types = file === "started" ? DOCUMENT_TYPES.slice(0, DOCUMENTS_STARTED) : DOCUMENT_TYPES;
    const documents = await Promise.all(
      types.map(async (type) => ({
        type,
        url: await createSpecimen(save, type, person.name),
        status: file === "verified" ? ("VALID" as const) : ("PENDING" as const),
      })),
    );
    await prisma.user.create({
      data: {
        ...person,
        password,
        role: "DRIVER",
        driverProfile: {
          create: {
            isVerified: file === "verified",
            rating,
            totalTrips,
            documents: { create: documents },
            trucks: { create: trucks.map((truck) => ({ ...truck, isVerified: file === "verified" })) },
          },
        },
      },
    });
  }
}

/** Keeps the search page alive: open trips always start from today. */
export async function seedOpenTrips(prisma: PrismaClient): Promise<void> {
  const trucks = await prisma.truck.findMany({ where: { driver: { isVerified: true } }, orderBy: { vin: "asc" } });
  await prisma.trip.createMany({
    data: ROUTES.map(([from, to, day, hour, capacity, ratio], index) => {
      const truck = trucks[index % trucks.length];
      return { ...tripData(from, to, at(day, hour), capacity, ratio), driverId: truck.driverId, truckId: truck.id };
    }),
  });
}

interface Story {
  readonly client: string;
  readonly driver?: string;
  readonly route: readonly [string, string];
  readonly day: number;
  readonly tripStatus?: TripStatus;
  readonly status: BookingStatus;
  readonly cargo: readonly [string, number];
  readonly price: number;
  readonly offers?: readonly (readonly ["CLIENT" | "DRIVER", number, string?])[];
  readonly payment?: readonly [PaymentMethod, SettlementStatus];
  readonly review?: readonly [number, string];
}

const ME = "client@truckgo.tn";

/** One booking in every possible state for the demo client and driver. */
const STORIES: readonly Story[] = [
  { client: ME, route: ["Tunis", "Gabès"], day: 3, status: "PENDING_NEGOTIATION", cargo: ["Électroménager", 3500], price: 560, offers: [["CLIENT", 480, "Départ souple dans la journée."], ["DRIVER", 530, "Je peux descendre à 530, péage compris."]] },
  { client: ME, route: ["Tunis", "Kairouan"], day: 2, status: "PENDING_NEGOTIATION", cargo: ["Carrelage", 6000], price: 390, offers: [["CLIENT", 330]] },
  { client: ME, driver: "nizar@truckgo.tn", route: ["Bizerte", "Sousse"], day: 2, status: "CONFIRMED", cargo: ["Produits laitiers", 4200], price: 410 },
  { client: ME, route: ["Tunis", "Sfax"], day: 0, tripStatus: "IN_PROGRESS", status: "IN_TRANSIT", cargo: ["Pièces automobiles", 5200], price: 620, payment: ["ONLINE", "PENDING"] },
  { client: ME, route: ["Sousse", "Tunis"], day: -4, tripStatus: "COMPLETED", status: "DELIVERED", cargo: ["Textile", 2800], price: 340, payment: ["CASH", "PENDING"] },
  { client: ME, driver: "karim@truckgo.tn", route: ["Sfax", "Tunis"], day: -12, tripStatus: "COMPLETED", status: "DELIVERED", cargo: ["Huile d'olive", 8000], price: 540, payment: ["ONLINE", "SETTLED"], review: [5, "Ponctuel et très soigneux, je recommande."] },
  { client: ME, driver: "hatem@truckgo.tn", route: ["Tunis", "Béja"], day: -8, status: "CANCELLED", cargo: ["Mobilier", 1500], price: 210 },
  { client: "amel@truckgo.tn", route: ["Tunis", "Sfax"], day: 1, status: "PENDING_NEGOTIATION", cargo: ["Papeterie", 2600], price: 480, offers: [["CLIENT", 400, "Client régulier, plusieurs envois à venir."]] },
  { client: "sahel@truckgo.tn", route: ["Sfax", "Bizerte"], day: 1, status: "PAID", cargo: ["Huile d'olive", 11000], price: 760, payment: ["CASH", "PENDING"] },
  { client: "carthage@truckgo.tn", route: ["Ben Arous", "Gafsa"], day: -6, tripStatus: "COMPLETED", status: "DELIVERED", cargo: ["Ciment", 18000], price: 890, payment: ["ONLINE", "SETTLED"], review: [5, "Livraison en avance."] },
  { client: "youssef@truckgo.tn", route: ["Nabeul", "Sfax"], day: -9, tripStatus: "COMPLETED", status: "DELIVERED", cargo: ["Agrumes", 9000], price: 470, payment: ["CASH", "SETTLED"], review: [4, "Bon contact."] },
  { client: "sahel@truckgo.tn", route: ["Mahdia", "Tunis"], day: -15, tripStatus: "COMPLETED", status: "DELIVERED", cargo: ["Conserves", 7000], price: 430, payment: ["ONLINE", "SETTLED"], review: [5, "Très professionnel."] },
  { client: "amel@truckgo.tn", driver: "leila@truckgo.tn", route: ["Tunis", "Monastir"], day: -3, tripStatus: "COMPLETED", status: "DELIVERED", cargo: ["Produits d'entretien", 6000], price: 360, payment: ["ONLINE", "PENDING"], review: [5, "Parfait du début à la fin."] },
];

async function seedStory(prisma: PrismaClient, story: Story): Promise<void> {
  const [client, driver] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { email: story.client } }),
    prisma.driverProfile.findFirstOrThrow({ where: { user: { email: story.driver ?? "driver@truckgo.tn" } }, include: { trucks: { orderBy: { vin: "asc" } } } }),
  ]);
  const inProgress = story.tripStatus === "IN_PROGRESS";
  const departure = inProgress ? new Date(Date.now() - 1.5 * HOUR_MS) : at(story.day, 7);
  const bookedAt = new Date(Math.min(departure.getTime() - 2 * DAY_MS, Date.now() - 3 * HOUR_MS));
  const [cargoType, weight] = story.cargo;
  const agreed = !["PENDING_NEGOTIATION", "NEGOTIATION_FAILED"].includes(story.status);

  const trip = await prisma.trip.create({
    data: {
      ...tripData(story.route[0], story.route[1], departure, Math.max(20_000 - weight, 1000), 0.9),
      driverProposedPrice: story.price,
      driverId: driver.id,
      truckId: driver.trucks[0].id,
      status: story.tripStatus ?? "AVAILABLE",
      currentLocation: inProgress ? { startedAt: departure.toISOString() } : undefined,
    },
  });
  if (inProgress) await prisma.truck.update({ where: { id: trip.truckId }, data: { status: "ON_TRIP" } });

  const booking = await prisma.booking.create({
    data: {
      clientId: client.id,
      tripId: trip.id,
      cargoType,
      weight,
      pickupAddress: `Zone industrielle, ${story.route[0]}`,
      dropoffAddress: `Dépôt central, ${story.route[1]}`,
      status: story.status,
      requestedPrice: story.offers?.[0][1] ?? story.price,
      agreedPrice: agreed ? story.price : null,
      createdAt: bookedAt,
      payment: story.payment && { create: paymentData(story, bookedAt) },
      review: story.review && {
        create: { authorId: client.id, targetId: driver.userId, rating: story.review[0], comment: story.review[1] },
      },
    },
  });
  if (story.offers) await seedOffers(prisma, booking.id, story.offers);
}

function paymentData(story: Story, createdAt: Date): Prisma.PaymentUncheckedCreateWithoutBookingInput {
  const [paymentMethod, settlementStatus] = story.payment ?? ["ONLINE", "PENDING"];
  const { amount, commission } = splitPayment(story.price);
  const received = paymentMethod === "ONLINE" || story.status === "DELIVERED";
  return { amount, adminCommission: commission, paymentMethod, settlementStatus, status: received ? "SUCCESS" : "PENDING", createdAt };
}

async function seedOffers(prisma: PrismaClient, bookingId: string, offers: NonNullable<Story["offers"]>): Promise<void> {
  const last = offers.length - 1;
  await prisma.priceNegotiation.create({
    data: {
      bookingId,
      offers: {
        create: offers.map(([proposedBy, amount, message], index) => ({
          proposedBy,
          amount,
          message,
          status: index === last ? "PENDING" : "COUNTERED",
          createdAt: new Date(Date.now() - (offers.length - index) * HOUR_MS),
        })),
      },
    },
  });
}

/** The caller must have checked that the database is empty and meant for mock data. */
export async function seedDemo(prisma: PrismaClient, options: { save: SaveDocument; passwords: DemoPasswords }): Promise<void> {
  await seedPeople(prisma, options.save, options.passwords);
  await seedOpenTrips(prisma);
  for (const story of STORIES) await seedStory(prisma, story);
}

export async function seedDatabase(prisma: PrismaClient, options: { url: string; save: SaveDocument }): Promise<void> {
  assertLocalDatabase(options.url);
  await seedDemo(prisma, { save: options.save, passwords: LOCAL_PASSWORDS });
}
