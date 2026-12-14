export type JsonResponse = Record<string, unknown>;

/** Read JSON without assuming that every proxy/CDN error is JSON. */
export async function readJsonResponse(response: Response): Promise<JsonResponse> {
  const raw = await response.text();
  if (!raw.trim()) {
    if (!response.ok) throw new Error(`Il servizio ha risposto con HTTP ${response.status}.`);
    throw new Error("Il servizio ha restituito una risposta vuota.");
  }
  let value: unknown;
  try { value = JSON.parse(raw); }
  catch {
    const detail = raw.replace(/\\s+/g, " ").trim().slice(0, 180);
    const methodNotAllowed = response.status === 405 || /method not allowed/i.test(detail);
    throw new Error(methodNotAllowed
      ? `Il servizio ha rifiutato il metodo HTTP (405). Controlla endpoint e metodo della richiesta. Risposta: ${detail}`
      : `Risposta non valida dal servizio (HTTP ${response.status}): ${detail || "contenuto non JSON"}`);
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Il servizio ha restituito un formato di risposta non valido.");
  }
  return value as JsonResponse;
}
