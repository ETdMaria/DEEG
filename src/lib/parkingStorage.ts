export interface ParkingData {
  id: number;
  lat: number;
  lng: number;
  conductor: string;
  nota: string;
  actualizado_en: string; // ISO string
}

const STORAGE_KEY = "deeg_parking_v1";
const LAST_DRIVER_KEY = "deeg_last_driver";

export const FAMILY_MEMBERS = [
  "Tomás",
  "Fati",
  "Mamá",
  "Paz",
  "Papá",
  "otro",
];

// Ubicación por defecto si aún no se ha guardado nada (Madrid)
const DEFAULT_PARKING: ParkingData = {
  id: 1,
  lat: 40.4945,
  lng: -3.6582,
  conductor: "María",
  nota: "Ejemplo inicial — pulsa «He aparcado aquí» para actualizar",
  actualizado_en: new Date().toISOString(),
};

export async function getParking(): Promise<ParkingData> {
  if (typeof window === "undefined") return DEFAULT_PARKING;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PARKING;
    return JSON.parse(raw) as ParkingData;
  } catch {
    return DEFAULT_PARKING;
  }
}

export async function saveParking(
  data: Omit<ParkingData, "id" | "actualizado_en">
): Promise<ParkingData> {
  const payload: ParkingData = {
    id: 1,
    ...data,
    actualizado_en: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    localStorage.setItem(LAST_DRIVER_KEY, data.conductor);
  }
  return payload;
}

export function getLastDriver(): string {
  if (typeof window === "undefined") return FAMILY_MEMBERS[0];
  return localStorage.getItem(LAST_DRIVER_KEY) || FAMILY_MEMBERS[0];
}