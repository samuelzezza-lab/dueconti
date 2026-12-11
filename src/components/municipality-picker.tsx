"use client";

import { useEffect, useMemo, useState } from "react";

type Municipality = { n: string; p: string; r: string; c: string; lat: number | null; lng: number | null };
function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export default function MunicipalityPicker({ value, onChange }: { value: string; onChange: (value: string, coordinates: { latitude: number; longitude: number } | null) => void }) {
  const [search, setSearch] = useState(value);
  const [open, setOpen] = useState(false);
  const [municipalities, setMunicipalities] = useState<Municipality[]>([]);
  const [loadingDirectory, setLoadingDirectory] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => setSearch(value), [value]);

  const loadDirectory = async () => {
    if (municipalities.length || loadingDirectory) return;
    setLoadingDirectory(true);
    setLoadError("");
    try {
      const [aResponse, bResponse] = await Promise.all([
        fetch("/data/comuni-italia-a-m.json?v=20261211-coord", { cache: "force-cache", signal: AbortSignal.timeout(10000) }),
        fetch("/data/comuni-italia-n-z.json?v=20261211-coord", { cache: "force-cache", signal: AbortSignal.timeout(10000) }),
      ]);
      if (!aResponse.ok || !bResponse.ok) throw new Error("Elenco comuni non disponibile");
      const [a, b] = await Promise.all([
        aResponse.json() as Promise<Municipality[]>,
        bResponse.json() as Promise<Municipality[]>,
      ]);
      // Allinea anche gli asset gia presenti in cache alle fusioni ISTAT 2026.
      const current = [...a, ...b].filter(item => !["Lirio", "Castegnero", "Nanto"].includes(item.n));
      if (!current.some(item => item.c === "024129" || item.n === "Castegnero Nanto")) {
        current.push({ n: "Castegnero Nanto", p: "VI", r: "Veneto", c: "024129", lat: 45.4311, lng: 11.5979 });
      }
      setMunicipalities(current);
    } catch {
      setLoadError("Non riesco a caricare l'elenco dei comuni. Riprova tra poco.");
    } finally {
      setLoadingDirectory(false);
    }
  };

  const matches = useMemo(() => {
    const query = normalize(search);
    if (query.length < 2) return [];
    return municipalities.filter(item => normalize(`${item.n} ${item.p} ${item.r}`).includes(query)).slice(0, 12);
  }, [search, municipalities]);

  const choose = (item: Municipality) => {
    const label = `${item.n} (${item.p})`;
    setSearch(label);
    onChange(label, typeof item.lat === "number" && typeof item.lng === "number" ? { latitude: item.lat, longitude: item.lng } : null);
    setOpen(false);
  };

  return <div className="municipality-picker">
    <label htmlFor="samuel-municipality">IL TUO COMUNE</label>
    <div className="municipality-picker-input">
      <span aria-hidden="true">⌖</span>
      <input id="samuel-municipality" value={search} onFocus={() => { setOpen(true); void loadDirectory(); }} onChange={event => { setSearch(event.target.value); setOpen(true); void loadDirectory(); }} placeholder="Scrivi il nome del comune…" autoComplete="off" />
      <button type="button" onClick={() => { setSearch(""); onChange("", null); setOpen(true); void loadDirectory(); }} aria-label="Cancella comune">×</button>
    </div>
    <small>Puoi scegliere tra tutti i 7.894 comuni italiani.</small>
    {open && search.trim().length >= 2 && <div className="municipality-picker-results" role="listbox">
      {loadingDirectory ? <p>Carico l'elenco dei comuni…</p> : loadError ? <p>{loadError}</p> : matches.length ? matches.map(item => <button type="button" key={item.c} onClick={() => choose(item)} role="option"><b>{item.n}</b><span>{item.p} · {item.r}</span></button>) : <p>{municipalities.length ? "Nessun comune trovato. Controlla il nome e riprova." : "Sto preparando la ricerca…"}</p>}
    </div>}
  </div>;
}
