import { createClient } from "@supabase/supabase-js";

export interface ParkingData {
  id: number;
  lat: number;
  lng: number;
  conductor: string;
  nota: string;
  actualizado_en: string;
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null;

const LAST_DRIVER_KEY = "deeg_last_driver";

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
  conductor: "María",
  nota: "Ejemplo inicial — pulsa «He aparcado aquí» para actualizar",
  actualizado_en: new Date().toISOString(),
};

export async function getParking(): Promise<ParkingData> {
  if (!supabase) {
    console.warn("DEEG: Supabase no inicializado (faltan variables NEXT_PUBLIC_SUPABASE_...)");
    return DEFAULT_PARKING;
  }

  const { data, error } = await supabase
    .from("parking_status")
    .select("*")
    .eq("id", 1)
    .single();

  if (error) {
    console.error("DEEG getParking error:", error.message, error);
    return DEFAULT_PARKING;
  }
  return data as ParkingData;
}

export async function saveParking(
  input: Omit<ParkingData, "id" | "actualizado_en">
): Promise<ParkingData> {
  const payload: ParkingData = {
    id: 1,
    ...input,
    actualizado_en: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    localStorage.setItem(LAST_DRIVER_KEY, input.conductor);
  }

  if (!supabase) {
    throw new Error("Faltan las variables de entorno de Supabase en Vercel.");
  }

  const { data, error } = await supabase
    .from("parking_status")
    .upsert(payload, { onConflict: "id" })
    .select()
    .single();

  if (error) {
    console.error("DEEG saveParking error:", error.message, error);
    throw new Error(`No se pudo guardar en Supabase: ${error.message}`);
  }

  return data as ParkingData;
}

export function getLastDriver(): string {
  if (typeof window === "undefined") return FAMILY_MEMBERS[0];
  return localStorage.getItem(LAST_DRIVER_KEY) || FAMILY_MEMBERS[0];
}