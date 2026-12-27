"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { MapPin, Navigation, Clock, User, Check, X } from "lucide-react";

import {
  FAMILY_MEMBERS,
  getLastDriver,
  getParking,
  getSavedPin,
  ParkingData,
  saveParking,
} from "@/lib/parkingStorage";

const ParkingMap = dynamic(() => import("@/components/ParkingMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-neutral-200 text-neutral-500 text-sm">
      Cargando mapa...
    </div>
  ),
});

function formatRelativeTime(iso: string): string {
  const diffMin = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (diffMin < 1) return "Ahora mismo";
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Hace ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  return `Hace ${diffDays} día${diffDays > 1 ? "s" : ""}`;
}

export default function HomePage() {
  const [parking, setParking] = useState<ParkingData | null>(null);
  const [editing, setEditing] = useState(false);
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [pin, setPin] = useState<string>("");

  // Estado temporal al aparcar
  const [draftLat, setDraftLat] = useState<number>(40.4945);
  const [draftLng, setDraftLng] = useState<number>(-3.6582);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [driver, setDriver] = useState<string>(FAMILY_MEMBERS[0]);
  const [note, setNote] = useState<string>("");

  useEffect(() => {
    getParking().then((data) => {
      setParking(data);
      setDraftLat(data.lat);
      setDraftLng(data.lng);
    });
    setDriver(getLastDriver());
    setPin(getSavedPin());
  }, []);

  const handleStartParking = () => {
    setGpsError(null);
    setLocating(true);
    setNote("");
    setDriver(getLastDriver());

    if (!navigator.geolocation) {
      setLocating(false);
      setGpsError("Tu navegador no permite geolocalización. Ajusta el pin a mano.");
      setEditing(true);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDraftLat(pos.coords.latitude);
        setDraftLng(pos.coords.longitude);
        setAccuracy(Math.round(pos.coords.accuracy));
        setLocating(false);
        setEditing(true);
      },
      () => {
        setLocating(false);
        setAccuracy(null);
        setGpsError("No se pudo obtener el GPS. Mueve el pin manualmente en el mapa.");
        setEditing(true);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

 const handleConfirm = async () => {
  try {
    const saved = await saveParking(
      {
        lat: draftLat,
        lng: draftLng,
        conductor: driver,
        nota: note.trim(),
      },
      pin
    );
    setParking(saved);
    setEditing(false);
    setAccuracy(null);
    setGpsError(null);
  } catch (err) {
    setGpsError(
      err instanceof Error ? err.message : "Error al guardar la ubicación."
    );
  }
};

  const displayLat = editing ? draftLat : parking?.lat ?? 40.4945;
  const displayLng = editing ? draftLng : parking?.lng ?? -3.6582;

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${displayLat},${displayLng}`;
  const appleMapsUrl = `https://maps.apple.com/?daddr=${displayLat},${displayLng}&dirflg=w`;

  return (
    <main className="h-[100dvh] flex flex-col max-w-md mx-auto bg-white shadow-sm relative">
      {/* Cabecera */}
      <header className="px-4 py-3 flex items-center justify-between border-b border-neutral-200 bg-white z-10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-neutral-900 text-sky-400 flex items-center justify-center font-bold text-sm">
            D
          </div>
          <div>
            <h1 className="font-bold text-base leading-none">DEEG</h1>
            <p className="text-xs text-neutral-500">Dónde está el Grandis</p>
          </div>
        </div>
        {editing && (
          <button
            onClick={() => {
              setEditing(false);
              setGpsError(null);
              setAccuracy(null);
            }}
            className="text-xs font-medium text-neutral-500 flex items-center gap-1 px-2 py-1"
          >
            <X className="w-4 h-4" /> Cancelar
          </button>
        )}
      </header>

      {/* Mapa */}
      <div className="flex-1 relative">
        <ParkingMap
          lat={displayLat}
          lng={displayLng}
          accuracy={editing ? accuracy : null}
          editable={editing}
          onChangePosition={(lat, lng) => {
            setDraftLat(lat);
            setDraftLng(lng);
          }}
        />

        {editing && (
          <div className="absolute top-3 left-3 right-3 z-[400] bg-white/95 backdrop-blur px-3 py-2 rounded-xl shadow text-xs text-neutral-700 border border-neutral-200">
            {gpsError ? (
              <span className="text-amber-700 font-medium">{gpsError}</span>
            ) : (
              <span>
                Toca el mapa o arrastra el pin para afinar el sitio.
                {accuracy !== null && (
                  <strong className="ml-1 text-sky-700">
                    Precisión ±{accuracy} m
                  </strong>
                )}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Panel inferior */}
      <section className="bg-white border-t border-neutral-200 p-4 space-y-3 z-10">
        {!editing ? (
          <>
            {parking && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs text-neutral-500">
                  <span className="flex items-center gap-1 font-medium text-neutral-800">
                    <User className="w-3.5 h-3.5" /> {parking.conductor}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {formatRelativeTime(parking.actualizado_en)}
                  </span>
                </div>
                {parking.nota && (
                  <p className="text-sm text-neutral-700 bg-neutral-100 rounded-lg px-3 py-2">
                    {parking.nota}
                  </p>
                )}
              </div>
            )}

            <button
              onClick={handleStartParking}
              disabled={locating}
              className="w-full py-3.5 rounded-xl bg-neutral-900 text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.99] transition disabled:opacity-60"
            >
              <MapPin className="w-4 h-4 text-sky-400" />
              {locating ? "Obteniendo GPS..." : "El Grandis está aquí"}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 rounded-xl border border-neutral-300 text-neutral-800 text-xs font-medium flex items-center justify-center gap-1.5"
              >
                <Navigation className="w-3.5 h-3.5" /> Google Maps
              </a>
              <a
                href={appleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 rounded-xl border border-neutral-300 text-neutral-800 text-xs font-medium flex items-center justify-center gap-1.5"
              >
                <Navigation className="w-3.5 h-3.5" /> Apple Maps
              </a>
            </div>
          </>
) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <select
                value={driver}
                onChange={(e) => setDriver(e.target.value)}
                className="border border-neutral-300 rounded-xl px-3 py-2.5 text-sm bg-white text-neutral-900 font-medium focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {FAMILY_MEMBERS.map((name) => (
                  <option
                    key={name}
                    value={name}
                    className="text-neutral-900 bg-white"
                  >
                    {name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Nota (ej. frente al 14)"
                className="border border-neutral-300 rounded-xl px-3 py-2.5 text-sm bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <input
  type="password"
  inputMode="numeric"
  value={pin}
  onChange={(e) => setPin(e.target.value)}
  placeholder="PIN familiar (se guarda en este móvil)"
  className="w-full border border-neutral-300 rounded-xl px-3 py-2.5 text-sm bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
/>
            <button
              onClick={handleConfirm}
              className="w-full py-3.5 rounded-xl bg-sky-600 text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.99] transition"
            >
              <Check className="w-4 h-4" /> Confirmar aparcamiento
            </button>
          </div>
        )}
      </section>
    </main>
  );
}