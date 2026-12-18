export const practiceTaskIds = [
  "practice_reimbursement_check",
  "practice_record_audit",
  "practice_prescription_check",
  "practice_fse_readiness",
  "practice_studio_status",
] as const;

export const practiceProfessionIds = ["doctor", "physio", "nurse"] as const;
export const practiceCaseStatuses = ["in_progress", "completed"] as const;

// Keep aligned with the five visible checklists in professional-tools.tsx.
export const practiceChecklistItemCounts: Record<PracticeTaskId, Record<PracticeProfessionId, number>> = {
  practice_reimbursement_check: { doctor: 5, physio: 7, nurse: 5 },
  practice_record_audit: { doctor: 5, physio: 6, nurse: 5 },
  practice_prescription_check: { doctor: 5, physio: 5, nurse: 5 },
  practice_fse_readiness: { doctor: 6, physio: 5, nurse: 5 },
  practice_studio_status: { doctor: 4, physio: 4, nurse: 4 },
};

type PracticeTaskId = (typeof practiceTaskIds)[number];
type PracticeProfessionId = (typeof practiceProfessionIds)[number];

export type PracticeCaseInput = {
  organizationId: string;
  task: (typeof practiceTaskIds)[number];
  profession: (typeof practiceProfessionIds)[number];
  status: (typeof practiceCaseStatuses)[number];
  checkedItems: number[];
  documentId: string | null;
};

export function parsePracticeCaseInput(input: unknown, organizationId: string): PracticeCaseInput | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const body = input as Record<string, unknown>;
  if (
    body.organizationId !== organizationId ||
    typeof body.task !== "string" || !practiceTaskIds.includes(body.task as (typeof practiceTaskIds)[number]) ||
    typeof body.profession !== "string" || !practiceProfessionIds.includes(body.profession as (typeof practiceProfessionIds)[number]) ||
    typeof body.status !== "string" || !practiceCaseStatuses.includes(body.status as (typeof practiceCaseStatuses)[number]) ||
    !Array.isArray(body.checkedItems) || body.checkedItems.length > 30 ||
    !body.checkedItems.every((item) => Number.isInteger(item) && (item as number) >= 0 && (item as number) <= 29) ||
    new Set(body.checkedItems).size !== body.checkedItems.length
  ) return null;

  const task = body.task as PracticeTaskId;
  const profession = body.profession as PracticeProfessionId;
  const itemCount = practiceChecklistItemCounts[task][profession];
  if (
    !body.checkedItems.every((item) => (item as number) < itemCount) ||
    (body.status === "completed" && body.checkedItems.length !== itemCount)
  ) return null;

  const documentId = body.documentId === null || body.documentId === undefined || body.documentId === ""
    ? null
    : typeof body.documentId === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.documentId)
      ? body.documentId
      : undefined;
  if (documentId === undefined) return null;

  return {
    organizationId,
    task,
    profession,
    status: body.status as PracticeCaseInput["status"],
    checkedItems: body.checkedItems as number[],
    documentId,
  };
}
