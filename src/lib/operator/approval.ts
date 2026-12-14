import { decideOperatorAction, type ActorRole, type OperatorAction, type PolicyDecision } from "./policy";

export type ApprovalSnapshot = {
  id: string;
  workspaceId: string;
  action: OperatorAction;
  payloadSha256: string;
  status: "pending" | "approved" | "rejected" | "expired" | "consumed";
  expiresAt: string;
};

function stable(value: unknown): string {
  if (value === undefined || typeof value === "function" || typeof value === "symbol") throw new TypeError("Payload non serializzabile.");
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${stable(record[key])}`).join(",")}}`;
}

export async function sha256Payload(payload: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(stable(payload));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Server-side gate. Call only after loading the actor and approval from trusted DB state. */
export async function authorizeOperatorAction(input: {
  workspaceId: string;
  verifiedWorkspaceId: string;
  role: ActorRole;
  action: OperatorAction;
  payload: unknown;
  approval?: ApprovalSnapshot | null;
  now?: Date;
}): Promise<PolicyDecision> {
  const tenantContextVerified = Boolean(input.workspaceId && input.workspaceId === input.verifiedWorkspaceId);
  let approvalMatchesAction = false;
  let approvalNotExpired = false;
  let approvalId: string | null = null;

  if (input.approval) {
    approvalId = input.approval.id;
    approvalMatchesAction =
      input.approval.workspaceId === input.workspaceId &&
      input.approval.action === input.action &&
      input.approval.status === "approved" &&
      input.approval.payloadSha256 === await sha256Payload(input.payload);
    approvalNotExpired = Number.isFinite(Date.parse(input.approval.expiresAt)) &&
      Date.parse(input.approval.expiresAt) > (input.now ?? new Date()).getTime();
  }

  return decideOperatorAction({
    action: input.action,
    role: input.role,
    tenantContextVerified,
    approvalId,
    approvalMatchesAction,
    approvalNotExpired,
  });
}
