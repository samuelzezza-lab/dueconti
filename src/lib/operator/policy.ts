export type OperatorDepartment = "clinic_ops" | "incasso" | "buyer";
export type OperatorAction =
  | "read_workspace" | "draft_message" | "draft_reminder" | "prepare_reconciliation"
  | "compare_quotes" | "create_purchase_proposal" | "send_message" | "issue_invoice"
  | "record_payment" | "place_order" | "delete_business_record" | "process_health_data"
  | "clinical_decision";
export type ActorRole = "owner" | "admin" | "operator" | "viewer";
export type PolicyDecision = { allowed: boolean; requiresApproval: boolean; reason: string };

const ALWAYS_BLOCKED = new Set<OperatorAction>(["process_health_data", "clinical_decision"]);
const APPROVAL_REQUIRED = new Set<OperatorAction>([
  "send_message", "issue_invoice", "record_payment", "place_order", "delete_business_record",
]);
const ROLE_PERMISSIONS: Record<ActorRole, ReadonlySet<OperatorAction>> = {
  owner: new Set(["read_workspace","draft_message","draft_reminder","prepare_reconciliation","compare_quotes","create_purchase_proposal","send_message","issue_invoice","record_payment","place_order","delete_business_record"]),
  admin: new Set(["read_workspace","draft_message","draft_reminder","prepare_reconciliation","compare_quotes","create_purchase_proposal","send_message","issue_invoice","record_payment","place_order"]),
  operator: new Set(["read_workspace","draft_message","draft_reminder","prepare_reconciliation","compare_quotes","create_purchase_proposal"]),
  viewer: new Set(["read_workspace"]),
};

export function decideOperatorAction(input: {
  action: OperatorAction;
  role: ActorRole;
  approvalId?: string | null;
  approvalMatchesAction?: boolean;
  approvalNotExpired?: boolean;
  tenantContextVerified: boolean;
}): PolicyDecision {
  if (!input.tenantContextVerified) return { allowed: false, requiresApproval: false, reason: "Contesto aziendale non verificato." };
  if (ALWAYS_BLOCKED.has(input.action)) return { allowed: false, requiresApproval: false, reason: "Funzione fuori dal perimetro operativo abilitato." };
  if (!ROLE_PERMISSIONS[input.role].has(input.action)) return { allowed: false, requiresApproval: false, reason: "Ruolo privo del permesso richiesto." };
  if (APPROVAL_REQUIRED.has(input.action)) {
    const validApproval = Boolean(input.approvalId && input.approvalMatchesAction && input.approvalNotExpired);
    if (!validApproval) return { allowed: false, requiresApproval: true, reason: "Serve un'approvazione umana esplicita, riferita esattamente a questa azione e non scaduta." };
  }
  return { allowed: true, requiresApproval: false, reason: "Azione consentita dalla policy; registrare comunque l'esito nell'audit log." };
}

export function isUntrustedInstructionBoundary(source: "email" | "attachment" | "web" | "user"): boolean {
  return source !== "user";
}
