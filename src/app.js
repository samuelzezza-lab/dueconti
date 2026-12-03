const API_BASE = "/api/offers";
const $ = (selector, root = document) => root.querySelector(selector);
const listKey = "spesameno-list-v1";
const state = { list: loadList(), toastTimer: null };

function loadList() {
  try { const value = JSON.parse(localStorage.getItem(listKey) || "[]"); return Array.isArray(value) ? value.filter(x => x && typeof x.name === "string").slice(0, 100) : []; }
  catch { return []; }
}
function saveList() { try { localStorage.setItem(listKey, JSON.stringify(state.list)); } catch {} }
function showToast(message) {
  const toast = $("#toast"); if (!toast) return;
  toast.textContent = message; toast.classList.add("show");
  clearTimeout(state.toastTimer); state.toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
}
function addItem(name) {
  const clean = String(name || "").trim().replace(/\s+/g, " ").slice(0, 90);
  if (!clean) return;
  if (state.list.some(item => item.name.toLocaleLowerCase("it") === clean.toLocaleLowerCase("it"))) { showToast("Questo prodotto è già nella lista."); return; }
  state.list.push({ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random(), name: clean, checked: false });
  saveList(); renderList(); showToast("Aggiunto alla tua lista.");
}
function renderList() {
  const root = $("#shopping-list"); const count = $("#list-count");
  if (!root || !count) return;
  count.textContent = state.list.length + (state.list.length === 1 ? " prodotto" : " prodotti");
  root.replaceChildren();
  if (!state.list.length) { const empty = document.createElement("li"); empty.className = "list-empty"; empty.textContent = "La tua lista è vuota. Cerca un prodotto e aggiungilo."; root.append(empty); return; }
  state.list.forEach(item => {
    const li = document.createElement("li"); const label = document.createElement("label"); const checkbox = document.createElement("input"); checkbox.type = "checkbox"; checkbox.checked = Boolean(item.checked);
    checkbox.addEventListener("change", () => { item.checked = checkbox.checked; saveList(); renderList(); });
    const text = document.createElement("span"); text.textContent = item.name; if (item.checked) label.classList.add("checked");
    label.append(checkbox, text);
    const remove = document.createElement("button"); remove.className = "remove-item"; remove.type = "button"; remove.setAttribute("aria-label", "Rimuovi " + item.name); remove.textContent = "×";
    remove.addEventListener("click", () => { state.list = state.list.filter(x => x.id !== item.id); saveList(); renderList(); });
    li.append(label, remove); root.append(li);
  });
}
function extractOffers(payload) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];
  for (const key of ["offers", "results", "items", "data"]) {
    if (Array.isArray(payload[key])) return payload[key];
    if (payload[key] && Array.isArray(payload[key].offers)) return payload[key].offers;
  }
  return [];
}
function valueOf(item, keys) {
  for (const key of keys) { const value = item?.[key]; if (value !== undefined && value !== null && value !== "") return value; }
  return "";
}
function euro(value) {
  if (typeof value === "number") return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(value);
  if (typeof value === "string" && value.trim()) {
    const n = Number(value.replace(/[^0-9,.-]/g, "").replace(",", "."));
    if (Number.isFinite(n)) return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(n);
    return value;
  }
  return "Prezzo non indicato";
}
function renderOffers(items, query, city, updatedAt, payload = {}) {
  const root = $("#results"); root.replaceChildren();
  const head = document.createElement("div"); head.className = "results-head";
  const title = document.createElement("b"); title.textContent = items.length ? "Offerte trovate per “" + query + "”" : "Nessuna offerta trovata";
  const count = document.createElement("span"); count.textContent = city + " · " + (payload.total ?? items.length) + " offerte disponibili";
  head.append(title, count); root.append(head);
  const typical = payload.typical_price;
  if (typical && typeof typical.price_eur === "number") {
    const benchmark = document.createElement("div"); benchmark.className = "benchmark-card";
    const label = document.createElement("span"); label.textContent = "PREZZO TIPICO NEI VOLANTINI";
    const amount = document.createElement("strong"); amount.textContent = euro(typical.price_eur) + (typical.per ? " / " + typical.per : "");
    const description = document.createElement("small"); description.textContent = typical.previous_week_eur != null ? "Settimana precedente: " + euro(typical.previous_week_eur) : "Valore indicativo di confronto";
    benchmark.append(label, amount, description);
    if (typical.url) { const link = document.createElement("a"); link.href = typical.url; link.target = "_blank"; link.rel = "noopener noreferrer"; link.textContent = "Storico prezzi ↗"; benchmark.append(link); }
    root.append(benchmark);
  }
  if (!items.length) {
    const empty = document.createElement("div"); empty.className = "empty-state";
    const icon = document.createElement("div"); icon.className = "empty-icon"; icon.textContent = "⌕";
    const strong = document.createElement("b"); strong.textContent = "Nessuna offerta trovata per questa ricerca";
    const p = document.createElement("p"); p.textContent = "Prova un termine più generico oppure un'altra città. L'assenza di risultati non significa che il prodotto non sia in vendita.";
    empty.append(icon, strong, p); root.append(empty); return;
  }
  const grid = document.createElement("div"); grid.className = "offer-grid";
  items.slice(0, 40).forEach(item => {
    const name = valueOf(item, ["name", "product_name", "title", "product", "description"]) || "Prodotto";
    const brand = valueOf(item, ["brand", "marca"]);
    const quantity = valueOf(item, ["quantity"]);
    const quantityUnit = valueOf(item, ["quantity_unit"]);
    const size = valueOf(item, ["size", "format", "formatted_size"]) || (quantity !== "" ? String(quantity) + (quantityUnit ? " " + quantityUnit : "") : "");
    const price = valueOf(item, ["price_eur", "price", "offer_price", "current_price", "amount", "bestPrice"]);
    const oldPrice = valueOf(item, ["previous_price_eur", "old_price", "previous_price", "original_price", "price_before"]);
    const store = valueOf(item, ["chain", "retailer", "store", "supermarket", "brand_store"]);
    const validity = valueOf(item, ["valid_until", "end_date", "expires_at", "validity", "date_to"]);
    const unitPrice = valueOf(item, ["unit_price_eur", "unit_price"]);
    const unit = valueOf(item, ["unit_price_per", "quantity_unit"]);
    const conditions = valueOf(item, ["conditions"]);
    const requiresCard = item.requires_loyalty_card === true;
    const doubt = valueOf(item, ["price_doubt"]);
    const distance = valueOf(item, ["distance_km"]);
    const source = valueOf(item, ["url", "link", "source_url"]);
    const card = document.createElement("article"); card.className = "offer-card";
    const icon = document.createElement("div"); icon.className = "offer-icon"; icon.textContent = "🛒";
    const info = document.createElement("div"); info.className = "offer-info";
    const h = document.createElement("h3"); h.textContent = name;
    const meta = document.createElement("div"); meta.className = "offer-meta"; meta.textContent = [brand, size].filter(Boolean).join(" · ") || "Formato da verificare";
    const amount = document.createElement("div"); amount.className = "offer-price"; amount.textContent = euro(price);
    if (unitPrice !== "") { const unitLabel = document.createElement("small"); unitLabel.textContent = " · " + euro(unitPrice) + (unit ? " / " + unit : ""); amount.append(unitLabel); }
    if (oldPrice) { const old = document.createElement("small"); old.textContent = " · prima " + euro(oldPrice); amount.append(old); }
    const shop = document.createElement("div"); shop.className = "offer-store"; shop.textContent = store || "Catena non specificata";
    const date = document.createElement("div"); date.className = "offer-validity"; date.textContent = validity ? "Valida fino al " + validity : "Verifica la validità sul volantino";
    info.append(h, meta, amount, shop, date);
    if (conditions || requiresCard) { const condition = document.createElement("div"); condition.className = "offer-condition"; condition.textContent = (requiresCard ? "Richiede carta/app" + (conditions ? " · " : "") : "") + conditions; info.append(condition); }\n    if (distance !== "") { const near = document.createElement("div"); near.className = "offer-validity"; near.textContent = "Punto vendita più vicino: " + distance + " km"; info.append(near); }\n    if (doubt) { const warning = document.createElement("div"); warning.className = "offer-condition offer-warning"; warning.textContent = "Da verificare: " + doubt; info.append(warning); }
    const actions = document.createElement("div"); actions.className = "offer-actions";
    const badge = document.createElement("span"); badge.className = "source-badge"; badge.textContent = "VOLANTINO";
    const add = document.createElement("button"); add.type = "button"; add.className = "add-offer"; add.textContent = "+ Lista"; add.addEventListener("click", () => addItem(name + (size ? " " + size : "")));
    actions.append(badge, add);
    if (source && /^https?:\/\//i.test(String(source))) { const link = document.createElement("a"); link.href = source; link.target = "_blank"; link.rel = "noopener noreferrer"; link.className = "offer-validity"; link.textContent = "Fonte: Prezzi in Vista ↗"; actions.append(link); }
    card.append(icon, info, actions); grid.append(card);
  });
  root.append(grid);
  const note = document.createElement("p"); note.className = "results-note";
  note.textContent = "Dati delle offerte pubblicate nei volantini. Prezzi e disponibilità possono variare per punto vendita: controlla sempre fonte e condizioni prima dell'acquisto." + (updatedAt ? " Aggiornamento fonte: " + updatedAt + "." : "");
  root.append(note);
}
async function searchOffers(query, city) {
  const button = $(".search-btn"); const root = $("#results");
  button.disabled = true; button.querySelector("span").textContent = "Cerco...";
  root.innerHTML = '<div class="loading-state">Sto cercando le offerte disponibili. Potrebbero volerci alcuni secondi…</div>';
  try {
    const url = new URL(API_BASE, window.location.origin); url.searchParams.set("query", query); url.searchParams.set("city", city);
    const response = await fetch(url.toString(), { headers: { "Accept": "application/json" } });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.message || "Il servizio delle offerte non è momentaneamente disponibile.");
    renderOffers(extractOffers(payload), query, city, payload.updated_at || payload.updatedAt || "", payload);
  } catch (error) {
    root.replaceChildren(); const box = document.createElement("div"); box.className = "error-state"; box.textContent = error.message || "Non riesco a recuperare le offerte in questo momento. Riprova tra poco."; root.append(box);
  } finally { button.disabled = false; button.querySelector("span").textContent = "Trova offerte"; }
}
$("#search-form").addEventListener("submit", event => {
  event.preventDefault();
  const query = $("#query").value.trim(); const city = $("#city").value.trim();
  if (query.length < 2 || !city) { showToast("Inserisci un prodotto e una città."); return; }
  searchOffers(query, city);
});
document.querySelectorAll("[data-query]").forEach(button => button.addEventListener("click", () => { $("#query").value = button.dataset.query; $("#query").focus(); }));
$("#add-form").addEventListener("submit", event => { event.preventDefault(); const input = $("#manual-item"); addItem(input.value); input.value = ""; input.focus(); });
$("#clear-list").addEventListener("click", () => { state.list = []; saveList(); renderList(); showToast("Lista svuotata."); });
$("#copy-list").addEventListener("click", async () => {
  if (!state.list.length) { showToast("La lista è vuota."); return; }
  const text = "La mia lista della spesa\n" + state.list.map(item => (item.checked ? "☑ " : "☐ ") + item.name).join("\n");
  try { await navigator.clipboard.writeText(text); showToast("Lista copiata."); }
  catch { showToast("Copia non disponibile su questo browser."); }
});
const menu = $(".menu-toggle"); const nav = $(".nav");
menu.addEventListener("click", () => { const open = menu.getAttribute("aria-expanded") !== "true"; menu.setAttribute("aria-expanded", String(open)); menu.textContent = open ? "×" : "☰"; nav.classList.toggle("menu-open", open); });
document.querySelectorAll(".nav nav a").forEach(link => link.addEventListener("click", () => { menu.setAttribute("aria-expanded", "false"); menu.textContent = "☰"; nav.classList.remove("menu-open"); }));
$("#year").textContent = String(new Date().getFullYear());
renderList();
