const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status,
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=600, s-maxage=900",
    "X-Content-Type-Options": "nosniff",
    ...headers
  }
});

async function offers(request) {
  const incoming = new URL(request.url);
  const query = (incoming.searchParams.get("query") || "").trim();
  const city = (incoming.searchParams.get("city") || "").trim();

  if (query.length < 2 || query.length > 70 || !city || city.length > 60) {
    return json(
      { error: "invalid_parameters", message: "Inserisci un prodotto e una città validi." },
      400,
      { "Cache-Control": "no-store" }
    );
  }

  const upstream = new URL("https://www.prezzinvista.it/api/v1/offers");
  upstream.searchParams.set("query", query);
  upstream.searchParams.set("city", city);
  upstream.searchParams.set("sort", "price");
  upstream.searchParams.set("limit", "25");

  try {
    const response = await fetch(upstream.toString(), {
      headers: {
        "Accept": "application/json",
        "User-Agent": "SpesaMeno/0.1 (Italian grocery price comparison)"
      },
      cf: { cacheTtl: 900, cacheEverything: true }
    });

    if (!response.ok) {
      return json(
        {
          error: "source_unavailable",
          message: response.status === 429
            ? "Troppe ricerche in poco tempo. Riprova tra un minuto."
            : "La fonte delle offerte non è momentaneamente disponibile. Riprova più tardi."
        },
        response.status === 429 ? 429 : 502,
        { "Cache-Control": "no-store" }
      );
    }

    const data = await response.json();
    return json({ ...data, source: "Prezzi in Vista", retrieved_at: new Date().toISOString() });
  } catch {
    return json(
      { error: "source_unavailable", message: "Non è stato possibile contattare la fonte delle offerte." },
      502,
      { "Cache-Control": "no-store" }
    );
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/offers") {
      if (request.method !== "GET") {
        return json(
          { error: "method_not_allowed" },
          405,
          { "Allow": "GET", "Cache-Control": "no-store" }
        );
      }
      return offers(request);
    }

    if (url.pathname.startsWith("/api/")) {
      return json({ error: "not_found" }, 404, { "Cache-Control": "no-store" });
    }

    return env.ASSETS.fetch(request);
  }
};
