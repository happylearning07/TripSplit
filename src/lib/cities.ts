export interface CityCoord {
  name: string;
  lat: number;
  lng: number;
}

export const CITY_COORDS: CityCoord[] = [
  { name: "Delhi", lat: 28.6139, lng: 77.209 },
  { name: "New Delhi", lat: 28.6139, lng: 77.209 },
  { name: "Jaipur", lat: 26.9124, lng: 75.7873 },
  { name: "Ajmer", lat: 26.4499, lng: 74.6399 },
  { name: "Pushkar", lat: 26.4897, lng: 74.5511 },
  { name: "Udaipur", lat: 24.5854, lng: 73.7125 },
  { name: "Jodhpur", lat: 26.2389, lng: 73.0243 },
  { name: "Jaisalmer", lat: 26.9157, lng: 70.9083 },
  { name: "Agra", lat: 27.1767, lng: 78.0081 },
  { name: "Mumbai", lat: 19.076, lng: 72.8777 },
  { name: "Pune", lat: 18.5204, lng: 73.8567 },
  { name: "Goa", lat: 15.2993, lng: 74.124 },
  { name: "Bengaluru", lat: 12.9716, lng: 77.5946 },
  { name: "Bangalore", lat: 12.9716, lng: 77.5946 },
  { name: "Chennai", lat: 13.0827, lng: 80.2707 },
  { name: "Hyderabad", lat: 17.385, lng: 78.4867 },
  { name: "Kolkata", lat: 22.5726, lng: 88.3639 },
  { name: "Varanasi", lat: 25.3176, lng: 82.9739 },
  { name: "Rishikesh", lat: 30.0869, lng: 78.2676 },
  { name: "Manali", lat: 32.2396, lng: 77.1887 },
  { name: "Leh", lat: 34.1526, lng: 77.5771 },
  { name: "Patna", lat: 25.5941, lng: 85.1376 },
];

export function lookupCity(name: string): CityCoord | null {
  const key = name.trim().toLowerCase();
  return CITY_COORDS.find((c) => c.name.toLowerCase() === key) ?? null;
}

export function haversineKm(a: CityCoord, b: CityCoord): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

const SPEED_KMH: Record<string, number> = {
  walk: 5,
  bike: 35,
  car: 50,
  bus: 45,
  train: 70,
  flight: 700,
};

export function estimateTravelHours(distanceKm: number, mode: string): number {
  const speed = SPEED_KMH[mode] ?? 50;
  return Math.round((distanceKm / speed) * 10) / 10;
}
