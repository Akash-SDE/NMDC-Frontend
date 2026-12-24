import { APPROVAL_DEPARTMENTS, APPROVAL_STATUS, APPROVAL_STEP_LABELS } from "../../../constants/approval";
import {
  getDepartmentStepPresentation,
  getOverallStatusMessage,
  getPendingDepartmentsForApproval,
} from "../../../utils/approvalUtils";

const STAGE_DEPARTMENTS = [
  APPROVAL_DEPARTMENTS.OPERATIONS,
  APPROVAL_DEPARTMENTS.CW,
  APPROVAL_DEPARTMENTS.COMMERCIAL,
  APPROVAL_DEPARTMENTS.NMDC,
];

export const POST_LOADING_STAGE_COLUMNS = [
  { id: APPROVAL_DEPARTMENTS.OPERATIONS, label: "Railway Operations" },
  { id: APPROVAL_DEPARTMENTS.CW, label: "C&W Check" },
  { id: APPROVAL_DEPARTMENTS.COMMERCIAL, label: "Commercial Check" },
  { id: APPROVAL_DEPARTMENTS.NMDC, label: "NMDC Check" },
];

export function getPostLoadingStageDisplay(approval, department) {
  const presentation = getDepartmentStepPresentation(approval, department);
  const step = approval?.[department];

  if (presentation === "complete") {
    return { label: "Completed", tone: "completed", timestamp: step?.approvedAt ?? null };
  }
  if (presentation === "rejected") {
    return { label: "Rejected", tone: "rejected", timestamp: step?.approvedAt ?? null };
  }
  if (presentation === "not_required") {
    return { label: "N/A", tone: "muted", timestamp: null };
  }
  if (presentation === "actionable") {
    return { label: "In Progress", tone: "in_progress", timestamp: null };
  }
  return { label: "Pending", tone: "pending", timestamp: null };
}

export function getPostLoadingCurrentHolder(approval) {
  const pending = getPendingDepartmentsForApproval(approval);
  if (!pending.length) return null;
  return APPROVAL_STEP_LABELS[pending[0]];
}

export function getPostLoadingLastStatusChange(approval) {
  if (!approval) return null;
  let latest = approval.createdAt ?? null;

  for (const department of STAGE_DEPARTMENTS) {
    const at = approval[department]?.approvedAt;
    if (at && (!latest || String(at) > String(latest))) latest = at;
  }

  for (const entry of approval.history ?? []) {
    const at = entry?.at ?? entry?.timestamp ?? entry?.createdAt;
    if (at && (!latest || String(at) > String(latest))) latest = at;
  }

  return latest;
}

function isDoneApproval(approval) {
  return (
    approval?.status === APPROVAL_STATUS.DONE || approval?.status === APPROVAL_STATUS.APPROVED
  );
}

export function summarizePostLoadingQueue(approvals = []) {
  const rows = approvals ?? [];
  const counts = {
    total: rows.length,
    withOperations: 0,
    withCw: 0,
    withCommercial: 0,
    withNmdc: 0,
    cleared: 0,
  };

  for (const approval of rows) {
    if (isDoneApproval(approval)) {
      counts.cleared += 1;
      continue;
    }

    const pending = getPendingDepartmentsForApproval(approval);
    const primary = pending[0];
    if (primary === APPROVAL_DEPARTMENTS.OPERATIONS) counts.withOperations += 1;
    else if (primary === APPROVAL_DEPARTMENTS.CW) counts.withCw += 1;
    else if (primary === APPROVAL_DEPARTMENTS.COMMERCIAL) counts.withCommercial += 1;
    else if (primary === APPROVAL_DEPARTMENTS.NMDC) counts.withNmdc += 1;
  }

  return counts;
}

export function getPostLoadingOverallStatusTone(approval) {
  const message = getOverallStatusMessage(approval);
  if (message === "Done") return "done";
  if (message === "Rejected") return "rejected";
  if (message.includes("NMDC")) return "nmdc";
  if (message.includes("Commercial")) return "commercial";
  if (message.includes("C&W")) return "cw";
  if (message.includes("Operations")) return "operations";
  return "default";
}