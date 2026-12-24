import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ClipboardList,
  Eye,
  FilePlus,
  RefreshCw,
  Search,
} from "lucide-react";
import { EditIcon, ClearIcon, DeleteIcon } from "../../../components/icons";
import { formatDateForTable } from "../../../utils/dateUtils";
import DateOnlyInput from "../../../components/shared/DateOnlyInput";
import ConfirmDialog from "../../../components/shared/ConfirmDialog";
import Modal from "../../../components/shared/Modal";
import { SortHeaderButton } from "../../../components/shared/TableSortHeader";
import ThemedSelect from "../../../components/shared/ThemedSelect";
import Pagination from "../../../components/shared/Pagination";
import DataTablePanel, { STICKY_TABLE_HEAD_CLASS } from "../../../components/shared/DataTablePanel";
import RowActionsMenu from "../../../components/shared/RowActionsMenu";
import {
  ADMIN_DATA_TABLE_CLASS,
  ADMIN_TABLE_STICKY_ACTIONS_TD,
  ADMIN_TABLE_STICKY_ACTIONS_TH,
} from "../../../components/shared/tableDensity";
import PageFrame from "../../../components/layout/PageFrame";
import { useClientPagination } from "../../../hooks/useClientPagination";
import {
  UniformFormField,
  UniformSectionCard,
  uniformInputClass,
  uniformPrimaryButtonClass,
  uniformSecondaryButtonClass,
} from "../../../components/shared/UniformUi";
import { getErrorMessage } from "../../../api/apiError";
import {
  cancelEDemand,
  createEDemand,
  listEDemands,
  updateEDemand,
} from "../../../services/edemandService";
import { fetchCustomers } from "../../../services/customerService";
import { fetchDestinations } from "../../../services/destinationService";
import { fetchOreTypes } from "../../../services/oreTypeService";
import {
  SALES_TYPE_OPTIONS,
  EDEMAND_STATUS,
  EDEMAND_STATUS_OPTIONS,
  eDemandFormToApi,
  eDemandToForm,
  getEDemandStatusMeta,
} from "../../../features/edemand/utils/edemandMappers";
import { EDEMAND_EXPORT_COLUMNS } from "../../../features/edemand/utils/edemandExportColumns";
import RecordExportButtons from "../../../components/shared/RecordExportButtons";
import {
  exportRecordsToExcel,
  exportRecordsToPdf,
  resolveRowsForExport,
} from "../../../utils/recordExport";

const LIST_TAB = {
  ALL: "all",
  PENDING: "pending",
  MATURED: "matured",
};

function asResults(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.results)) return response.results;
  return [];
}

function toOptions(items, getLabel) {
  return items
    .filter((item) => item.status !== false)
    .map((item) => ({ id: item.id, label: getLabel(item) || `#${item.id}` }));
}

const initialDemandForm = {
  fNote: "",
  date: "",
  customer: "",
  destination: "",
  oreType: "",
  salesType: "",
  status: String(EDEMAND_STATUS.DISPATCHED),
  remarks: "",
};

const REMARKS_MAX_LENGTH = 250;

const pageShellClass = "flex min-h-0 flex-1 flex-col gap-4";
const pageHeaderClass =
  "flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between shrink-0";
const pageTitleClass =
  "text-[24px] sm:text-[28px] 3xl:text-[34px] 5xl:text-[44px] font-bold text-slate-800";
const pageSubtitleClass = "mt-1 text-[14px] 3xl:text-[17px] 5xl:text-[22px] text-slate-500";
const splitLayoutClass =
  "grid min-h-0 flex-1 grid-cols-1 items-stretch gap-4 lg:grid-cols-[minmax(0,34%)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] xl:grid-cols-[minmax(0,35%)_minmax(0,1fr)]";
const panelColumnClass = "flex min-h-0 min-w-0 flex-col";
const panelCardClass = "flex h-full min-h-0 flex-col lg:flex-1";

const listTabButtonClass = (active) =>
  `rounded-lg px-3 py-1.5 text-[12px] font-semibold whitespace-nowrap transition-all sm:px-4 sm:text-sm ${
    active
      ? "bg-linear-to-r from-blue-700 to-blue-600 text-white shadow-sm"
      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
  }`;

function formatDate(value) {
  return formatDateForTable(value) || "-";
}

function compareValues(a, b, order) {
  const left = typeof a === "string" ? a.toLowerCase() : a;
  const right = typeof b === "string" ? b.toLowerCase() : b;

  if (left === right) return 0;
  if (left > right) return order === "asc" ? 1 : -1;
  return order === "asc" ? -1 : 1;
}

function isPendingDemand(row) {
  return Number(row.status) === EDEMAND_STATUS.PENDING;
}

function isMaturedDemand(row) {
  const code = Number(row.status ?? EDEMAND_STATUS.DISPATCHED);
  return code !== EDEMAND_STATUS.PENDING && code !== EDEMAND_STATUS.CANCELLED;
}

function rowInDateRange(row, fromDate, toDate) {
  const value = row.date ? String(row.date).slice(0, 10) : "";
  if (fromDate && value && value < fromDate) return false;
  if (toDate && value && value > toDate) return false;
  return true;
}

function RequiredLabel({ children }) {
  return (
    <>
      {children}
      <span className="text-rose-500" aria-hidden>
        {" "}
        *
      </span>
    </>
  );
}

function SummaryTile({ label, value, tone = "slate" }) {
  const toneClass = {
    slate: "border-slate-200 bg-slate-50/80 text-slate-800",
    amber: "border-amber-200 bg-amber-50/80 text-amber-900",
    emerald: "border-emerald-200 bg-emerald-50/80 text-emerald-900",
    violet: "border-violet-200 bg-violet-50/80 text-violet-900",
  }[tone];

  return (
    <div className={`rounded-lg border px-3 py-2.5 ${toneClass}`}>
      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-0.5 text-[20px] font-extrabold leading-none tabular-nums">{value}</p>
    </div>
  );
}

export default function EDemandManagementPage() {
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [lookupOptions, setLookupOptions] = useState({
    customers: [],
    destinations: [],
    oreTypes: [],
  });
  const [demands, setDemands] = useState([]);
  const [demandsLoading, setDemandsLoading] = useState(true);
  const [demandSearch, setDemandSearch] = useState("");
  const [filterFromDate, setFilterFromDate] = useState("");
  const [filterToDate, setFilterToDate] = useState("");
  const [listTab, setListTab] = useState(LIST_TAB.ALL);
  const [demandSortBy, setDemandSortBy] = useState("id");
  const [demandSortOrder, setDemandSortOrder] = useState("asc");
  const [demandForm, setDemandForm] = useState(initialDemandForm);
  const [formMode, setFormMode] = useState("add");
  const [editingDemandId, setEditingDemandId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [viewTarget, setViewTarget] = useState(null);
  const [selectedRowIds, setSelectedRowIds] = useState(() => new Set());

  const loadDemands = useCallback(async () => {
    setDemandsLoading(true);
    try {
      const [rows, customers, destinations, oreTypes] = await Promise.all([
        listEDemands(),
        fetchCustomers({ page_size: 1000 }),
        fetchDestinations({ page_size: 1000 }),
        fetchOreTypes({ page_size: 1000 }),
      ]);
      setDemands(rows);
      setLookupOptions({
        customers: toOptions(asResults(customers), (item) => item.customer_name),
        destinations: toOptions(asResults(destinations), (item) => item.destination_name),
        oreTypes: toOptions(asResults(oreTypes), (item) => item.ore_type),
      });
    } catch (error) {
      setMessage(getErrorMessage(error, "Failed to load E-Demand records."));
    } finally {
      setDemandsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDemands();
  }, [loadDemands]);

  const summaryStats = useMemo(() => {
    const pending = demands.filter(isPendingDemand).length;
    const matured = demands.filter(isMaturedDemand).length;
    return {
      total: demands.length,
      pending,
      matured,
    };
  }, [demands]);

  const tabScopedRows = useMemo(() => {
    let byTab = demands;
    if (listTab === LIST_TAB.PENDING) {
      byTab = demands.filter(isPendingDemand);
    } else if (listTab === LIST_TAB.MATURED) {
      byTab = demands.filter(isMaturedDemand);
    }
    return byTab.filter((row) => rowInDateRange(row, filterFromDate, filterToDate));
  }, [demands, listTab, filterFromDate, filterToDate]);

  const demandSearchRows = useMemo(() => {
    const query = demandSearch.trim().toLowerCase();
    if (!query) return tabScopedRows;

    return tabScopedRows.filter((row) =>
      [
        row.id,
        row.fNote,
        row.date,
        row.customer,
        row.destination,
        row.oreType,
        row.salesType,
        getEDemandStatusMeta(row).label,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }, [tabScopedRows, demandSearch]);

  const demandRows = useMemo(
    () =>
      [...demandSearchRows].sort((a, b) => {
        const av =
          demandSortBy === "status" ? getEDemandStatusMeta(a).label : a[demandSortBy];
        const bv =
          demandSortBy === "status" ? getEDemandStatusMeta(b).label : b[demandSortBy];
        return compareValues(av, bv, demandSortOrder);
      }),
    [demandSearchRows, demandSortBy, demandSortOrder],
  );

  const demandPaging = useClientPagination(demandRows, {
    resetKey: `${listTab}|${demandSearch}|${filterFromDate}|${filterToDate}|${demandSortBy}|${demandSortOrder}`,
  });

  const isDemandListNarrowed =
    Boolean(demandSearch.trim()) || Boolean(filterFromDate || filterToDate);

  const pageRowIds = useMemo(() => demandPaging.pageItems.map((row) => row.id), [demandPaging.pageItems]);
  const allPageSelected =
    pageRowIds.length > 0 && pageRowIds.every((id) => selectedRowIds.has(id));

  const requiredFormMissing =
    !demandForm.date ||
    !demandForm.customer ||
    !demandForm.destination ||
    !demandForm.oreType ||
    !demandForm.salesType;

  const formSaveDisabled =
    saving || requiredFormMissing || (formMode === "edit" && editingDemandId === null);

  const submitLabel = formMode === "edit" ? "Save E-Demand" : "Register E-Demand";

  function handleDemandSort(field) {
    if (demandSortBy === field) {
      setDemandSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
      return;
    }
    setDemandSortBy(field);
    setDemandSortOrder("asc");
  }

  function updateDemandField(field, value) {
    setDemandForm((prev) => ({ ...prev, [field]: value }));
  }

  function clearDemandForm() {
    setDemandForm(initialDemandForm);
    setFormMode("add");
    setEditingDemandId(null);
  }

  async function handleRegisterDemand(event) {
    event?.preventDefault();
    if (requiredFormMissing) return;

    setSaving(true);
    setMessage("");
    try {
      const payload = eDemandFormToApi(demandForm);

      if (formMode === "edit" && editingDemandId !== null) {
        const currentRow = demands.find((row) => row.id === editingDemandId);
        if (!payload.fnote) payload.fnote = currentRow?.fNote || null;
        const updated = await updateEDemand(editingDemandId, payload);
        setDemands((prev) =>
          prev.map((row) => (row.id === editingDemandId ? updated : row)),
        );
        setMessage(`E-Demand ${updated.fNote} updated.`);
      } else {
        const created = await createEDemand(payload);
        setDemands((prev) => [created, ...prev]);
        setMessage(`E-Demand ${created.fNote} registered.`);
      }
      clearDemandForm();
    } catch (error) {
      setMessage(getErrorMessage(error, "Unable to save E-Demand."));
    } finally {
      setSaving(false);
    }
  }

  function handleEditDemand(row) {
    setDemandForm(eDemandToForm(row));
    setFormMode("edit");
    setEditingDemandId(row.id);
    setMessage("");
  }

  function handleViewDemand(row) {
    setViewTarget(row);
  }

  function closeViewDemand() {
    setViewTarget(null);
  }

  function requestDemandDelete(row) {
    setDeleteTarget(row);
  }

  function closeDemandDelete() {
    setDeleteTarget(null);
  }

  async function confirmDemandDelete() {
    if (!deleteTarget) return;
    setMessage("");
    try {
      await cancelEDemand(deleteTarget.id);
      setDemands((prev) => prev.filter((row) => row.id !== deleteTarget.id));
      setSelectedRowIds((prev) => {
        const next = new Set(prev);
        next.delete(deleteTarget.id);
        return next;
      });
      if (editingDemandId === deleteTarget.id) {
        clearDemandForm();
      }
      setMessage(`E-Demand ${deleteTarget.fNote} deleted.`);
    } catch (error) {
      setMessage(getErrorMessage(error, "Unable to delete E-Demand."));
    } finally {
      setDeleteTarget(null);
    }
  }

  function toggleRowSelected(rowId) {
    setSelectedRowIds((prev) => {
      const next = new Set(prev);
      if (next.has(rowId)) next.delete(rowId);
      else next.add(rowId);
      return next;
    });
  }

  function togglePageSelection() {
    setSelectedRowIds((prev) => {
      const next = new Set(prev);
      if (allPageSelected) {
        pageRowIds.forEach((id) => next.delete(id));
      } else {
        pageRowIds.forEach((id) => next.add(id));
      }
      return next;
    });
  }

  function reportExportEmpty(extraMessage) {
    setMessage(extraMessage || "No E-Demand records to export. Adjust filters or select rows.");
  }

  function handleExportDemandsPdf(rows) {
    const payload = rows?.length ? rows : resolveRowsForExport(demandRows, selectedRowIds);
    if (!payload.length) {
      reportExportEmpty();
      return;
    }
    const title =
      payload.length === 1 && payload[0]?.fNote
        ? `E-Demand ${payload[0].fNote}`
        : `E-Demand Records (${payload.length})`;
    const opened = exportRecordsToPdf({
      rows: payload,
      columns: EDEMAND_EXPORT_COLUMNS,
      title,
      onEmpty: reportExportEmpty,
    });
    if (opened) setMessage(`PDF export opened for ${payload.length} record(s).`);
  }

  function handleExportDemandsExcel(rows) {
    const payload = rows?.length ? rows : resolveRowsForExport(demandRows, selectedRowIds);
    if (!exportRecordsToExcel({
      rows: payload,
      columns: EDEMAND_EXPORT_COLUMNS,
      filename: "E_Demand",
      onEmpty: reportExportEmpty,
    })) {
      return;
    }
    setMessage(`Excel file downloaded (${payload.length} record(s)).`);
  }

  const messageBanner = message ? (
    <p className="shrink-0 rounded border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700">
      {message}
    </p>
  ) : null;

  const listTabs = (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        className={listTabButtonClass(listTab === LIST_TAB.ALL)}
        onClick={() => setListTab(LIST_TAB.ALL)}
      >
        All E-Demand
      </button>
      <button
        type="button"
        className={listTabButtonClass(listTab === LIST_TAB.PENDING)}
        onClick={() => setListTab(LIST_TAB.PENDING)}
      >
        Pending E-Demand
      </button>
      <button
        type="button"
        className={listTabButtonClass(listTab === LIST_TAB.MATURED)}
        onClick={() => setListTab(LIST_TAB.MATURED)}
      >
        Matured E-Demand
      </button>
    </div>
  );

  return (
    <PageFrame>
      <div className={pageShellClass}>
        <div className={pageHeaderClass}>
          <div>
            <h2 className={pageTitleClass}>Manage E-Demand</h2>
            <p className={pageSubtitleClass}>
              Create new e-demand / register details and view pending or matured e-demands.
            </p>
          </div>
        </div>

        {messageBanner}

        <div className={splitLayoutClass}>
          <aside className={panelColumnClass}>
            <UniformSectionCard
              className={panelCardClass}
              leadingIcon={<FilePlus size={18} strokeWidth={2.2} />}
              title={formMode === "edit" ? "Edit E-Demand" : "Register New E-Demand"}
              subtitle="Enter e-demand details and register from this panel."
            >
              <form
                onSubmit={handleRegisterDemand}
                className="flex min-h-0 flex-1 flex-col gap-4"
              >
                <div className="flex-1 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <UniformFormField label="E-Demand No.">
                      <input
                        type="text"
                        value={demandForm.fNote}
                        onChange={(e) => updateDemandField("fNote", e.target.value)}
                        className={uniformInputClass}
                        placeholder="Enter E-Demand No."
                      />
                    </UniformFormField>
                    <UniformFormField label={<RequiredLabel>E-Demand Date</RequiredLabel>}>
                      <DateOnlyInput
                        value={demandForm.date}
                        onChange={(next) => updateDemandField("date", next)}
                        className={uniformInputClass}
                      />
                    </UniformFormField>
                    <UniformFormField label={<RequiredLabel>Customer</RequiredLabel>}>
                      <ThemedSelect
                        value={demandForm.customer}
                        onChange={(e) => updateDemandField("customer", e.target.value)}
                        className={uniformInputClass}
                      >
                        <option value="">Select Customer</option>
                        {lookupOptions.customers.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </ThemedSelect>
                    </UniformFormField>
                    <UniformFormField label={<RequiredLabel>Destination</RequiredLabel>}>
                      <ThemedSelect
                        value={demandForm.destination}
                        onChange={(e) => updateDemandField("destination", e.target.value)}
                        className={uniformInputClass}
                      >
                        <option value="">Select Destination</option>
                        {lookupOptions.destinations.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </ThemedSelect>
                    </UniformFormField>
                    <UniformFormField label={<RequiredLabel>Ore Type</RequiredLabel>}>
                      <ThemedSelect
                        value={demandForm.oreType}
                        onChange={(e) => updateDemandField("oreType", e.target.value)}
                        className={uniformInputClass}
                      >
                        <option value="">Select Ore Type</option>
                        {lookupOptions.oreTypes.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </ThemedSelect>
                    </UniformFormField>
                    <UniformFormField label={<RequiredLabel>Sales Type</RequiredLabel>}>
                      <ThemedSelect
                        value={demandForm.salesType}
                        onChange={(e) => updateDemandField("salesType", e.target.value)}
                        className={uniformInputClass}
                      >
                        <option value="">Select Sales Type</option>
                        {SALES_TYPE_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </ThemedSelect>
                    </UniformFormField>
                    {formMode === "edit" ? (
                      <div className="sm:col-span-2">
                        <UniformFormField label="Status">
                          <ThemedSelect
                            value={demandForm.status}
                            onChange={(e) => updateDemandField("status", e.target.value)}
                            className={uniformInputClass}
                            aria-label="E-Demand status"
                          >
                            {EDEMAND_STATUS_OPTIONS.map((opt) => (
                              <option key={opt.id} value={String(opt.id)}>
                                {opt.label}
                              </option>
                            ))}
                          </ThemedSelect>
                        </UniformFormField>
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="flex min-h-0 flex-1 flex-col space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wide text-slate-600">
                    Remarks
                  </label>
                  <textarea
                    value={demandForm.remarks}
                    onChange={(e) =>
                      updateDemandField(
                        "remarks",
                        e.target.value.slice(0, REMARKS_MAX_LENGTH),
                      )
                    }
                    placeholder="Optional remarks for this E-Demand…"
                    maxLength={REMARKS_MAX_LENGTH}
                    className={`${uniformInputClass} min-h-24 w-full flex-1 resize-none py-2.5 lg:min-h-[5rem]`}
                  />
                  <p className="text-right text-[11px] font-medium text-slate-400">
                    {demandForm.remarks.length} / {REMARKS_MAX_LENGTH}
                  </p>
                </div>

                <div className="mt-auto flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={clearDemandForm}
                    className={`${uniformSecondaryButtonClass} inline-flex items-center gap-2`}
                  >
                    <ClearIcon size={15} />
                    Clear
                  </button>
                  <button
                    type="submit"
                    disabled={formSaveDisabled}
                    className={`${uniformPrimaryButtonClass} inline-flex items-center gap-2 ${
                      formSaveDisabled ? "cursor-not-allowed opacity-60" : ""
                    }`}
                  >
                    <FilePlus size={16} strokeWidth={2.2} />
                    {saving ? "Saving…" : submitLabel}
                  </button>
                </div>
              </form>
            </UniformSectionCard>
          </aside>

          <section className={panelColumnClass}>
            <UniformSectionCard
              className={panelCardClass}
              leadingIcon={<ClipboardList size={18} strokeWidth={2.2} />}
              title="E-Demand List"
              subtitle="Review pending and matured e-demands with search and date filters."
              rightSlot={listTabs}
            >
              <div className="flex min-h-0 flex-1 flex-col gap-3">
                <div className="grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-3">
                  <SummaryTile label="Total E-Demand" value={summaryStats.total} />
                  <SummaryTile label="Pending" value={summaryStats.pending} tone="amber" />
                  <SummaryTile label="Matured" value={summaryStats.matured} tone="emerald" />
                </div>

                <div className="grid shrink-0 grid-cols-1 gap-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,10rem)_minmax(0,10rem)_auto] lg:items-end">
                  <label className="relative block min-w-0">
                    <span className="sr-only">Search E-Demand records</span>
                    <Search
                      size={16}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="search"
                      value={demandSearch}
                      onChange={(event) => setDemandSearch(event.target.value)}
                      placeholder="Search by E-Demand No., Customer…"
                      className={`${uniformInputClass} h-10 pl-9 text-[12px] sm:text-sm`}
                    />
                  </label>
                  <DateOnlyInput
                    value={filterFromDate}
                    onChange={setFilterFromDate}
                    className={`${uniformInputClass} h-10 text-[12px]`}
                    aria-label="From date"
                  />
                  <DateOnlyInput
                    value={filterToDate}
                    onChange={setFilterToDate}
                    className={`${uniformInputClass} h-10 text-[12px]`}
                    aria-label="To date"
                  />
                  <button
                    type="button"
                    onClick={() => loadDemands()}
                    disabled={demandsLoading}
                    className={`${uniformSecondaryButtonClass} inline-flex h-10 items-center justify-center gap-2 px-3`}
                  >
                    <RefreshCw size={15} className={demandsLoading ? "animate-spin" : ""} />
                    Refresh
                  </button>
                  <RecordExportButtons
                    selectedCount={selectedRowIds.size}
                    disabled={demandsLoading || demandRows.length === 0}
                    onExportPdf={() => handleExportDemandsPdf()}
                    onExportExcel={() => handleExportDemandsExcel()}
                  />
                </div>

                <DataTablePanel
                  className="min-h-0 flex-1 max-lg:min-h-[280px]"
                  footer={
                    demandRows.length > 0 ? (
                      <Pagination embedded {...demandPaging.paginationProps} />
                    ) : null
                  }
                >
                  <table className={`${ADMIN_DATA_TABLE_CLASS} w-full`} data-print-table>
                    <thead className={STICKY_TABLE_HEAD_CLASS}>
                      <tr className="border-b border-slate-100 bg-slate-50/60">
                        <th className={`${ADMIN_TABLE_STICKY_ACTIONS_TH} 3xl:text-[13px] 5xl:text-[17px]`}>
                          Action
                        </th>
                        <th className="w-10 px-2 py-3.5">
                          <input
                            type="checkbox"
                            checked={allPageSelected}
                            onChange={togglePageSelection}
                            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                            aria-label="Select all rows on this page"
                          />
                        </th>
                        <th className="px-5 py-3.5 text-left text-[11px] 3xl:text-[13px] 5xl:text-[17px] font-bold tracking-[0.06em] text-slate-500 uppercase">
                          <SortHeaderButton
                            label="E-Demand No."
                            field="fNote"
                            sortBy={demandSortBy}
                            sortOrder={demandSortOrder}
                            onSort={handleDemandSort}
                          />
                        </th>
                        <th className="px-5 py-3.5 text-left text-[11px] 3xl:text-[13px] 5xl:text-[17px] font-bold tracking-[0.06em] text-slate-500 uppercase">
                          <SortHeaderButton
                            label="Date"
                            field="date"
                            sortBy={demandSortBy}
                            sortOrder={demandSortOrder}
                            onSort={handleDemandSort}
                          />
                        </th>
                        <th className="px-5 py-3.5 text-left text-[11px] 3xl:text-[13px] 5xl:text-[17px] font-bold tracking-[0.06em] text-slate-500 uppercase">
                          <SortHeaderButton
                            label="Customer"
                            field="customer"
                            sortBy={demandSortBy}
                            sortOrder={demandSortOrder}
                            onSort={handleDemandSort}
                          />
                        </th>
                        <th className="px-5 py-3.5 text-left text-[11px] 3xl:text-[13px] 5xl:text-[17px] font-bold tracking-[0.06em] text-slate-500 uppercase">
                          <SortHeaderButton
                            label="Destination"
                            field="destination"
                            sortBy={demandSortBy}
                            sortOrder={demandSortOrder}
                            onSort={handleDemandSort}
                          />
                        </th>
                        <th className="px-5 py-3.5 text-left text-[11px] 3xl:text-[13px] 5xl:text-[17px] font-bold tracking-[0.06em] text-slate-500 uppercase hidden lg:table-cell">
                          <SortHeaderButton
                            label="Ore Type"
                            field="oreType"
                            sortBy={demandSortBy}
                            sortOrder={demandSortOrder}
                            onSort={handleDemandSort}
                          />
                        </th>
                        <th className="px-5 py-3.5 text-left text-[11px] 3xl:text-[13px] 5xl:text-[17px] font-bold tracking-[0.06em] text-slate-500 uppercase hidden xl:table-cell">
                          <SortHeaderButton
                            label="Sales Type"
                            field="salesType"
                            sortBy={demandSortBy}
                            sortOrder={demandSortOrder}
                            onSort={handleDemandSort}
                          />
                        </th>
                        <th className="px-5 py-3.5 text-left text-[11px] 3xl:text-[13px] 5xl:text-[17px] font-bold tracking-[0.06em] text-slate-500 uppercase">
                          <SortHeaderButton
                            label="Status"
                            field="status"
                            sortBy={demandSortBy}
                            sortOrder={demandSortOrder}
                            onSort={handleDemandSort}
                          />
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {demandsLoading ? (
                        <tr>
                          <td
                            colSpan={9}
                            className="px-5 py-12 text-center text-[14px] text-slate-500"
                          >
                            Loading E-Demand records…
                          </td>
                        </tr>
                      ) : demandRows.length > 0 ? (
                        demandPaging.pageItems.map((row) => (
                          <tr
                            key={row.id}
                            className={`border-b border-slate-100 last:border-b-0 transition-colors ${
                              row.id === editingDemandId
                                ? "bg-amber-50/50"
                                : "hover:bg-slate-50/70"
                            }`}
                          >
                            <td className={`${ADMIN_TABLE_STICKY_ACTIONS_TD} group-hover:bg-slate-50`}>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleEditDemand(row)}
                                  className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors ${
                                    row.id === editingDemandId
                                      ? "border-blue-300 bg-blue-50 text-blue-700"
                                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                  }`}
                                  title="Edit"
                                  aria-label={`Edit E-Demand ${row.fNote}`}
                                >
                                  <EditIcon />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleViewDemand(row)}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50"
                                  title="View"
                                  aria-label={`View E-Demand ${row.fNote}`}
                                >
                                  <Eye size={15} strokeWidth={2.2} />
                                </button>
                                <RowActionsMenu
                                  primary={null}
                                  items={[
                                    {
                                      id: "export-pdf",
                                      label: "Export PDF",
                                      onClick: () => handleExportDemandsPdf([row]),
                                    },
                                    {
                                      id: "export-excel",
                                      label: "Export Excel",
                                      onClick: () => handleExportDemandsExcel([row]),
                                    },
                                    {
                                      id: "delete",
                                      label: "Delete",
                                      onClick: () => requestDemandDelete(row),
                                      tone: "danger",
                                      icon: <DeleteIcon />,
                                    },
                                  ]}
                                  menuLabel="More actions"
                                />
                              </div>
                            </td>
                            <td className="w-10 px-2 py-3.5">
                              <input
                                type="checkbox"
                                checked={selectedRowIds.has(row.id)}
                                onChange={() => toggleRowSelected(row.id)}
                                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                aria-label={`Select E-Demand ${row.fNote}`}
                              />
                            </td>
                            <td className="px-5 py-3.5 text-[13px] 3xl:text-[16px] 5xl:text-[20px] font-semibold text-slate-800">
                              {row.fNote}
                            </td>
                            <td className="px-5 py-3.5 text-[13px] 3xl:text-[16px] 5xl:text-[20px] text-slate-700">
                              {formatDate(row.date)}
                            </td>
                            <td className="px-5 py-3.5 text-[13px] 3xl:text-[16px] 5xl:text-[20px] text-slate-700">
                              {row.customer}
                            </td>
                            <td className="px-5 py-3.5 text-[13px] 3xl:text-[16px] 5xl:text-[20px] text-slate-700">
                              {row.destination}
                            </td>
                            <td className="px-5 py-3.5 text-[13px] 3xl:text-[16px] 5xl:text-[20px] text-slate-700 hidden lg:table-cell">
                              {row.oreType}
                            </td>
                            <td className="px-5 py-3.5 text-[13px] 3xl:text-[16px] 5xl:text-[20px] text-slate-700 hidden xl:table-cell">
                              {row.salesType}
                            </td>
                            <td className="px-5 py-3.5">
                              {(() => {
                                const meta = getEDemandStatusMeta(row);
                                return (
                                  <span
                                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-semibold ${meta.badgeClass}`}
                                  >
                                    <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                                    {meta.label}
                                  </span>
                                );
                              })()}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan={9}
                            className="px-5 py-12 text-center text-[14px] 3xl:text-[17px] 5xl:text-[22px] text-slate-500"
                          >
                            {isDemandListNarrowed
                              ? "No E-Demand records match your search or filters."
                              : listTab === LIST_TAB.PENDING
                                ? "There are no pending E-Demand records to display."
                                : listTab === LIST_TAB.MATURED
                                  ? "There are no matured E-Demand records to display."
                                  : "There is no E-Demand data to display."}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </DataTablePanel>
              </div>
            </UniformSectionCard>
          </section>
        </div>

        <ConfirmDialog
          isOpen={Boolean(deleteTarget)}
          onClose={closeDemandDelete}
          onConfirm={confirmDemandDelete}
          title="Delete E-Demand"
          message="Are you sure you want to delete this E-Demand?"
          itemName={deleteTarget ? `F-Note ${deleteTarget.fNote} - ${deleteTarget.customer}` : ""}
        />

        <Modal
          isOpen={Boolean(viewTarget)}
          onClose={closeViewDemand}
          title="E-Demand Details"
          subtitle={viewTarget ? `E-Demand No. ${viewTarget.fNote}` : ""}
          size="md"
        >
          {viewTarget ? (
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                ["E-Demand No.", viewTarget.fNote],
                ["Date", formatDate(viewTarget.date)],
                ["Customer", viewTarget.customer],
                ["Destination", viewTarget.destination],
                ["Ore Type", viewTarget.oreType],
                ["Sales Type", viewTarget.salesType],
                ["Status", getEDemandStatusMeta(viewTarget).label],
                ["Remarks", viewTarget.remarks || "—"],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className={`rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 ${
                    label === "Remarks" ? "sm:col-span-2" : ""
                  }`}
                >
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                    {label}
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-800">{value || "—"}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </Modal>
      </div>
    </PageFrame>
  );
}