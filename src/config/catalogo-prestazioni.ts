export type CatalogoPrestazione = { slug:string; nome:string; tipo:"visita"|"esame"; branca:string; codiceNomenclatore:string|null; codiceVerificato:boolean; alias:string[] };
export const CATALOGO_PRESTAZIONI: CatalogoPrestazione[] = [
  {
    "slug": "psichiatria-prima-visita",
    "nome": "Prima visita psichiatrica",
    "tipo": "visita",
    "branca": "Psichiatria",
    "codiceNomenclatore": "94.19.1",
    "codiceVerificato": false,
    "alias": [
      "visita psichiatrica",
      "prima visita psichiatrica"
    ]
  },
  {
    "slug": "psichiatria-controllo",
    "nome": "Visita psichiatrica di controllo",
    "tipo": "visita",
    "branca": "Psichiatria",
    "codiceNomenclatore": null,
    "codiceVerificato": false,
    "alias": [
      "controllo psichiatrico",
      "visita psichiatrica successiva"
    ]
  },
  {
    "slug": "neurologia-prima-visita",
    "nome": "Prima visita neurologica",
    "tipo": "visita",
    "branca": "Neurologia",
    "codiceNomenclatore": "89.13",
    "codiceVerificato": true,
    "alias": [
      "visita neurologica",
      "1^ visita neurologica"
    ]
  },
  {
    "slug": "neurologia-emg",
    "nome": "Elettromiografia (EMG)",
    "tipo": "esame",
    "branca": "Neurologia",
    "codiceNomenclatore": null,
    "codiceVerificato": false,
    "alias": [
      "emg",
      "elettromiografia"
    ]
  },
  {
    "slug": "cardiologia-prima-visita-ecg",
    "nome": "Prima visita cardiologica con ECG",
    "tipo": "visita",
    "branca": "Cardiologia",
    "codiceNomenclatore": "89.7A.3",
    "codiceVerificato": false,
    "alias": [
      "visita cardiologica con ecg",
      "prima visita cardiologica + ecg"
    ]
  },
  {
    "slug": "cardiologia-ecocolordoppler",
    "nome": "Ecocolordoppler cardiaco",
    "tipo": "esame",
    "branca": "Cardiologia",
    "codiceNomenclatore": null,
    "codiceVerificato": false,
    "alias": [
      "ecocardiogramma color doppler",
      "ecocolordoppler cardiaco"
    ]
  },
  {
    "slug": "dermatologia-prima-visita",
    "nome": "Prima visita dermatologica",
    "tipo": "visita",
    "branca": "Dermatologia",
    "codiceNomenclatore": "89.7A.7",
    "codiceVerificato": false,
    "alias": [
      "visita dermatologica",
      "prima visita dermatologica"
    ]
  },
  {
    "slug": "dermatologia-mappatura-nei",
    "nome": "Mappatura nei in epiluminescenza",
    "tipo": "esame",
    "branca": "Dermatologia",
    "codiceNomenclatore": null,
    "codiceVerificato": false,
    "alias": [
      "mappatura nei",
      "dermatoscopia digitale"
    ]
  },
  {
    "slug": "ortopedia-prima-visita",
    "nome": "Prima visita ortopedica",
    "tipo": "visita",
    "branca": "Ortopedia",
    "codiceNomenclatore": "89.7",
    "codiceVerificato": false,
    "alias": [
      "visita ortopedica",
      "1^ visita ortopedica"
    ]
  },
  {
    "slug": "ortopedia-infiltrazione",
    "nome": "Infiltrazione articolare",
    "tipo": "esame",
    "branca": "Ortopedia",
    "codiceNomenclatore": null,
    "codiceVerificato": false,
    "alias": [
      "infiltrazione articolare",
      "infiltrazione intra-articolare"
    ]
  },
  {
    "slug": "ginecologia-prima-visita-ecografia",
    "nome": "Prima visita ginecologica con ecografia",
    "tipo": "visita",
    "branca": "Ginecologia",
    "codiceNomenclatore": null,
    "codiceVerificato": false,
    "alias": [
      "visita ginecologica + ecografia",
      "prima visita ginecologica ecografia"
    ]
  },
  {
    "slug": "ginecologia-pap-test",
    "nome": "Pap-test",
    "tipo": "esame",
    "branca": "Ginecologia",
    "codiceNomenclatore": null,
    "codiceVerificato": false,
    "alias": [
      "pap test",
      "pap-test"
    ]
  },
  {
    "slug": "urologia-prima-visita",
    "nome": "Prima visita urologica",
    "tipo": "visita",
    "branca": "Urologia",
    "codiceNomenclatore": "89.7",
    "codiceVerificato": false,
    "alias": [
      "visita urologica",
      "1^ visita urologica"
    ]
  },
  {
    "slug": "urologia-ecografia-prostatica-urinaria",
    "nome": "Ecografia prostatica / apparato urinario",
    "tipo": "esame",
    "branca": "Urologia",
    "codiceNomenclatore": null,
    "codiceVerificato": false,
    "alias": [
      "ecografia prostatica",
      "ecografia apparato urinario"
    ]
  },
  {
    "slug": "oculistica-prima-visita-fundus",
    "nome": "Prima visita oculistica con esame fundus oculi",
    "tipo": "visita",
    "branca": "Oculistica",
    "codiceNomenclatore": "95.02",
    "codiceVerificato": false,
    "alias": [
      "prima visita oculistica",
      "visita oculistica fundus oculi"
    ]
  },
  {
    "slug": "otorino-prima-visita",
    "nome": "Prima visita otorinolaringoiatrica",
    "tipo": "visita",
    "branca": "Otorinolaringoiatria",
    "codiceNomenclatore": "89.7B.9",
    "codiceVerificato": false,
    "alias": [
      "visita otorinolaringoiatrica",
      "prima visita otorino"
    ]
  },
  {
    "slug": "endocrinologia-prima-visita-ecografia",
    "nome": "Prima visita endocrinologica con ecografia tiroidea",
    "tipo": "visita",
    "branca": "Endocrinologia",
    "codiceNomenclatore": null,
    "codiceVerificato": false,
    "alias": [
      "visita endocrinologica ecografia tiroidea"
    ]
  },
  {
    "slug": "gastroenterologia-prima-visita",
    "nome": "Prima visita gastroenterologica",
    "tipo": "visita",
    "branca": "Gastroenterologia",
    "codiceNomenclatore": "89.7",
    "codiceVerificato": false,
    "alias": [
      "visita gastroenterologica"
    ]
  },
  {
    "slug": "gastroenterologia-gastroscopia",
    "nome": "Gastroscopia",
    "tipo": "esame",
    "branca": "Gastroenterologia",
    "codiceNomenclatore": null,
    "codiceVerificato": false,
    "alias": [
      "esofagogastroduodenoscopia",
      "egd",
      "gastroscopia"
    ]
  },
  {
    "slug": "gastroenterologia-colonscopia",
    "nome": "Colonscopia",
    "tipo": "esame",
    "branca": "Gastroenterologia",
    "codiceNomenclatore": null,
    "codiceVerificato": false,
    "alias": [
      "colonscopia",
      "pancolonscopia"
    ]
  },
  {
    "slug": "pneumologia-prima-visita-spirometria",
    "nome": "Prima visita pneumologica con spirometria",
    "tipo": "visita",
    "branca": "Pneumologia",
    "codiceNomenclatore": null,
    "codiceVerificato": false,
    "alias": [
      "visita pneumologica + spirometria"
    ]
  },
  {
    "slug": "allergologia-prima-visita-prick-test",
    "nome": "Prima visita allergologica con prick test",
    "tipo": "visita",
    "branca": "Allergologia",
    "codiceNomenclatore": null,
    "codiceVerificato": false,
    "alias": [
      "visita allergologica prick test"
    ]
  },
  {
    "slug": "reumatologia-prima-visita",
    "nome": "Prima visita reumatologica",
    "tipo": "visita",
    "branca": "Reumatologia",
    "codiceNomenclatore": "89.7",
    "codiceVerificato": false,
    "alias": [
      "visita reumatologica"
    ]
  },
  {
    "slug": "rmn-encefalo-colonna",
    "nome": "Risonanza magnetica encefalo / colonna",
    "tipo": "esame",
    "branca": "Diagnostica per immagini",
    "codiceNomenclatore": null,
    "codiceVerificato": false,
    "alias": [
      "rm encefalo",
      "rm colonna",
      "risonanza magnetica encefalo"
    ]
  },
  {
    "slug": "tac-torace-addome",
    "nome": "TAC torace / addome",
    "tipo": "esame",
    "branca": "Diagnostica per immagini",
    "codiceNomenclatore": null,
    "codiceVerificato": false,
    "alias": [
      "tc torace",
      "tc addome",
      "tomografia computerizzata torace"
    ]
  },
  {
    "slug": "ecografia-addome-completo",
    "nome": "Ecografia addome completo",
    "tipo": "esame",
    "branca": "Diagnostica per immagini",
    "codiceNomenclatore": null,
    "codiceVerificato": false,
    "alias": [
      "eco addome completo",
      "ecografia addominale completa"
    ]
  },
  {
    "slug": "mammografia-bilaterale",
    "nome": "Mammografia bilaterale",
    "tipo": "esame",
    "branca": "Diagnostica per immagini",
    "codiceNomenclatore": null,
    "codiceVerificato": false,
    "alias": [
      "mammografia bilaterale",
      "mammografia entrambe le mammelle"
    ]
  }
];
