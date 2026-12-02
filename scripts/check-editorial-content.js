const fs=require('node:fs');
const path=require('node:path');
const root=process.cwd();
const guides=['guida-acconti-f24.html','guida-coefficiente-ateco.html','guida-dipendente-piva.html','guida-forfettario.html','guida-ral-netto.html','guida-tredicesima-quattordicesima.html'];
const details=['dettagli-stipendio-netto.html','dettagli-partita-iva.html','dettagli-confronto.html','dettagli-mobilita.html','dettagli-proiezioni.html','dettagli-bivio-vita.html'];
const tools=['stipendio-netto.html','partita-iva.html','confronto.html','mobilita.html','proiezioni.html','bivio-vita.html'];
const subGuides=['approfondimento-auto.html','approfondimento-casa.html','approfondimento-atenei.html'];
const errors=[];
function read(file){return fs.readFileSync(path.join(root,file),'utf8');}
function bodyText(html){return html.replace(/<script[\s\S]*?<\/script>/gi,' ').replace(/<style[\s\S]*?<\/style>/gi,' ').replace(/<header[\s\S]*?<\/header>/gi,' ').replace(/<footer[\s\S]*?<\/footer>/gi,' ').replace(/<[^>]+>/g,' ').replace(/&[a-z#0-9]+;/gi,' ').replace(/\s+/g,' ').trim();}
function words(html){return bodyText(html).split(/\s+/).filter(Boolean).length;}
function sectionAfter(html,heading,next){const i=html.indexOf(heading);if(i<0)return '';const j=next?html.indexOf(next,i+heading.length):-1;return html.slice(i,j<0?undefined:j);}
for(const file of guides){const h=read(file),n=words(h),faq=sectionAfter(h,'Domande frequenti','<h2>Fonti');const count=(faq.match(/<h3>/gi)||[]).length;if(n<1200||n>1800)errors.push(file+': guida '+n+' parole (attese 1200–1800)');if(count<8)errors.push(file+': FAQ '+count+' (attese almeno 8)');}
for(const file of details){const h=read(file),n=words(h);const count=(h.match(/class="faq-question"/gi)||[]).length;if(n<700)errors.push(file+': approfondimento '+n+' parole (minimo 700)');if(count<6)errors.push(file+': FAQ '+count+' (minimo 6)');}
for(const file of tools){const h=read(file),faq=sectionAfter(h,'Domande frequenti','</section>');const count=(faq.match(/<details/gi)||[]).length;if(count<6)errors.push(file+': FAQ '+count+' (minimo 6)');}
for(const file of subGuides){const h=read(file),n=words(h),faq=sectionAfter(h,'Domande frequenti','<p class="notice">');const count=(faq.match(/<h3>/gi)||[]).length;if(n<1200)errors.push(file+': approfondimento '+n+' parole (minimo 1200 incluse FAQ)');if(count<6)errors.push(file+': FAQ '+count+' (minimo 6)');}
const required=['href="chi-siamo.html"','href="metodologia.html"','href="fonti-ufficiali.html"','href="privacy.html"','href="cookie.html"','href="contatti.html"','href="termini.html"','href="trasparenza.html"'];
const allHtml=['index.html','guide.html','chi-siamo.html','metodologia.html','fonti-ufficiali.html','trasparenza.html',...tools,...details,...guides,...subGuides,'privacy.html','cookie.html','termini.html','contatti.html'];
for(const file of allHtml){const h=read(file);for(const link of required){if(!h.includes(link))errors.push(file+': link mancante '+link);}if(!h.includes('Disclaimer'))errors.push(file+': disclaimer non visibile');}
const sitemap=read('sitemap.xml');for(const file of ['fonti-ufficiali.html','trasparenza.html',...subGuides])if(!sitemap.includes('https://dueconti.it/'+file))errors.push('sitemap.xml: manca '+file);
if(errors.length){console.error(errors.join('\n'));process.exit(1);}
console.log('Controlli editoriali superati: guide, approfondimenti, FAQ, disclaimer, navigazione e sitemap.');
