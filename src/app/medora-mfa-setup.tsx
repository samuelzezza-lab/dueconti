"use client";

import { useCallback, useEffect, useState } from "react";
import { medoraSupabase } from "@/lib/medora-client";

export default function MedoraMfaSetup() {
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [currentLevel, setCurrentLevel] = useState<string | null>(null);
  const [verifiedFactorId, setVerifiedFactorId] = useState<string | null>(null);
  const [factorId, setFactorId] = useState<string | null>(null);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState("");
  const [secret, setSecret] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const refreshStatus = useCallback(async () => {
    setLoading(true);
    try {
      const [factorResult, assuranceResult] = await Promise.all([
        medoraSupabase.auth.mfa.listFactors(),
        medoraSupabase.auth.mfa.getAuthenticatorAssuranceLevel(),
      ]);
      if (factorResult.error) throw factorResult.error;
      if (assuranceResult.error) throw assuranceResult.error;
      const verified = factorResult.data.totp.find((factor) => factor.status === "verified");
      setVerifiedFactorId(verified?.id ?? null);
      setCurrentLevel(assuranceResult.data.currentLevel ?? null);
    } catch {
      setError("Non riesco a verificare lo stato della protezione MFA. Riprova.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus]);

  async function beginChallenge(selectedFactorId: string) {
    const { data, error: challengeError } = await medoraSupabase.auth.mfa.challenge({
      factorId: selectedFactorId,
    });
    if (challengeError) throw challengeError;
    setFactorId(selectedFactorId);
    setChallengeId(data.id);
  }

  async function enroll() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { data: existingFactors, error: listError } = await medoraSupabase.auth.mfa.listFactors();
      if (listError) throw listError;
      for (const factor of existingFactors.all.filter((item) => item.factor_type === "totp" && item.status === "unverified")) {
        const { error: removeError } = await medoraSupabase.auth.mfa.unenroll({ factorId: factor.id });
        if (removeError) throw removeError;
      }
      const { data, error: enrollError } = await medoraSupabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Sanità360",
      });
      if (enrollError) throw enrollError;
      if (!data?.id || !data.totp?.qr_code || !data.totp?.secret) {
        throw new Error("Impossibile generare il codice MFA.");
      }
      setFactorId(data.id);
      setQrCode(data.totp.qr_code);
      setSecret(data.totp.secret);
      await beginChallenge(data.id);
      setMessage("Scansiona il codice con un'app Authenticator, poi inserisci il codice a 6 cifre.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Non è stato possibile avviare la configurazione MFA.");
    } finally {
      setBusy(false);
    }
  }

  async function challengeExistingFactor() {
    if (!verifiedFactorId) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await beginChallenge(verifiedFactorId);
      setMessage("Inserisci il codice a 6 cifre mostrato dalla tua app Authenticator.");
    } catch {
      setError("Non è stato possibile avviare la verifica MFA. Accedi di nuovo e riprova.");
    } finally {
      setBusy(false);
    }
  }

  async function verify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!factorId || !challengeId || !/^\\d{6}$/.test(code.trim())) {
      setError("Inserisci il codice numerico di 6 cifre.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { error: verifyError } = await medoraSupabase.auth.mfa.verify({
        factorId,
        challengeId,
        code: code.trim(),
      });
      if (verifyError) throw verifyError;
      await medoraSupabase.auth.refreshSession();
      setCode("");
      setChallengeId(null);
      setQrCode("");
      setSecret("");
      setFactorId(null);
      await refreshStatus();
      setMessage("Verifica completata. La sessione è ora protetta con MFA.");
    } catch {
      setError("Codice non valido o scaduto. Controlla l'orologio del telefono e riprova.");
    } finally {
      setBusy(false);
    }
  }

  const qrSource = qrCode
    ? qrCode.startsWith("data:")
      ? qrCode
      : "data:image/svg+xml;charset=utf-8," + encodeURIComponent(qrCode)
    : "";

  return (
    <section className="account-live-card account-live-secondary" aria-labelledby="sanita360-mfa-title">
      <h2 id="sanita360-mfa-title">Protezione dell'account con verifica in due passaggi</h2>
      <p>Per proteggere documenti, agenda e dati dello studio, Sanità360 richiede una sessione MFA verificata.</p>
      {loading ? <p>Controllo della protezione in corso…</p> : currentLevel === "aal2" ? (
        <p className="account-live-success" role="status">MFA attiva e verificata per questa sessione.</p>
      ) : (
        <>
          {verifiedFactorId ? (
            <button type="button" className="account-live-primary" onClick={() => void challengeExistingFactor()} disabled={busy || Boolean(challengeId)}>
              {busy ? "Attendi…" : "Verifica con l'app Authenticator"}
            </button>
          ) : (
            <button type="button" className="account-live-primary" onClick={() => void enroll()} disabled={busy || Boolean(challengeId)}>
              {busy ? "Preparazione…" : "Attiva la verifica in due passaggi"}
            </button>
          )}
          {qrSource && (
            <div className="account-live-mfa-setup">
              <img src={qrSource} alt="Codice QR per configurare Sanità360 nell'app Authenticator" width={220} height={220} />
              <p>Se non puoi scansionare il codice, inserisci manualmente questa chiave nell'app Authenticator:</p>
              <p><code>{secret}</code></p>
            </div>
          )}
          {challengeId && (
            <form className="account-live-form" onSubmit={verify}>
              <label>Codice di verifica a 6 cifre
                <input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  minLength={6}
                  maxLength={6}
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  required
                />
              </label>
              <button type="submit" className="account-live-primary" disabled={busy || code.length !== 6}>
                {busy ? "Verifica…" : "Conferma codice"}
              </button>
            </form>
          )}
        </>
      )}
      {message && <p className="account-live-success" role="status">{message}</p>}
      {error && <p className="account-live-error" role="alert">{error}</p>}
    </section>
  );
}
