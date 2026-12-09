#!/usr/bin/env python3
"""Estrae testo e righe-candidate da un tariffario PDF ufficiale.
Non assegna mai automaticamente affidabilita=ufficiale: l'output è una coda di revisione umana.
Richiede Poppler (pdftotext) nel PATH.
"""
import argparse, csv, hashlib, re, subprocess
from pathlib import Path

PRICE = re.compile(r"(?<!\d)(\d{1,5}(?:[.,]\d{1,2})?)\s*(?:€|EUR)?\s*$")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("pdf", type=Path)
    parser.add_argument("--out", type=Path, default=Path("data/reali/review"))
    args = parser.parse_args()
    if not args.pdf.is_file():
        raise SystemExit(f"PDF non trovato: {args.pdf}")
    args.out.mkdir(parents=True, exist_ok=True)
    digest = hashlib.sha256(args.pdf.read_bytes()).hexdigest()
    text_path = args.out / (args.pdf.stem + ".txt")
    result = subprocess.run(["pdftotext", "-layout", str(args.pdf), str(text_path)], capture_output=True, text=True)
    if result.returncode:
        raise SystemExit("pdftotext non riuscito. Installa Poppler e riprova: " + result.stderr.strip())
    rows = []
    for page_no, page in enumerate(text_path.read_text(encoding="utf-8", errors="replace").split("\f"), start=1):
        for line in page.splitlines():
            line = " ".join(line.split())
            match = PRICE.search(line)
            if match:
                price = match.group(1).replace(".", "").replace(",", ".")
                rows.append({
                    "file_pdf": args.pdf.name,
                    "sha256_pdf": digest,
                    "pagina": page_no,
                    "testo_riga_originale": line,
                    "prezzo_candidato_eur": price,
                    "prestazione": "",
                    "regime": "",
                    "unita_prezzo": "",
                    "validita_dal": "",
                    "validita_al": "",
                    "fonte_url": "",
                    "affidabilita": "da_verificare",
                    "stato_verifica": "revisione_umana_obbligatoria"
                })
    out_csv = args.out / (args.pdf.stem + "_candidati.csv")
    fields = list(rows[0]) if rows else ["file_pdf","sha256_pdf","pagina","testo_riga_originale","prezzo_candidato_eur","prestazione","regime","unita_prezzo","validita_dal","validita_al","fonte_url","affidabilita","stato_verifica"]
    with out_csv.open("w", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=fields)
        writer.writeheader()
        writer.writerows(rows)
    print(f"Testo estratto: {text_path}")
    print(f"Righe candidate: {len(rows)} -> {out_csv}")
    print("ATTENZIONE: non importare direttamente i candidati. Verificare prestazione, regime, unità, date, struttura e pagina contro il PDF firmato/pubblicato.")

if __name__ == "__main__":
    main()
