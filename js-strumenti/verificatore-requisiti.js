import {regoleVerificatore} from "../data/regole-verificatore.js";
const box=document.getElementById("rule-status");
if(!Array.isArray(regoleVerificatore.misure)||regoleVerificatore.misure.length===0)box.textContent="Dati insufficienti / verifica mirata necessaria. "+regoleVerificatore.nota+" Nessun requisito o termine viene stimato.";
else box.textContent="Sono disponibili "+regoleVerificatore.misure.length+" schede di regole verificate.";
