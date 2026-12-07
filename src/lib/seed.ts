import { nanoid } from "nanoid";
import { splitEqual } from "./money";
import type { Expense, Leg, Member, Stop, Trip } from "./types";

const AMAN = "mem_aman";
const RIYA = "mem_riya";
const KARAN = "mem_karan";
const NEHA = "mem_neha";

function stop(
  id: string,
  name: string,
  order: number,
  arrivalAt: string | null,
  departureAt: string | null,
  stayHours: number | null,
  notes: string,
): Stop {
  return { id, name, order, arrivalAt, departureAt, stayHours, notes };
}

function equalExpense(partial: Omit<Expense, "shares" | "splitType"> & { people: string[] }): Expense {
  const parts = splitEqual(partial.amountPaise, partial.people.length);
  return {
    id: partial.id,
    title: partial.title,
    amountPaise: partial.amountPaise,
    category: partial.category,
    date: partial.date,
    paidById: partial.paidById,
    splitType: "equal",
    isFixed: partial.isFixed,
    notes: partial.notes,
    createdAt: partial.createdAt,
    createdById: partial.createdById,
    shares: partial.people.map((memberId, i) => ({ memberId, amountPaise: parts[i] })),
  };
}

export const DEMO_JOIN_CODE = "RAJASTHAN";

export function buildDemoTrip(): Trip {
  const members: Member[] = [
    {
      id: AMAN,
      displayName: "Aman",
      role: "admin",
      joinedAt: "2026-03-01T06:00:00.000Z",
      leftAt: null,
      status: "active",
    },
    {
      id: RIYA,
      displayName: "Riya",
      role: "member",
      joinedAt: "2026-03-01T06:30:00.000Z",
      leftAt: null,
      status: "active",
    },
    {
      id: KARAN,
      displayName: "Karan",
      role: "member",
      joinedAt: "2026-03-01T07:00:00.000Z",
      leftAt: null,
      status: "active",
    },
    {
      id: NEHA,
      displayName: "Neha",
      role: "member",
      joinedAt: "2026-03-04T09:00:00.000Z",
      leftAt: null,
      status: "active",
    },
  ];

  const stops: Stop[] = [
    stop("st_delhi", "Delhi", 0, null, "2026-03-01T08:00:00.000Z", null, "Meet at New Delhi station."),
    stop("st_jaipur", "Jaipur", 1, "2026-03-01T13:30:00.000Z", "2026-03-03T09:00:00.000Z", 40, "Pink city — hotel near Bani Park."),
    stop("st_ajmer", "Ajmer", 2, "2026-03-03T12:00:00.000Z", "2026-03-03T16:00:00.000Z", 4, "Added mid-trip between Jaipur and Pushkar."),
    stop("st_pushkar", "Pushkar", 3, "2026-03-03T17:30:00.000Z", "2026-03-04T11:00:00.000Z", 16, "Lake and Brahma temple."),
    stop("st_udaipur", "Udaipur", 4, "2026-03-04T18:00:00.000Z", "2026-03-06T20:00:00.000Z", 50, "City of lakes — trip wrap."),
  ];

  const legs: Leg[] = [
    { fromStopId: "st_delhi", toStopId: "st_jaipur", mode: "train" },
    { fromStopId: "st_jaipur", toStopId: "st_ajmer", mode: "car" },
    { fromStopId: "st_ajmer", toStopId: "st_pushkar", mode: "car" },
    { fromStopId: "st_pushkar", toStopId: "st_udaipur", mode: "bus" },
  ];

  const originalThree = [AMAN, RIYA, KARAN];
  const allFour = [AMAN, RIYA, KARAN, NEHA];

  const expenses: Expense[] = [
    equalExpense({
      id: "ex_hotel",
      title: "Jaipur hotel booking",
      amountPaise: 900000,
      category: "stay",
      date: "2026-03-01T10:00:00.000Z",
      paidById: AMAN,
      isFixed: true,
      notes: "Fixed cost known in advance. Shared by original three.",
      createdAt: "2026-02-20T10:00:00.000Z",
      createdById: AMAN,
      people: originalThree,
    }),
    equalExpense({
      id: "ex_dinner",
      title: "Dinner in Jaipur",
      amountPaise: 240000,
      category: "food",
      date: "2026-03-02T20:00:00.000Z",
      paidById: RIYA,
      isFixed: false,
      notes: "Day 2 — Neha had not joined yet.",
      createdAt: "2026-03-02T21:00:00.000Z",
      createdById: RIYA,
      people: originalThree,
    }),
    equalExpense({
      id: "ex_scooter",
      title: "Scooter rental",
      amountPaise: 120000,
      category: "transport",
      date: "2026-03-04T14:00:00.000Z",
      paidById: KARAN,
      isFixed: false,
      notes: "Day 4 — Neha is included.",
      createdAt: "2026-03-04T14:30:00.000Z",
      createdById: KARAN,
      people: allFour,
    }),
  ];

  return {
    id: "trip_rajasthan",
    joinCode: DEMO_JOIN_CODE,
    name: "Rajasthan Trip",
    origin: "Delhi",
    destination: "Udaipur",
    startDate: "2026-03-01",
    endDate: "2026-03-06",
    currency: "INR",
    status: "open",
    createdAt: "2026-02-15T09:00:00.000Z",
    updatedAt: 1,
    members,
    stops,
    legs,
    expenses,
    activity: [
      {
        id: nanoid(8),
        type: "trip_created",
        message: "Aman created Rajasthan Trip.",
        at: "2026-02-15T09:00:00.000Z",
        actorId: AMAN,
      },
      {
        id: nanoid(8),
        type: "member_joined",
        message: "Riya joined the trip.",
        at: "2026-03-01T06:30:00.000Z",
        actorId: RIYA,
      },
      {
        id: nanoid(8),
        type: "member_joined",
        message: "Karan joined the trip.",
        at: "2026-03-01T07:00:00.000Z",
        actorId: KARAN,
      },
      {
        id: nanoid(8),
        type: "stop_changed",
        message: "Ajmer was added between Jaipur and Pushkar.",
        at: "2026-03-03T08:00:00.000Z",
        actorId: AMAN,
      },
      {
        id: nanoid(8),
        type: "member_joined",
        message: "Neha joined on Day 4.",
        at: "2026-03-04T09:00:00.000Z",
        actorId: NEHA,
      },
    ],
  };
}

export const DEMO_PERSONAS = [
  { id: AMAN, name: "Aman", hint: "Trip admin" },
  { id: RIYA, name: "Riya", hint: "Paid dinner" },
  { id: KARAN, name: "Karan", hint: "Paid scooter" },
  { id: NEHA, name: "Neha", hint: "Late joiner (Day 4)" },
];
