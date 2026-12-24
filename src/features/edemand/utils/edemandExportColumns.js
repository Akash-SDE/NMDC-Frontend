import { formatDateForTable } from "../../../utils/dateUtils";
import { getEDemandStatusMeta } from "./edemandMappers";

export const EDEMAND_EXPORT_COLUMNS = [
  { key: "fNote", label: "E-Demand No.", getValue: (row) => row.fNote || "-" },
  {
    key: "date",
    label: "Date",
    getValue: (row) => formatDateForTable(row.date) || "-",
  },
  { key: "customer", label: "Customer", getValue: (row) => row.customer || "-" },
  { key: "destination", label: "Destination", getValue: (row) => row.destination || "-" },
  { key: "oreType", label: "Ore Type", getValue: (row) => row.oreType || "-" },
  { key: "salesType", label: "Sales Type", getValue: (row) => row.salesType || "-" },
  {
    key: "status",
    label: "Status",
    getValue: (row) => getEDemandStatusMeta(row).label,
  },
  { key: "remarks", label: "Remarks", getValue: (row) => row.remarks || "" },
];