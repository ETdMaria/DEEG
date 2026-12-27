import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const familyPin = process.env.FAMILY_PIN || "";

const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null;

export async function GET() {
  if (!supabase) {
    return NextResponse.json(
      { error: "Faltan las variables de Supabase en el servidor." },
      { status: 500 }
    );
  }

  const { data, error } = await supabase
    .from("parking_status")
    .select("*")
    .eq("id", 1)
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || "No se encontró la ubicación." },
      { status: 404 }
    );
  }

  return NextResponse.json(data);
}
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { pin, lat, lng, conductor, nota } = body;

    if (!familyPin || String(pin).trim() !== familyPin.trim()) {
      return NextResponse.json(
        { error: "PIN familiar incorrecto." },
        { status: 401 }
      );
    }

    if (!supabase) {
      return NextResponse.json(
        { error: "Faltan las variables de Supabase en el servidor." },
        { status: 500 }
      );
    }

    const payload = {
      id: 1,
      lat,
      lng,
      conductor,
      nota: nota || "",
      actualizado_en: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("parking_status")
      .upsert(payload, { onConflict: "id" })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "Error procesando la petición." },
      { status: 400 }
    );
  }
}