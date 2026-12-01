#!/usr/bin/env python3
"""Refresh DueConti national catalogs from ISTAT and MUR public sources."""
import json, re, io, unicodedata
from datetime import datetime, timezone
from pathlib import Path
import requests
import pandas as pd
from bs4 import BeautifulSoup

ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'data'
DATA.mkdir(exist_ok=True)
HEADERS={'User-Agent':'DueConti-NationalDataBot/1.0 (open-data refresh; contact via repository issues)'}

def norm(x):
    return re.sub(r'\s+',' ',str(x or '').replace('\xa0',' ')).strip()

def slug(x):
    x=unicodedata.normalize('NFKD',x).encode('ascii','ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+','-',x).strip('-')

def find_col(cols, *needles):
    for c in cols:
        n=norm(c).lower()
        if all(k in n for k in needles): return c
    return None

def refresh_municipalities():
    url='https://www.istat.it/storage/codici-unita-amministrative/Elenco-comuni-italiani.xlsx'
    r=requests.get(url,headers=HEADERS,timeout=90); r.raise_for_status()
    book=pd.ExcelFile(io.BytesIO(r.content))
    frame=None
    for sheet in book.sheet_names:
        for header in range(0,7):
            try: df=pd.read_excel(book,sheet_name=sheet,header=header,dtype=str)
            except Exception: continue
            cols=[norm(c).lower() for c in df.columns]
            if any('denominazione' in c for c in cols) and any('codice' in c and 'comune' in c for c in cols):
                frame=df; break
        if frame is not None: break
    if frame is None: raise RuntimeError('Schema XLSX ISTAT non riconosciuto: controllo manuale richiesto.')
    cols=list(frame.columns)
    name=next((c for c in cols if 'denominazione' in norm(c).lower() and 'provincia' not in norm(c).lower() and 'regione' not in norm(c).lower() and 'territoriale sovracomunale' not in norm(c).lower()),None)
    code=next((c for c in cols if 'codice' in norm(c).lower() and 'comune' in norm(c).lower() and ('alfanumerico' in norm(c).lower() or 'istat' in norm(c).lower())),None)
    if code is None: code=next((c for c in cols if 'codice' in norm(c).lower() and 'comune' in norm(c).lower()),None)
    prov=next((c for c in cols if 'denominazione' in norm(c).lower() and ('provincia' in norm(c).lower() or 'territoriale sovracomunale' in norm(c).lower())),None)
    reg=next((c for c in cols if 'denominazione' in norm(c).lower() and 'regione' in norm(c).lower()),None)
    sigla=next((c for c in cols if 'sigla' in norm(c).lower()),None)
    if not all([name,code,reg]): raise RuntimeError('Colonne comune/codice/regione non individuate nel file ISTAT.')
    out=[]
    for _,row in frame.iterrows():
        n=norm(row.get(name)); cod=norm(row.get(code))
        if not n or not cod or cod.lower()=='nan': continue
        cod=re.sub(r'\.0$','',cod).zfill(6)
        out.append({'nome':n,'codiceISTAT':cod,'provincia':norm(row.get(prov)) if prov else None,'siglaProvincia':norm(row.get(sigla)) if sigla else None,'regione':norm(row.get(reg)),'fonte':'ISTAT – Elenco comuni italiani','annoRiferimento':2026,'tipoDato':'ufficiale_verificato'})
    out.sort(key=lambda x:(x['regione'],x['provincia'] or '',x['nome']))
    if len(out)<7800: raise RuntimeError(f'Numero comuni anomalo ({len(out)}): file non pubblicato.')
    meta={'fonte':url,'dataEstrazione':datetime.now(timezone.utc).isoformat(),'annoRiferimento':2026,'numeroComuni':len(out),'stato':'ufficiale_verificato'}
    (DATA/'municipalities-2026.json').write_text(json.dumps({'metadata':meta,'comuni':out},ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    return len(out)

def refresh_universities():
    url='https://ustat.mur.gov.it/dati/didattica/italia/atenei'
    r=requests.get(url,headers=HEADERS,timeout=90); r.raise_for_status()
    soup=BeautifulSoup(r.text,'html.parser')
    table=None
    for t in soup.find_all('table'):
        heads=' '.join(norm(x.get_text(' ',strip=True)).lower() for x in t.find_all('th'))
        if 'denominazione' in heads and 'regione' in heads: table=t; break
    if table is None:
        tables=pd.read_html(io.StringIO(r.text))
        table_df=next((x for x in tables if {'Denominazione','Regione'}.issubset(set(map(str,x.columns)))),None)
        if table_df is None: raise RuntimeError('Tabella USTAT MUR non riconosciuta.')
        rows=table_df.to_dict('records')
    else:
        rows=[]
        for tr in table.find_all('tr'):
            cells=tr.find_all(['td','th'])
            if len(cells)<3 or cells[0].name=='th': continue
            anchor=cells[0].find('a',href=True)
            href=requests.compat.urljoin(url,anchor['href']) if anchor else None
            rows.append({'Denominazione':norm(cells[0].get_text(' ',strip=True)),'Regione':norm(cells[1].get_text(' ',strip=True)),'Tipo istituto':norm(cells[2].get_text(' ',strip=True)),'urlSchedaMUR':href})
    # Municipality names from the just-refreshed ISTAT list; exact substring only.
    mun=json.loads((DATA/'municipalities-2026.json').read_text(encoding='utf-8'))['comuni']
    city_names=sorted({x['nome'] for x in mun},key=len,reverse=True)
    out=[]
    for row in rows:
        name=norm(row.get('Denominazione') or row.get('denominazione'))
        region=norm(row.get('Regione') or row.get('regione'))
        kind=norm(row.get('Tipo istituto') or row.get('Tipo istituto') or row.get('tipo istituto'))
        if not name or not region: continue
        profile_slug=(row.get('urlSchedaMUR') or '').rstrip('/').split('/')[-1].lower()
        city=next((city_name for city_name in city_names if re.search(r'(?:^|-)'+re.escape(slug(city_name))+r'(?:-|$)',profile_slug)),None)
        if city is None: city=next((city_name for city_name in city_names if re.search(r'(?<![\wÀ-ÿ])'+re.escape(city_name)+r'(?![\wÀ-ÿ])',name,re.I)),None)
        if 'università cattolica del' in name.lower(): city=None  # multi-campus: no single city
        if 'gran sasso science institute' in name.lower(): city=next((x for x in city_names if slug(x).startswith('l-aquila')),city)
        if 'dante alighieri' in name.lower() and 'reggio calabria' in name.lower(): city=next((x for x in city_names if slug(x).startswith('reggio-calabria') or slug(x).startswith('reggio-di-calabria')),city)
        if 'libera università di bolzano' in name.lower(): city=next((x for x in city_names if slug(x).startswith('bolzano-bozen')),city)
        low=name.lower()
        tele='telemat' in low
        special=any(token in low for token in ('gran sasso science institute','scuola superiore meridionale','scuola internazionale superiore di studi avanzati','istituto universitario di studi superiori di pavia','scuola imt alti studi','scuola normale superiore','scuola superiore di studi universitari e perfezionamento'))
        other='centro alti studi per la difesa' in low
        typ='telematica' if tele else ('istituto_superiore_speciale' if special else ('altro_istituto' if other else ('statale' if kind.strip().lower() == 'statale' else 'non_statale')))
        out.append({'nome':name,'citta':city,'cittaStato':'dataset_locale_da_aggiornare' if city else 'non_indicata_dal_MUR','regione':region,'tipologia':typ,'tipoIstitutoMUR':kind,'tasseAnnue':None,'sogliaNoTaxArea':None,'fasceISEE':None,'tassaRegionaleDSU':None,'borsaEsonero':None,'urlTasse':None,'urlSchedaMUR':row.get('urlSchedaMUR'),'fonte':'MUR – USTAT, elenco di tutti gli atenei','annoRiferimento':'2026 / catalogo corrente','tipoDato':'dataset_locale_da_aggiornare','stato':'dataset_locale_da_aggiornare','nota':'La contribuzione varia per corso, anno accademico, ISEE e regolamento. Inserire il dato ufficiale dell’ateneo prima di usarlo come riferimento.'})
    if len(out)<80: raise RuntimeError(f'Numero atenei anomalo ({len(out)}): tabella MUR incompleta.')
    out.sort(key=lambda x:(x['regione'],x['nome']))
    counts={k:sum(1 for x in out if x['tipologia']==k) for k in ('statale','non_statale','telematica','istituto_superiore_speciale','altro_istituto')}
    meta={'fonte':url,'dataEstrazione':datetime.now(timezone.utc).isoformat(),'numeroAtenei':len(out),'distribuzioneTipologie':counts,'stato':'catalogo_MUR_estratto','nota':'La pagina di sintesi MUR riporta 99 istituti, 61 università statali, 21 non statali in presenza e 11 telematiche. La tabella USTAT estratta qui contiene 100 record: 61 classificati come università statali, 20 non statali in presenza, 11 telematiche, 7 scuole superiori a ordinamento speciale e 1 altro istituto superiore (CASD). Resta una discrepanza di un istituto non statale rispetto alla pagina di sintesi MUR; viene esposta e non corretta inventando o cancellando record.'}
    (DATA/'universities-2026.json').write_text(json.dumps({'metadata':meta,'atenei':out},ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    return len(out)

if __name__=='__main__':
    n=refresh_municipalities()
    u=refresh_universities()
    print(f'National catalogs refreshed: {n} comuni, {u} atenei')
