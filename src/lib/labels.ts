import type { ExpenseCategory, TravelMode } from "./types";

export const MODE_LABELS: Record<TravelMode, string> = {
  car: "Car / cab",
  bus: "Bus",
  train: "Train",
  flight: "Flight",
  bike: "Bike / two-wheeler",
  walk: "Walking",
};

export const MODE_EMOJI: Record<TravelMode, string> = {
  car: "🚗",
  bus: "🚌",
  train: "🚆",
  flight: "✈️",
  bike: "🛵",
  walk: "🚶",
};

export const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  stay: "Stay",
  food: "Food",
  transport: "Transport",
  activities: "Activities",
  shopping: "Shopping",
  other: "Other",
};

export const CATEGORY_EMOJI: Record<ExpenseCategory, string> = {
  stay: "🏨",
  food: "🍽️",
  transport: "🚕",
  activities: "🎟️",
  shopping: "🛍️",
  other: "📦",
};
