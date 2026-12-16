import { TERRITORI_SANITARI } from "@/config/territori-sanitari";
export function verificaCoperturaTerritoriale(codici: string[]) {
 const presenti=new Set(codici);
 const mancanti=TERRITORI_SANITARI.filter(x=>!presenti.has(x.codice)).map(x=>x.nome);
 return {totale:TERRITORI_SANITARI.length,presenti:TERRITORI_SANITARI.length-mancanti.length,mancanti,completo:mancanti.length===0};
}
