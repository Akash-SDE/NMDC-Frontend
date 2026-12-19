import { Navigate, Route, Routes } from "react-router-dom";
import EDemandManagementPage from "../../../pages/admin/edemand/EDemandManagementPage";

export default function EDemandPage() {
  return (
    <Routes>
      <Route index element={<Navigate to="manage" replace />} />
      <Route path="permit" element={<Navigate to="../manage" replace />} />
      <Route path="manage/*" element={<EDemandManagementPage />} />
      <Route path="*" element={<Navigate to="manage" replace />} />
    </Routes>
  );
}