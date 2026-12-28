/** Accounts for the local database only. See docs/COMPTES.md. */
export interface DemoPasswords {
  readonly demo: string;
  readonly admin: string;
}

export const LOCAL_PASSWORDS: DemoPasswords = { demo: "camion-local", admin: "admin-local" };

export const ADMIN = { name: "Admin TruckGo", email: "admin@truckgo.tn", phoneNumber: "+21671000001" };

export const CLIENTS = [
  { name: "Mohamed Client", email: "client@truckgo.tn", phoneNumber: "+21622100001" },
  { name: "Amel Trabelsi", email: "amel@truckgo.tn", phoneNumber: "+21622100002" },
  { name: "Huilerie du Sahel", email: "sahel@truckgo.tn", phoneNumber: "+21622100003" },
  { name: "Youssef Gharbi", email: "youssef@truckgo.tn", phoneNumber: "+21622100004" },
  { name: "Carthage Matériaux", email: "carthage@truckgo.tn", phoneNumber: "+21622100005" },
] as const;

interface SeedTruck {
  readonly vin: string;
  readonly brand: string;
  readonly model: string;
  readonly year: number;
  readonly payloadMax: number;
  readonly truckType: string;
}

interface SeedDriver {
  readonly name: string;
  readonly email: string;
  readonly phoneNumber: string;
  /** "waiting": complete file to be checked by the admin. "started": onboarding not finished. */
  readonly file: "verified" | "waiting" | "started";
  readonly rating: number;
  readonly totalTrips: number;
  readonly trucks: readonly SeedTruck[];
}

export const DRIVERS: readonly SeedDriver[] = [
  {
    name: "Sami Chauffeur", email: "driver@truckgo.tn", phoneNumber: "+21655200001", file: "verified", rating: 4.8, totalTrips: 156,
    trucks: [
      { vin: "VLUR4X20009100001", brand: "Scania", model: "R 450", year: 2022, payloadMax: 24, truckType: "Bâché" },
      { vin: "WDB96340310200002", brand: "Mercedes-Benz", model: "Actros 1845", year: 2021, payloadMax: 22, truckType: "Frigorifique" },
    ],
  },
  {
    name: "Karim Mansouri", email: "karim@truckgo.tn", phoneNumber: "+21655200002", file: "verified", rating: 4.6, totalTrips: 93,
    trucks: [{ vin: "YV2RT40A0KB300003", brand: "Volvo", model: "FH 460", year: 2020, payloadMax: 25, truckType: "Plateau" }],
  },
  {
    name: "Nizar Ben Salah", email: "nizar@truckgo.tn", phoneNumber: "+21655200003", file: "verified", rating: 4.9, totalTrips: 212,
    trucks: [{ vin: "WMA06XZZ1LP400004", brand: "MAN", model: "TGX 18.470", year: 2023, payloadMax: 26, truckType: "Frigorifique" }],
  },
  {
    name: "Leila Jaziri", email: "leila@truckgo.tn", phoneNumber: "+21655200004", file: "verified", rating: 4.7, totalTrips: 68,
    trucks: [{ vin: "ZCFC670D005500005", brand: "Iveco", model: "S-Way 480", year: 2022, payloadMax: 23, truckType: "Citerne" }],
  },
  {
    name: "Hatem Zouari", email: "hatem@truckgo.tn", phoneNumber: "+21655200005", file: "verified", rating: 4.3, totalTrips: 41,
    trucks: [{ vin: "VF622AXA000600006", brand: "Renault", model: "T High 480", year: 2019, payloadMax: 24, truckType: "Bâché" }],
  },
  {
    name: "Walid Ferjani", email: "walid@truckgo.tn", phoneNumber: "+21655200006", file: "waiting", rating: 0, totalTrips: 0,
    trucks: [{ vin: "XLRTE47MS0G700007", brand: "DAF", model: "XF 480", year: 2021, payloadMax: 24, truckType: "Bâché" }],
  },
  { name: "Rania Khelifi", email: "rania@truckgo.tn", phoneNumber: "+21655200007", file: "started", rating: 0, totalTrips: 0, trucks: [] },
];

/** [from, to, days from today, hour, free kg, price multiplier on the recommended price] */
export const ROUTES: readonly (readonly [string, string, number, number, number, number])[] = [
  ["Tunis", "Sfax", 1, 6, 18000, 0.92], ["Tunis", "Sfax", 2, 7, 12000, 0.88], ["Tunis", "Sfax", 4, 5, 22000, 1.06],
  ["Sfax", "Tunis", 1, 14, 9000, 0.95], ["Sfax", "Tunis", 3, 6, 20000, 0.85], ["Tunis", "Sousse", 1, 8, 8000, 0.9],
  ["Tunis", "Sousse", 3, 9, 15000, 0.97], ["Sousse", "Tunis", 2, 15, 11000, 0.82], ["Bizerte", "Sfax", 2, 5, 21000, 0.94],
  ["Tunis", "Gabès", 2, 4, 16000, 0.91], ["Gabès", "Tunis", 5, 6, 23000, 0.87], ["Tunis", "Tozeur", 3, 4, 10000, 1.02],
  ["Sfax", "Médenine", 1, 7, 14000, 0.93], ["Nabeul", "Kairouan", 1, 10, 6000, 0.89], ["Tunis", "Béja", 2, 11, 7000, 0.96],
  ["Ben Arous", "Gafsa", 4, 5, 19000, 0.9], ["Sousse", "Tataouine", 5, 4, 17000, 0.98], ["Tunis", "Kasserine", 6, 6, 13000, 0.86],
  ["Bizerte", "Tunis", 1, 16, 5000, 0.8], ["Monastir", "Sfax", 3, 8, 9500, 0.93], ["Le Kef", "Tunis", 4, 7, 12500, 0.88],
  ["Tunis", "Jendouba", 5, 8, 15500, 0.91], ["Sfax", "Sousse", 6, 9, 20500, 0.84], ["Mahdia", "Tunis", 2, 13, 8500, 0.95],
];
