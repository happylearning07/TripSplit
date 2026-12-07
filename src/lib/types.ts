export const TRAVEL_MODES = [
  "car",
  "bus",
  "train",
  "flight",
  "bike",
  "walk",
] as const;

export type TravelMode = (typeof TRAVEL_MODES)[number];

export const EXPENSE_CATEGORIES = [
  "stay",
  "food",
  "transport",
  "activities",
  "shopping",
  "other",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export type SplitType = "equal" | "exact";
export type MemberRole = "admin" | "member";
export type MemberStatus = "active" | "left";
export type TripStatus = "open" | "closed";

export type ActivityType =
  | "trip_created"
  | "member_joined"
  | "member_left"
  | "stop_changed"
  | "expense_added"
  | "expense_updated"
  | "trip_closed";

export interface Member {
  id: string;
  displayName: string;
  role: MemberRole;
  joinedAt: string;
  leftAt: string | null;
  status: MemberStatus;
}

export interface Stop {
  id: string;
  name: string;
  order: number;
  arrivalAt: string | null;
  departureAt: string | null;
  stayHours: number | null;
  notes: string;
}

export interface Leg {
  fromStopId: string;
  toStopId: string;
  mode: TravelMode;
}

export interface ExpenseShare {
  memberId: string;
  amountPaise: number;
}

export interface Expense {
  id: string;
  title: string;
  amountPaise: number;
  category: ExpenseCategory;
  date: string;
  paidById: string;
  splitType: SplitType;
  shares: ExpenseShare[];
  isFixed: boolean;
  notes: string;
  createdAt: string;
  createdById: string;
}

export interface Activity {
  id: string;
  type: ActivityType;
  message: string;
  at: string;
  actorId: string;
}

export interface Trip {
  id: string;
  joinCode: string;
  name: string;
  origin: string;
  destination: string;
  startDate: string;
  endDate: string;
  currency: string;
  status: TripStatus;
  createdAt: string;
  updatedAt: number;
  members: Member[];
  stops: Stop[];
  legs: Leg[];
  expenses: Expense[];
  activity: Activity[];
}

export interface Identity {
  id: string;
  name: string;
}

export interface SettlementPayment {
  fromId: string;
  toId: string;
  fromName: string;
  toName: string;
  amountPaise: number;
}

export interface PersonBreakdown {
  memberId: string;
  name: string;
  paidPaise: number;
  consumedPaise: number;
  netPaise: number;
}

export interface TripAnalysis {
  totalPaise: number;
  perPerson: PersonBreakdown[];
  byCategory: { category: ExpenseCategory; amountPaise: number }[];
  byDay: { date: string; amountPaise: number }[];
  payments: SettlementPayment[];
}

export interface Database {
  trips: Trip[];
}
