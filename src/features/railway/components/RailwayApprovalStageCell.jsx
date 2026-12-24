import PostLoadingStageBadge from "./PostLoadingStageBadge";
import { getPostLoadingStageDisplay } from "../utils/postLoadingPresentation";

export default function RailwayApprovalStageCell({
  approval,
  department = null,
  presentation: _presentation,
  onReview: _onReview,
  userDepartment: _userDepartment,
  isAdminProxy: _isAdminProxy,
}) {
  if (!department) return null;
  const display = getPostLoadingStageDisplay(approval, department);
  return (
    <PostLoadingStageBadge
      label={display.label}
      tone={display.tone}
      timestamp={display.timestamp}
    />
  );
}

export function RailwayNmdcStageCell({ approval, presentation: _presentation }) {
  const display = getPostLoadingStageDisplay(approval, "nmdc");
  return (
    <PostLoadingStageBadge
      label={display.label}
      tone={display.tone}
      timestamp={display.timestamp}
    />
  );
}