export interface StopSuggestion {
  places: string[];
  food: string[];
  tip: string;
}

const CATALOG: Record<string, StopSuggestion> = {
  delhi: {
    places: ["India Gate", "Humayun's Tomb", "Chandni Chowk"],
    food: ["Chole bhature", "Butter chicken", "Parathas at a parathe wali gali"],
    tip: "Keep a buffer for traffic when catching a train from Nizamuddin or New Delhi station.",
  },
  jaipur: {
    places: ["Hawa Mahal", "Amber Fort", "City Palace"],
    food: ["Dal baati churma", "Pyaaz kachori", "Lassi"],
    tip: "Amber Fort is easiest in the morning; old city shops stay lively after sunset.",
  },
  ajmer: {
    places: ["Ajmer Sharif Dargah", "Ana Sagar Lake", "Adhai Din Ka Jhonpra"],
    food: ["Kheer", "Mughlai kebabs", "Rajasthani thali"],
    tip: "Dargah lanes are dense — plan a short, respectful visit and keep valuables close.",
  },
  pushkar: {
    places: ["Pushkar Lake", "Brahma Temple", "Savitri Temple viewpoint"],
    food: ["Malpua", "Vegetarian thalis", "Lassi"],
    tip: "Pushkar is a temple town — alcohol and meat are typically not sold in the main bazaar.",
  },
  udaipur: {
    places: ["City Palace", "Lake Pichola", "Saheliyon ki Bari"],
    food: ["Laal maas (if you eat meat)", "Gatte ki sabzi", "Sunset chai by the lake"],
    tip: "A lake-facing evening is the classic Udaipur move; boats get busy at sunset.",
  },
};

const GENERIC: StopSuggestion = {
  places: ["Old town walk", "A local market", "A sunset viewpoint"],
  food: ["Regional thali", "Street snack the locals queue for", "Chai stop"],
  tip: "Ask the hotel desk what is open today — festival days change hours fast.",
};

export function suggestionsFor(stopName: string): StopSuggestion {
  const key = stopName.trim().toLowerCase();
  return CATALOG[key] ?? GENERIC;
}
