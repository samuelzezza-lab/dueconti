/** Inizializzazione comune: nessun tracker e nessuna richiesta remota. */
document.documentElement.classList.add("js-enabled");
document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;
  const target = document.querySelector(link.getAttribute("href"));
  if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
});
