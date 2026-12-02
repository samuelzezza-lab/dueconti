(() => {
  "use strict";
  const title = document.getElementById("hero-title");
  const VARIANT_KEY = "sbrigo-ab-variant";
  const SOURCE_KEY = "sbrigo-source";
  const read = (key) => { try { return sessionStorage.getItem(key); } catch { return null; } };
  const write = (key, value, persistent = false) => {
    try { (persistent ? localStorage : sessionStorage).setItem(key, value); } catch {}
  };

  let source = new URLSearchParams(location.search).get("fonte");
  if (source) write(SOURCE_KEY, source.trim().slice(0, 80));
  source = read(SOURCE_KEY) || "diretto";

  let variant = "";
  try { variant = localStorage.getItem(VARIANT_KEY) || ""; } catch {}
  if (!["A", "B"].includes(variant)) {
    variant = Math.random() < 0.5 ? "A" : "B";
    write(VARIANT_KEY, variant, true);
  }
  if (title) title.textContent = variant === "A"
    ? "Disdire un abbonamento non dovrebbe essere una battaglia."
    : "Ci pensa Sbrigo: disdette e rimborsi senza stress.";

  const header = document.querySelector(".site-header");
  const updateHeader = () => header?.classList.toggle("scrolled", window.scrollY > 4);
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  document.querySelectorAll(".faq-question").forEach((button) => {
    button.addEventListener("click", () => {
      const open = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!open));
      const panel = document.getElementById(button.getAttribute("aria-controls"));
      if (panel) panel.hidden = open;
      const symbol = button.querySelector("span");
      if (symbol) symbol.textContent = open ? "+" : "−";
    });
  });

  const siteKey = window.SBRIGO_TURNSTILE_SITE_KEY || "";
  const turnstileSlots = [...document.querySelectorAll("[data-turnstile]")];
  const widgets = new WeakMap();
  let turnstileReady = false;

  const loadTurnstile = () => {
    if (!siteKey || siteKey === "INSERISCI_LA_SITE_KEY" || !turnstileSlots.length) return;
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (!window.turnstile) return;
      turnstileReady = true;
      turnstileSlots.forEach((slot) => {
        const widget = window.turnstile.render(slot, {
          sitekey: siteKey,
          theme: "light",
          appearance: "interaction-only",
          callback: (token) => { slot.dataset.token = token; },
          "expired-callback": () => { delete slot.dataset.token; },
          "error-callback": () => { delete slot.dataset.token; }
        });
        widgets.set(slot, widget);
      });
    };
    document.head.append(script);
  };
  loadTurnstile();

  const showError = (form, selector, message) => {
    const node = form.querySelector(selector);
    if (node) {
      node.textContent = message;
      node.classList.toggle("is-error", message.startsWith("Qualcosa è andato storto."));
    }
  };

  const resetWidget = (form) => {
    const slot = form.querySelector("[data-turnstile]");
    if (slot && widgets.has(slot) && window.turnstile) {
      window.turnstile.reset(widgets.get(slot));
      delete slot.dataset.token;
    }
  };

  document.querySelectorAll("[data-waitlist-form]").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      showError(form, "[data-email-error]", "");
      showError(form, "[data-consent-error]", "");
      showError(form, "[data-form-status]", "");

      const emailInput = form.querySelector('input[type="email"]');
      const consent = form.querySelector('input[name="consenso"]');
      const email = (emailInput?.value || "").trim().toLowerCase();
      const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

      if (!emailValid) {
        showError(form, "[data-email-error]", "Inserisci un'email valida.");
        emailInput?.focus();
        return;
      }
      if (!consent?.checked) {
        showError(form, "[data-consent-error]", "Per iscriverti devi accettare l'informativa privacy.");
        consent?.focus();
        return;
      }
      if (!siteKey || siteKey === "INSERISCI_LA_SITE_KEY" || !turnstileReady) {
        showError(form, "[data-form-status]", "La lista d'attesa è in configurazione. Riprova più tardi.");
        return;
      }

      const slot = form.querySelector("[data-turnstile]");
      const token = slot?.dataset.token || "";
      if (!token) {
        showError(form, "[data-form-status]", "Completa il controllo di sicurezza e riprova.");
        return;
      }

      const button = form.querySelector('button[type="submit"]');
      const originalText = button.textContent;
      button.disabled = true;
      button.textContent = "Invio in corso...";

      try {
        const response = await fetch("/api/waitlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            consenso: true,
            turnstileToken: token,
            variante: variant,
            fonte: source
          })
        });
        const result = await response.json().catch(() => ({}));

        if (response.ok && result.status === "ok") {
          form.hidden = true;
          const success = form.parentElement.querySelector("[data-success]");
          if (success) success.hidden = false;
          const trust = form.parentElement.querySelector(".trust-line");
          if (trust) trust.hidden = true;
          return;
        }

        if (result.code === "invalid_email") {
          showError(form, "[data-email-error]", "Inserisci un'email valida.");
        } else if (result.code === "consent_required") {
          showError(form, "[data-consent-error]", "Per iscriverti devi accettare l'informativa privacy.");
        } else {
          showError(form, "[data-form-status]", "Qualcosa è andato storto. Riprova tra un attimo.");
        }
        resetWidget(form);
      } catch {
        showError(form, "[data-form-status]", "Qualcosa è andato storto. Riprova tra un attimo.");
        resetWidget(form);
      } finally {
        if (!form.hidden) {
          button.disabled = false;
          button.textContent = originalText;
        }
      }
    });
  });
})();
