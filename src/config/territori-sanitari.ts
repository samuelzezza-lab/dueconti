/** Perimetro nazionale SSN: 19 Regioni + PA di Trento e Bolzano (21 articolazioni). */
export const TERRITORI_SANITARI = [
{codice:"ABR",nome:"Abruzzo",tipo:"regione",capoluogo:"L'Aquila"},
{codice:"BAS",nome:"Basilicata",tipo:"regione",capoluogo:"Potenza"},
{codice:"CAL",nome:"Calabria",tipo:"regione",capoluogo:"Catanzaro"},
{codice:"CAM",nome:"Campania",tipo:"regione",capoluogo:"Napoli"},
{codice:"EMR",nome:"Emilia-Romagna",tipo:"regione",capoluogo:"Bologna"},
{codice:"FVG",nome:"Friuli-Venezia Giulia",tipo:"regione",capoluogo:"Trieste"},
{codice:"LAZ",nome:"Lazio",tipo:"regione",capoluogo:"Roma"},
{codice:"LIG",nome:"Liguria",tipo:"regione",capoluogo:"Genova"},
{codice:"LOM",nome:"Lombardia",tipo:"regione",capoluogo:"Milano"},
{codice:"MAR",nome:"Marche",tipo:"regione",capoluogo:"Ancona"},
{codice:"MOL",nome:"Molise",tipo:"regione",capoluogo:"Campobasso"},
{codice:"PIE",nome:"Piemonte",tipo:"regione",capoluogo:"Torino"},
{codice:"PUG",nome:"Puglia",tipo:"regione",capoluogo:"Bari"},
{codice:"SAR",nome:"Sardegna",tipo:"regione",capoluogo:"Cagliari"},
{codice:"SIC",nome:"Sicilia",tipo:"regione",capoluogo:"Palermo"},
{codice:"TOS",nome:"Toscana",tipo:"regione",capoluogo:"Firenze"},
{codice:"PAB",nome:"Provincia Autonoma di Bolzano",tipo:"provincia_autonoma",capoluogo:"Bolzano"},
{codice:"PAT",nome:"Provincia Autonoma di Trento",tipo:"provincia_autonoma",capoluogo:"Trento"},
{codice:"UMB",nome:"Umbria",tipo:"regione",capoluogo:"Perugia"},
{codice:"VDA",nome:"Valle d'Aosta",tipo:"regione",capoluogo:"Aosta"},
{codice:"VEN",nome:"Veneto",tipo:"regione",capoluogo:"Venezia"}
] as const;
export type CodiceTerritorioSanitario = typeof TERRITORI_SANITARI[number]["codice"];
export const TERRITORI_SANITARI_OPTIONS = TERRITORI_SANITARI.map(({codice,nome})=>({value:codice,label:nome}));
export const STATO_DELIBERA_REGIONALE_NON_VERIFICATA = "Delibera regionale in fase di verifica" as const;
