export interface City {
  readonly name: string;
  readonly lat: number;
  readonly lng: number;
}

export interface TripEstimate {
  readonly distanceKm: number;
  readonly durationHours: number;
}

const EARTH_RADIUS_KM = 6371;
/** Roads are longer than the straight line; this factor matches the main Tunisian routes. */
const ROAD_FACTOR = 1.16;
const AVERAGE_TRUCK_SPEED_KMH = 65;

export const CITIES: readonly City[] = [
  { name: "Ariana", lat: 36.8625, lng: 10.1956 },
  { name: "Béja", lat: 36.7256, lng: 9.1817 },
  { name: "Ben Arous", lat: 36.7531, lng: 10.2189 },
  { name: "Bizerte", lat: 37.2744, lng: 9.8739 },
  { name: "Gabès", lat: 33.8815, lng: 10.0982 },
  { name: "Gafsa", lat: 34.425, lng: 8.7842 },
  { name: "Jendouba", lat: 36.5011, lng: 8.7803 },
  { name: "Kairouan", lat: 35.6781, lng: 10.0963 },
  { name: "Kasserine", lat: 35.1676, lng: 8.8365 },
  { name: "Kébili", lat: 33.7044, lng: 8.969 },
  { name: "Le Kef", lat: 36.1742, lng: 8.7049 },
  { name: "Mahdia", lat: 35.5047, lng: 11.0622 },
  { name: "Manouba", lat: 36.8101, lng: 10.0956 },
  { name: "Médenine", lat: 33.3549, lng: 10.5055 },
  { name: "Monastir", lat: 35.7643, lng: 10.8113 },
  { name: "Nabeul", lat: 36.4561, lng: 10.7376 },
  { name: "Sfax", lat: 34.7406, lng: 10.7603 },
  { name: "Sidi Bouzid", lat: 35.0382, lng: 9.4849 },
  { name: "Siliana", lat: 36.0849, lng: 9.3708 },
  { name: "Sousse", lat: 35.8256, lng: 10.6084 },
  { name: "Tataouine", lat: 32.9297, lng: 10.4518 },
  { name: "Tozeur", lat: 33.9197, lng: 8.1335 },
  { name: "Tunis", lat: 36.8065, lng: 10.1815 },
  { name: "Zaghouan", lat: 36.4029, lng: 10.1429 },
];

export const CITY_NAMES: readonly string[] = CITIES.map((city) => city.name);

/** Spellings already present in stored trips. */
const ALIASES: Readonly<Record<string, string>> = { kef: "le kef" };

function normalize(value: string): string {
  const key = value.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return ALIASES[key] ?? key;
}

export function findCity(name: string): City | undefined {
  const wanted = normalize(name);
  return CITIES.find((city) => normalize(city.name) === wanted);
}

function haversineKm(a: City, b: City): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

export function estimateTrip(from: string, to: string): TripEstimate | null {
  const start = findCity(from);
  const end = findCity(to);
  if (!start || !end) return null;

  const distanceKm = Math.round(haversineKm(start, end) * ROAD_FACTOR);
  const durationHours = Math.round((distanceKm / AVERAGE_TRUCK_SPEED_KMH) * 10) / 10;
  return { distanceKm, durationHours };
}
