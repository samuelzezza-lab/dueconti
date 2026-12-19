"use client";

/**
 * QR patient delivery has been retired from the Sanità360 MVP.
 * Keep this component as a compatibility placeholder for existing imports.
 * Do not restore QR controls without a separate product and security review.
 */
export default function MedoraQrDelivery(_props: {
  organizationId: string | null;
  refreshKey?: number;
}) {
  return (
    <section className="work-quote-builder" aria-label="Consegna documenti al paziente">
      <div className="work-quote-heading">
        <div>
          <span className="work-eyebrow">DOCUMENTI PER IL PAZIENTE</span>
          <h2>Consegna tramite PDF</h2>
          <p>La condivisione tramite QR è stata ritirata. Sanità360 preparerà un PDF soltanto dopo la revisione e l’approvazione esplicita del professionista.</p>
        </div>
      </div>
      <p className="work-quote-warning">
        La generazione PDF e il canale di consegna sicuro sono ancora in fase di completamento. Per ora non inviare documenti sanitari reali tramite questa schermata.
      </p>
    </section>
  );
}
