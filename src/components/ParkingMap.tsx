"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";

interface ParkingMapProps {
  lat: number;
  lng: number;
  accuracy?: number | null;
  editable?: boolean;
  onChangePosition?: (lat: number, lng: number) => void;
}

// Icono limpio en SVG para evitar el clásico bug de iconos rotos de Leaflet en Next.js
const carPinIcon = L.divIcon({
  className: "deeg-custom-pin",
  html: `
    <div style="
      width: 36px; height: 36px;
      background: #111827; border: 3px solid #ffffff;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      box-shadow: 0 4px 10px rgba(0,0,0,0.35);
      display: flex; align-items: center; justify-content: center;
    ">
      <div style="
        width: 10px; height: 10px;
        background: #38bdf8; border-radius: 50%;
      "></div>
    </div>
  `,
  iconSize: [36, 36],
  iconAnchor: [18, 36],
});

export default function ParkingMap({
  lat,
  lng,
  accuracy = null,
  editable = false,
  onChangePosition,
}: ParkingMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [lat, lng],
      zoom: 17,
      zoomControl: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([lat, lng], {
      icon: carPinIcon,
      draggable: editable,
    }).addTo(map);

    marker.on("dragend", () => {
      const pos = marker.getLatLng();
      onChangePosition?.(pos.lat, pos.lng);
    });

    map.on("click", (e: L.LeafletMouseEvent) => {
      if (!editable) return;
      marker.setLatLng(e.latlng);
      onChangePosition?.(e.latlng.lat, e.latlng.lng);
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      circleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sincronizar posición, modo editable y círculo de precisión
  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;

    marker.setLatLng([lat, lng]);
    if (editable) {
      marker.dragging?.enable();
    } else {
      marker.dragging?.disable();
    }

    // Reemplazar listeners de click para respetar el estado editable actual
    map.off("click");
    if (editable) {
      map.on("click", (e: L.LeafletMouseEvent) => {
        marker.setLatLng(e.latlng);
        onChangePosition?.(e.latlng.lat, e.latlng.lng);
      });
    }

    map.setView([lat, lng], map.getZoom(), { animate: true });

    // Círculo de precisión solo en modo edición
    if (circleRef.current) {
      circleRef.current.remove();
      circleRef.current = null;
    }
    if (editable && accuracy && accuracy > 0) {
      circleRef.current = L.circle([lat, lng], {
        radius: accuracy,
        color: "#0284c7",
        fillColor: "#38bdf8",
        fillOpacity: 0.15,
        weight: 1,
      }).addTo(map);
    }
  }, [lat, lng, editable, accuracy, onChangePosition]);

  return <div ref={containerRef} className="w-full h-full z-0" />;
}