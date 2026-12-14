"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import { MapPin, Navigation } from "lucide-react";

type Props = {
  lat: number;
  lng: number;
  label: string;
  city?: string;
  className?: string;
};

/**
 * Interactive map (Leaflet + OpenStreetMap).
 * If tiles cannot load (offline / blocked), it degrades to a stylised
 * coordinate card instead of an empty grey box.
 */
export function InteractiveMap({ lat, lng, label, city, className }: Props) {
  const holder = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let map: import("leaflet").Map | null = null;
    let cancelled = false;
    let tileErrors = 0;
    let cleanupExtra: (() => void) | undefined;

    (async () => {
      try {
        const mod = await import("leaflet");
        const L = mod.default;
        if (cancelled || !holder.current) return;

        map = L.map(holder.current, {
          zoomControl: true,
          scrollWheelZoom: false,
          attributionControl: true,
        }).setView([lat, lng], 10);

        // Dark basemap that matches the design; falls back to the stylised
        // coordinate card if the CDN is unreachable (tileerror handler).
        const tiles = L.tileLayer(
          "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
          {
            maxZoom: 19,
            subdomains: "abcd",
            attribution:
              '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
          },
        );
        tiles.on("tileerror", () => {
          tileErrors += 1;
          if (tileErrors > 4 && !cancelled) setFailed(true);
        });
        tiles.addTo(map);

        // Explicit icon paths: Leaflet's defaults resolve relative to the
        // current route (/destinations/…) and 404. Assets are bundled in
        // /public/images/leaflet so they work offline too.
        const markerIcon = L.icon({
          iconUrl: "/images/leaflet/marker-icon.png",
          iconRetinaUrl: "/images/leaflet/marker-icon-2x.png",
          shadowUrl: "/images/leaflet/marker-shadow.png",
          iconSize: [25, 41],
          iconAnchor: [12, 41],
          popupAnchor: [1, -34],
          shadowSize: [41, 41],
        });

        L.marker([lat, lng], { icon: markerIcon })
          .addTo(map)
          .bindPopup(`<b>${label}</b>${city ? `<br/>${city}` : ""}`)
          .openPopup();

        // Leaflet measures its container at init time; late layout shifts
        // (fonts, reveals, responsive grids) leave tiles mis-aligned on
        // desktop until invalidateSize() re-measures.
        const invalidate = () => {
          try {
            map?.invalidateSize({ animate: false });
          } catch {
            /* map gone */
          }
        };
        const t1 = setTimeout(invalidate, 300);
        const t2 = setTimeout(invalidate, 1200);
        let raf = 0;
        const ro = new ResizeObserver(() => {
          cancelAnimationFrame(raf);
          raf = requestAnimationFrame(invalidate);
        });
        ro.observe(holder.current);

        setReady(true);
        cleanupExtra = () => {
          clearTimeout(t1);
          clearTimeout(t2);
          cancelAnimationFrame(raf);
          ro.disconnect();
        };
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();

    return () => {
      cancelled = true;
      cleanupExtra?.();
      try {
        map?.remove();
      } catch {
        /* already gone */
      }
    };
  }, [lat, lng, label, city]);

  if (failed) {
    return (
      <div
        className={`relative overflow-hidden rounded-3xl border border-line/10 bg-surface ${className ?? ""}`}
        style={{ minHeight: 320 }}
        role="img"
        aria-label={`Map of ${label}`}
      >
        {/* stylised fallback */}
        <svg
          className="absolute inset-0 h-full w-full opacity-30"
          aria-hidden
          preserveAspectRatio="none"
          viewBox="0 0 400 300"
        >
          {Array.from({ length: 9 }).map((_, i) => (
            <line
              key={`h${i}`}
              x1="0"
              y1={i * 34}
              x2="400"
              y2={i * 34}
              stroke="#5D688A"
              strokeWidth="0.6"
            />
          ))}
          {Array.from({ length: 12 }).map((_, i) => (
            <line
              key={`v${i}`}
              x1={i * 34}
              y1="0"
              x2={i * 34}
              y2="300"
              stroke="#5D688A"
              strokeWidth="0.6"
            />
          ))}
        </svg>
        <div className="absolute inset-0 grid place-items-center">
          <div className="text-center">
            <span className="mx-auto mb-3 grid h-14 w-14 animate-floaty place-items-center rounded-full bg-coral text-paper shadow-coral">
              <MapPin className="h-7 w-7" />
            </span>
            <p className="text-base font-bold text-paper">{label}</p>
            <p className="mt-1 text-xs text-muted">
              {lat.toFixed(4)}° N/S · {lng.toFixed(4)}° E/W
            </p>
            <p className="mt-3 text-[0.65rem] tracking-widest text-muted uppercase">
              Live map tiles unavailable — coordinates shown
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative ${className ?? ""}`}>
      <div
        ref={holder}
        className="h-full min-h-80 w-full rounded-3xl border border-line/10 lg:min-h-[26rem]"
        aria-label={`Interactive map of ${label}`}
      />
      {!ready && (
        <div className="absolute inset-0 grid place-items-center rounded-3xl bg-night-2">
          <span className="inline-flex items-center gap-2 text-sm text-muted">
            <Navigation className="h-4 w-4 animate-spin-slow text-coral-dark" />
            Loading map…
          </span>
        </div>
      )}
    </div>
  );
}
