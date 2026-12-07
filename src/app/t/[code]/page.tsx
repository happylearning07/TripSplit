"use client";

import { useParams } from "next/navigation";
import { TripApp } from "@/components/TripApp";

export default function TripPage() {
  const params = useParams<{ code: string }>();
  return <TripApp code={String(params.code || "").toUpperCase()} />;
}
