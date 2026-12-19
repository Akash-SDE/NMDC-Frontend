import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ClipboardList, Eye, Pencil, RefreshCw } from "lucide-react";
import {
  fetchRakeExtractions,
  fetchRakeExtractionDetail,
  uploadRakeDocument,
  reprocessRakeDocument,
} from "../../../services/extractionService";
import Pagination from "../../../components/shared/Pagination";
import DataTablePanel, { STICKY_TABLE_HEAD_CLASS } from "../../../components/shared/DataTablePanel";
import PageFrame from "../../../components/layout/PageFrame";
import { SortHeaderButton } from "../../../components/shared/TableSortHeader";
import ColumnFilterRow from "../../../components/shared/ColumnFilterRow";
import { useServerColumnFilters } from "../../../hooks/useColumnFilters";
import { ExtractionIcon } from "../../../components/icons";
import { UniformSectionCard, uniformSecondaryButtonClass } from "../../../components/shared/UniformUi";
import RakeExtractionDetailModal from "../components/RakeExtractionDetailModal";
import ConfirmDialog from "../../../components/shared/ConfirmDialog";
import ExtractionFormPanel from "../components/ExtractionFormPanel";
import DocumentStatusBadge from "../components/DocumentStatusBadge";
import RakeStatusBadge from "../components/RakeStatusBadge";
import {
  DOCUMENT_TYPES,
  DOC_STATUS_BADGE,
  RAKE_STATUS,
  RAKE_STATUS_BADGE,
} from "../utils/rakeExtractionStatus";
import { extractTextFromPdfFile } from "../utils/pdfText";
import {
  getRakeFNoteFromRow,
  validateDocumentBeforeUpload,
} from "../utils/documentUploadValidation";
import {
  composeExtractionFormDetail,
  fetchExtractionFormDetail,
} from "../utils/extractionFormDetail";

const PAGE_SIZE = 10;

const splitLayoutClass =
  "grid min-h-0 flex-1 grid-cols-1 items-stretch gap-4 lg:grid-cols-[minmax(0,34%)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] xl:grid-cols-[minmax(0,35%)_minmax(0,1fr)]";
const panelColumnClass = "flex min-h-0 min-w-0 flex-col";
const panelCardClass = "flex h-full min-h-0 flex-col lg:flex-1";

const DOCUMENT_COLUMN_ORDER = [DOCUMENT_TYPES.INVOICE, DOCUMENT_TYPES.RR, DOCUMENT_TYPES.RTP];

const slotStatusLabel = (slot) =>
  (DOC_STATUS_BADGE[(slot?.status || "PENDING").toUpperCase()] ?? DOC_STATUS_BADGE.PENDING).label;

const rakeStatusLabel = (row) =>
  (RAKE_STATUS_BADGE[(row?.status || RAKE_STATUS.PENDING).toUpperCase()] ?? RAKE_STATUS_BADGE.PENDING).label;

const FILTER_COLUMNS = [
  { key: "select", type: "none", className: "w-10 px-2" },
  { key: "actions", type: "none", className: "w-[88px] px-3" },
  {
    key: "rake_number",
    label: "Rake",
    getValue: (row) => row.rake_number || "",
    className: "min-w-[140px] px-4",
  },
  {
    key: "invoice",
    label: "Invoice",
    type: "select",
    options: Object.values(DOC_STATUS_BADGE).map((b) => b.label),
    getValue: (row) => slotStatusLabel(row.invoice),
    className: "min-w-[120px] px-4",
  },
  {
    key: "rr",
    label: "RR",
    type: "select",
    options: Object.values(DOC_STATUS_BADGE).map((b) => b.label),
    getValue: (row) => slotStatusLabel(row.rr),
    className: "min-w-[120px] px-4",
  },
  {
    key: "rtp",
    label: "RTP",
    type: "select",
    options: Object.values(DOC_STATUS_BADGE).map((b) => b.label),
    getValue: (row) => slotStatusLabel(row.rtp),
    className: "min-w-[120px] px-4",
  },
  {
    key: "status",
    label: "Status",
    type: "select",
    options: Object.values(RAKE_STATUS_BADGE).map((b) => b.label),
    getValue: rakeStatusLabel,
    className: "min-w-[140px] px-4",
  },
];

function SummaryTile({ label, value, tone = "slate" }) {
  const toneClass = {
    slate: "border-slate-200 bg-slate-50/80 text-slate-800",
    emerald: "border-emerald-200 bg-emerald-50/80 text-emerald-900",
    blue: "border-blue-200 bg-blue-50/80 text-blue-900",
    amber: "border-amber-200 bg-amber-50/80 text-amber-900",
  }[tone];

  return (
    <div className={`rounded-lg border px-3 py-2.5 ${toneClass}`}>
      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-0.5 text-[20px] font-extrabold leading-none tabular-nums">{value}</p>
    </div>
  );
}

export default function ExtractionPage() {
  const [rows, setRows] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [sortBy, setSortBy] = useState("rake_number");
  const [sortOrder, setSortOrder] = useState("asc");
  const [uploadingKey, setUploadingKey] = useState(null);
  const [checkedRakeId, setCheckedRakeId] = useState(null);
  const [selectedRakeId, setSelectedRakeId] = useState(null);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [selectedDetailLoading, setSelectedDetailLoading] = useState(false);
  const [detailRakeId, setDetailRakeId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [reprocessingType, setReprocessingType] = useState(null);
  const [toast, setToast] = useState({ msg: "", type: "success" });
  const [mismatchConfirm, setMismatchConfirm] = useState(null);
  const fileInputsRef = useRef({});

  const sorted = useMemo(() => {
    return [...rows].sort((a, b) => {
      let av;
      let bv;
      if (sortBy === "status") {
        av = rakeStatusLabel(a);
        bv = rakeStatusLabel(b);
      } else {
        av = String(a[sortBy] ?? "").toLowerCase();
        bv = String(b[sortBy] ?? "").toLowerCase();
      }
      if (av === bv) return 0;
      const cmp = av > bv ? 1 : -1;
      return sortOrder === "asc" ? cmp : -cmp;
    });
  }, [rows, sortBy, sortOrder]);

  const resetPage = useCallback(() => setCurrentPage(1), []);
  const columnFilters = useServerColumnFilters(FILTER_COLUMNS, {
    rows: sorted,
    totalCount,
    currentPage,
    pageSize: PAGE_SIZE,
    onChange: resetPage,
  });
  const { serverPage, serverPageSize, pageRows } = columnFilters;

  const showToast = useCallback((msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg: "", type: "success" }), 4000);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchRakeExtractions({
        page: serverPage,
        page_size: serverPageSize,
        order_by: sortBy === "rake_number" ? "rake_number" : "id",
        order_type: sortOrder,
      });
      const results = (data.results ?? []).filter(
        (row) => (row.status || "").toUpperCase() !== RAKE_STATUS.COMPLETED,
      );
      setRows(results);
      setTotalCount(data.count ?? 0);
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || "Failed to load rakes.");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [serverPage, serverPageSize, sortBy, sortOrder]);

  useEffect(() => {
    load();
  }, [load]);

  const mergeRow = useCallback((rakeId, patch) => {
    setRows((prev) => {
      const next = prev.map((row) => (row.rake_id === rakeId ? { ...row, ...patch } : row));
      return next.filter((row) => (row.status || "").toUpperCase() !== RAKE_STATUS.COMPLETED);
    });
  }, []);

  const refreshSelectedDetail = useCallback(
    async (rakeId) => {
      if (!rakeId) return;
      try {
        const listRow = rows.find((row) => row.rake_id === rakeId) ?? null;
        const fresh = await fetchExtractionFormDetail(
          rakeId,
          listRow,
          fetchRakeExtractionDetail,
        );
        setSelectedDetail(fresh);
      } catch {
        /* keep prior detail */
      }
    },
    [rows],
  );

  useEffect(() => {
    if (checkedRakeId && !rows.some((row) => row.rake_id === checkedRakeId)) {
      setCheckedRakeId(null);
    }
    if (!selectedRakeId) return;
    const listRow = rows.find((row) => row.rake_id === selectedRakeId);
    if (!listRow) return;
    setSelectedDetail((prev) => {
      if (!prev) return prev;
      return composeExtractionFormDetail(
        {
          ...prev,
          invoice: listRow.invoice ?? prev.invoice,
          rr: listRow.rr ?? prev.rr,
          rtp: listRow.rtp ?? prev.rtp,
          status: listRow.status ?? prev.status,
        },
        { listRow: prev },
      );
    });
  }, [rows, selectedRakeId, checkedRakeId]);

  async function pollRakeUntilSettled(rakeId, documentType) {
    const maxWait = 5 * 60 * 1000;
    const start = Date.now();
    let interval = 3000;
    while (Date.now() - start < maxWait) {
      await new Promise((r) => setTimeout(r, interval));
      try {
        const detailFresh = await fetchRakeExtractionDetail(rakeId);
        const slotKey =
          documentType === DOCUMENT_TYPES.RR
            ? "rr"
            : documentType === DOCUMENT_TYPES.RTP
              ? "rtp"
              : "invoice";
        mergeRow(rakeId, {
          rr: detailFresh.rr,
          rtp: detailFresh.rtp,
          invoice: detailFresh.invoice,
          status: detailFresh.status,
        });
        if (selectedRakeId === rakeId) {
          setSelectedDetail((prev) =>
            composeExtractionFormDetail(detailFresh, { listRow: prev }),
          );
        }
        const slot = detailFresh[slotKey];
        const st = slot?.status?.toUpperCase();
        if (st === "COMPLETED" || st === "FAILED") {
          await load();
          return;
        }
      } catch {
        /* retry */
      }
      interval = Math.min(interval * 1.3, 12000);
    }
    showToast("Extraction is taking longer than expected. Refresh to check status.", "warning");
  }

  function triggerUpload(rakeId, documentType) {
    const key = `${rakeId}-${documentType}`;
    const input = fileInputsRef.current[key];
    input?.click();
  }

  async function performUpload(rakeId, documentType, file) {
    const uploadKey = `${rakeId}-${documentType}`;
    setUploadingKey(uploadKey);
    try {
      await uploadRakeDocument(rakeId, documentType, file);
      mergeRow(rakeId, {
        [documentType === DOCUMENT_TYPES.RR
          ? "rr"
          : documentType === DOCUMENT_TYPES.RTP
            ? "rtp"
            : "invoice"]: { status: "PROCESSING" },
        status: RAKE_STATUS.IN_PROGRESS,
      });
      if (selectedRakeId === rakeId) {
        setSelectedDetail((prev) =>
          prev
            ? {
                ...prev,
                status: RAKE_STATUS.IN_PROGRESS,
                [documentType === DOCUMENT_TYPES.RR
                  ? "rr"
                  : documentType === DOCUMENT_TYPES.RTP
                    ? "rtp"
                    : "invoice"]: { status: "PROCESSING" },
              }
            : prev,
        );
      }
      showToast(`${documentType} upload started. Extracting…`);
      await pollRakeUntilSettled(rakeId, documentType);
      if (selectedRakeId === rakeId) {
        await refreshSelectedDetail(rakeId);
      }
    } catch (err) {
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        err?.message ||
        "Upload failed.";
      showToast(typeof msg === "string" ? msg : "Upload failed.", "error");
    } finally {
      setUploadingKey(null);
    }
  }

  async function handleFileSelected(rakeId, documentType, event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.type !== "application/pdf") {
      showToast("Only PDF files are allowed.", "error");
      return;
    }

    if (
      documentType === DOCUMENT_TYPES.INVOICE ||
      documentType === DOCUMENT_TYPES.RTP
    ) {
      let row = rows.find((r) => r.rake_id === rakeId);
      if (selectedRakeId === rakeId && selectedDetail) {
        row = { ...row, ...selectedDetail };
      }
      if (documentType === DOCUMENT_TYPES.RTP && row && !getRakeFNoteFromRow(row)) {
        try {
          const detailRow = await fetchRakeExtractionDetail(rakeId);
          row = { ...row, ...detailRow };
        } catch {
          /* use list row */
        }
      }

      try {
        const pdfText = await extractTextFromPdfFile(file);
        const check = validateDocumentBeforeUpload(documentType, pdfText, row);
        if (!check.ok) {
          setMismatchConfirm({
            rakeId,
            documentType,
            file,
            title: check.title,
            message: check.message,
          });
          return;
        }
      } catch {
        showToast("Could not read PDF for reference check. Uploading anyway.", "warning");
      }
    }

    await performUpload(rakeId, documentType, file);
  }

  async function selectRakeRow(rakeId, listRow = null, { syncCheckbox = true } = {}) {
    setSelectedRakeId(rakeId);
    if (syncCheckbox) setCheckedRakeId(rakeId);
    setSelectedDetailLoading(true);
    setSelectedDetail(null);
    try {
      const row = listRow ?? rows.find((r) => r.rake_id === rakeId) ?? null;
      const detailData = await fetchExtractionFormDetail(
        rakeId,
        row,
        fetchRakeExtractionDetail,
      );
      setSelectedDetail(detailData);
    } catch {
      showToast("Could not load rake details for the form.", "error");
      setSelectedRakeId(null);
      if (syncCheckbox) setCheckedRakeId(null);
    } finally {
      setSelectedDetailLoading(false);
    }
  }

  function handleRowCheckbox(rakeId, checked) {
    if (!checked) {
      if (checkedRakeId === rakeId) setCheckedRakeId(null);
      return;
    }
    const row = rows.find((r) => r.rake_id === rakeId);
    selectRakeRow(rakeId, row);
  }

  function clearSelection() {
    setCheckedRakeId(null);
    setSelectedRakeId(null);
    setSelectedDetail(null);
  }

  async function openDetail(rakeId) {
    setDetailRakeId(rakeId);
    setDetailLoading(true);
    setDetail(null);
    try {
      setDetail(await fetchRakeExtractionDetail(rakeId));
    } catch {
      showToast("Could not load rake details.", "error");
      setDetailRakeId(null);
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleReprocess(documentType) {
    if (!detailRakeId) return;
    setReprocessingType(documentType);
    try {
      await reprocessRakeDocument(detailRakeId, documentType);
      showToast(`${documentType} re-extraction started.`);
      await pollRakeUntilSettled(detailRakeId, documentType);
      setDetail(await fetchRakeExtractionDetail(detailRakeId));
      if (selectedRakeId === detailRakeId) {
        await refreshSelectedDetail(detailRakeId);
      }
      await load();
    } catch (err) {
      showToast(err?.response?.data?.detail || err?.message || "Re-extract failed.", "error");
    } finally {
      setReprocessingType(null);
    }
  }

  function handleSort(field) {
    if (sortBy === field) setSortOrder((p) => (p === "asc" ? "desc" : "asc"));
    else {
      setSortBy(field);
      setSortOrder("asc");
    }
  }

  const stats = useMemo(() => {
    const counts = { completed: 0, inProgress: 0, pending: 0 };
    rows.forEach((row) => {
      const s = (row.status || "").toUpperCase();
      if (s === RAKE_STATUS.COMPLETED) counts.completed += 1;
      else if (s === RAKE_STATUS.IN_PROGRESS) counts.inProgress += 1;
      else counts.pending += 1;
    });
    return counts;
  }, [rows]);

  return (
    <>
      <PageFrame>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden animate-fadeIn">
          <div className="flex shrink-0 flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[24px] sm:text-[28px] font-bold text-slate-800">eT-RR Extraction</h2>
              <p className="mt-1 text-[14px] text-slate-500">
                Upload RR, RTP, and Invoice PDFs per rake. Select a row to work from the left panel;
                view extracted data from the action menu.
              </p>
            </div>
          </div>

          {toast.msg ? (
            <div
              className={`shrink-0 rounded-lg border px-4 py-2.5 text-[13px] font-medium ${
                toast.type === "error"
                  ? "border-red-200 bg-red-50 text-red-700"
                  : toast.type === "warning"
                    ? "border-amber-200 bg-amber-50 text-amber-800"
                    : "border-emerald-200 bg-emerald-50 text-emerald-700"
              }`}
            >
              {toast.msg}
            </div>
          ) : null}

          {error ? (
            <div className="flex shrink-0 items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3">
              <p className="text-[13px] font-medium text-red-700">{error}</p>
              <button
                type="button"
                onClick={load}
                className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-[12px] font-semibold text-red-600"
              >
                Retry
              </button>
            </div>
          ) : null}

          <div className={splitLayoutClass}>
            <aside className={panelColumnClass}>
              <ExtractionFormPanel
                className={panelCardClass}
                selectedRakeId={selectedRakeId}
                detail={selectedDetail}
                detailLoading={selectedDetailLoading}
                uploadingKey={uploadingKey}
                fileInputsRef={fileInputsRef}
                onClearSelection={clearSelection}
                onTriggerUpload={triggerUpload}
                onFileSelected={handleFileSelected}
              />
            </aside>

            <section className={panelColumnClass}>
              <UniformSectionCard
                className={panelCardClass}
                leadingIcon={<ClipboardList size={18} strokeWidth={2.2} />}
                title="Rake Wise Details"
                subtitle="Track document status per rake. Uploads are done from the left panel."
                rightSlot={
                  <button
                    type="button"
                    onClick={load}
                    disabled={loading}
                    className={`${uniformSecondaryButtonClass} inline-flex h-9 items-center gap-2 px-3 text-[12px]`}
                  >
                    <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
                    Refresh
                  </button>
                }
              >
                <div className="flex min-h-0 flex-1 flex-col gap-3">
                  <div className="grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-4">
                    <SummaryTile label="Total Rakes" value={loading ? "—" : totalCount} />
                    <SummaryTile
                      label="Completed"
                      value={loading ? "—" : stats.completed}
                      tone="emerald"
                    />
                    <SummaryTile
                      label="In Progress"
                      value={loading ? "—" : stats.inProgress}
                      tone="blue"
                    />
                    <SummaryTile
                      label="Pending"
                      value={loading ? "—" : stats.pending}
                      tone="amber"
                    />
                  </div>

                  <DataTablePanel
                    className="min-h-0 flex-1 max-lg:min-h-[280px]"
                    footer={
                      !loading && columnFilters.count > 0 ? (
                        <Pagination
                          embedded
                          currentPage={currentPage}
                          totalPages={columnFilters.totalPages}
                          totalCount={columnFilters.count}
                          pageSize={PAGE_SIZE}
                          onPageChange={setCurrentPage}
                        />
                      ) : null
                    }
                  >
                    <table className="w-full border-separate border-spacing-0 whitespace-nowrap text-[13px]">
                      <thead className={STICKY_TABLE_HEAD_CLASS}>
                        <tr className="border-b border-slate-100 bg-slate-50/60">
                          <th className="w-10 px-2 py-3.5" />
                          <th className="px-3 py-3.5 text-left text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500">
                            Action
                          </th>
                          <th className="px-4 py-3.5 text-left text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500">
                            <SortHeaderButton
                              label="Rake No."
                              field="rake_number"
                              sortBy={sortBy}
                              sortOrder={sortOrder}
                              onSort={handleSort}
                            />
                          </th>
                          {DOCUMENT_COLUMN_ORDER.map((docType) => (
                            <th
                              key={docType}
                              className="px-4 py-3.5 text-left text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500"
                            >
                              {docType === DOCUMENT_TYPES.RR
                                ? "RR"
                                : docType === DOCUMENT_TYPES.RTP
                                  ? "RTP"
                                  : "Invoice"}
                            </th>
                          ))}
                          <th className="px-4 py-3.5 text-left text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500">
                            <SortHeaderButton
                              label="Status"
                              field="status"
                              sortBy={sortBy}
                              sortOrder={sortOrder}
                              onSort={handleSort}
                            />
                          </th>
                        </tr>
                        <ColumnFilterRow {...columnFilters.filterRowProps} rows={rows} cellClassName="py-2" />
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {loading ? (
                          <tr>
                            <td colSpan={8} className="py-12 text-center text-slate-500">
                              Loading rakes…
                            </td>
                          </tr>
                        ) : pageRows.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="py-16 text-center">
                              <ExtractionIcon size={36} className="mx-auto mb-3 text-slate-300" />
                              <p className="text-[14px] font-semibold text-slate-500">
                                No rakes match your filters
                              </p>
                            </td>
                          </tr>
                        ) : (
                          pageRows.map((row) => {
                            const rowActive = selectedRakeId === row.rake_id;
                            const checked = checkedRakeId === row.rake_id;
                            return (
                              <tr
                                key={row.rake_id}
                                className={`transition-colors hover:bg-blue-50/30 ${
                                  rowActive ? "bg-amber-50/50" : ""
                                }`}
                              >
                                <td className="w-10 px-2 py-3">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(event) =>
                                      handleRowCheckbox(row.rake_id, event.target.checked)
                                    }
                                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                    aria-label={`Select rake ${row.rake_number}`}
                                  />
                                </td>
                                <td className="px-3 py-3">
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => selectRakeRow(row.rake_id, row)}
                                      className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors ${
                                        rowActive
                                          ? "border-blue-300 bg-blue-50 text-blue-700"
                                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                      }`}
                                      title="Edit / upload documents"
                                      aria-label={`Edit rake ${row.rake_number}`}
                                    >
                                      <Pencil size={15} strokeWidth={2.2} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openDetail(row.rake_id)}
                                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50"
                                      title="View extracted data"
                                      aria-label={`View rake ${row.rake_number}`}
                                    >
                                      <Eye size={15} strokeWidth={2.2} />
                                    </button>
                                  </div>
                                </td>
                                <td className="px-4 py-3 font-bold text-[#2563eb]">
                                  {row.rake_number || "—"}
                                </td>
                                {DOCUMENT_COLUMN_ORDER.map((docType) => {
                                  const slotKey =
                                    docType === DOCUMENT_TYPES.RR
                                      ? "rr"
                                      : docType === DOCUMENT_TYPES.RTP
                                        ? "rtp"
                                        : "invoice";
                                  return (
                                    <td key={docType} className="px-4 py-3 align-middle">
                                      <DocumentStatusBadge status={row[slotKey]?.status} />
                                    </td>
                                  );
                                })}
                                <td className="px-4 py-3">
                                  <RakeStatusBadge status={row.status} />
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </DataTablePanel>
                </div>
              </UniformSectionCard>
            </section>
          </div>
        </div>
      </PageFrame>

      {detailRakeId ? (
        <RakeExtractionDetailModal
          detail={detail}
          loading={detailLoading}
          onReprocess={handleReprocess}
          reprocessingType={reprocessingType}
          onClose={() => {
            setDetailRakeId(null);
            setDetail(null);
          }}
        />
      ) : null}

      <ConfirmDialog
        isOpen={Boolean(mismatchConfirm)}
        onClose={() => setMismatchConfirm(null)}
        onConfirm={async () => {
          const pending = mismatchConfirm;
          setMismatchConfirm(null);
          if (pending?.file) {
            await performUpload(pending.rakeId, pending.documentType, pending.file);
          }
        }}
        title={mismatchConfirm?.title ?? "Reference mismatch"}
        message={mismatchConfirm?.message ?? ""}
        confirmLabel="Upload & extract"
        cancelLabel="Cancel"
        variant="warning"
      />
    </>
  );
}