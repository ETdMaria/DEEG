export interface ParkingData {
  id: number;
  lat: number;
  lng: number;
  conductor: string;
  nota: string;
  actualizado_en: string;
}

const LAST_DRIVER_KEY = "deeg_last_driver";
const PIN_STORAGE_KEY = "deeg_family_pin";

export const FAMILY_MEMBERS = [
  "Tomás",
  "Fati",
  "Mamá",
  "Papá",
  "Paz",
  "invitado",
];

const DEFAULT_PARKING: ParkingData = {
  id: 1,
  lat: 40.4945,
  lng: -3.6582,
  conductor: FAMILY_MEMBERS[0],
  nota: "Ejemplo inicial — pulsa «El Grandis está aquí» para actualizar",
  actualizado_en: new Date().toISOString(),
};

export async function getParking(): Promise<ParkingData> {
  try {
    const res = await fetch("/api/parking", { cache: "no-store" });
    if (!res.ok) return DEFAULT_PARKING;
    return (await res.json()) as ParkingData;
  } catch (err) {
    console.error("DEEG getParking error:", err);
    return DEFAULT_PARKING;
  }
}

export async function saveParking(
  input: Omit<ParkingData, "id" | "actualizado_en">,
  pin: string
): Promise<ParkingData> {
  if (typeof window !== "undefined") {
    localStorage.setItem(LAST_DRIVER_KEY, input.conductor);
  }

  const res = await fetch("/api/parking", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...input, pin }),
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || "No se pudo guardar la ubicación.");
  }

  savePinLocally(pin);
  return data as ParkingData;
}

export function getSavedPin(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(PIN_STORAGE_KEY) || "";
}

export function savePinLocally(pin: string): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(PIN_STORAGE_KEY, pin);
  }
}

export function getLastDriver(): string {
  if (typeof window === "undefined") return FAMILY_MEMBERS[0];
  return localStorage.getItem(LAST_DRIVER_KEY) || FAMILY_MEMBERS[0];
}