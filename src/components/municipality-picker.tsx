"use client";

import { useEffect, useMemo, useState } from "react";
import comuniAM from "@/data/comuni-italia-a-m.json";
import comuniNZ from "@/data/comuni-italia-n-z.json";

type Municipality = { n: string; p: string; r: string; c: string };
const MUNICIPALITIES = [...(comuniAM as Municipality[]), ...(comuniNZ as Municipality[])];
function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export default function MunicipalityPicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [search, setSearch] = useState(value);
  const [open, setOpen] = useState(false);
  useEffect(() => setSearch(value), [value]);
  const matches = useMemo(() => {
    const query = normalize(search);
    if (query.length < 2) return [];
    return MUNICIPALITIES.filter(item => normalize(`${item.n} ${item.p} ${item.r}`).includes(query)).slice(0, 12);
  }, [search]);
  const choose = (item: Municipality) => {
    const label = `${item.n} (${item.p})`;
    setSearch(label);
    onChange(label);
    setOpen(false);
  };
  return <div className="municipality-picker">
    <label htmlFor="samuel-municipality">IL TUO COMUNE</label>
    <div className="municipality-picker-input"><span aria-hidden="true">⌖</span><input id="samuel-municipality" value={search} onFocus={() => setOpen(true)} onChange={event => { setSearch(event.target.value); setOpen(true); }} placeholder="Scrivi il nome del comune…" autoComplete="off" /><button type="button" onClick={() => { setSearch(""); onChange(""); setOpen(true); }} aria-label="Cancella comune">×</button></div>
    <small>Puoi scegliere tra tutti i ${MUNICIPALITIES.length.toLocaleString("it-IT")} comuni italiani.</small>
    {open && search.trim().length >= 2 && <div className="municipality-picker-results" role="listbox">
      {matches.length ? matches.map(item => <button type="button" key={item.c} onClick={() => choose(item)} role="option"><b>{item.n}</b><span>{item.p} · {item.r}</span></button>) : <p>Nessun comune trovato. Controlla il nome e riprova.</p>}
    </div>}
  </div>;
}
