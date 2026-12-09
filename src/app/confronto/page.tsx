import ConfrontoClient from "./ConfrontoClient";

export const metadata = {
  title: "Confronta tempi e costi della sanità pubblica e privata",
  description: "Confronta le attese del servizio sanitario, il ticket e i prezzi privati con fonti, date e limiti dei dati.",
};

export default function ConfrontoPage() {
  return <ConfrontoClient />;
}
