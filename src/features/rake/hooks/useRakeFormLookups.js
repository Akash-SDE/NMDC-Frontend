import { useCallback, useEffect, useState } from "react";
import { fetchCustomers } from "../../../services/customerService";
import { fetchDestinations } from "../../../services/destinationService";
import { fetchOreTypes } from "../../../services/oreTypeService";
import { listEDemands } from "../../../services/edemandService";
import { fetchRoutes } from "../../../services/routeService";
import { fetchSidings } from "../../../services/sidingService";
import { fetchWagonTypes } from "../../../services/wagonTypeService";
import { quickCreateFNote } from "../utils/fNoteQuickCreate";

const emptyLookupOptions = {
  sidings: [],
  routes: [],
  oreTypes: [],
  customers: [],
  destinations: [],
  wagonTypes: [],
  fNotes: [],
};

function asResults(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.results)) return response.results;
  return [];
}

function toLookupOptions(records, getLabel) {
  return records
    .filter((record) => record?.id != null)
    .map((record) => ({
      id: record.id,
      label: getLabel(record) || String(record.id),
    }));
}

/** Master data + F-Note options for rake offering create/edit forms. */
export function useRakeFormLookups({ enabled = true } = {}) {
  const [lookupOptions, setLookupOptions] = useState(emptyLookupOptions);
  const [edemandByFNote, setEdemandByFNote] = useState({});

  useEffect(() => {
    if (!enabled) return undefined;

    let cancelled = false;

    async function loadLookupOptions() {
      try {
        const [sidings, routes, oreTypes, customers, destinations, wagonTypes, demands] =
          await Promise.all([
            fetchSidings({ page_size: 1000 }),
            fetchRoutes({ page_size: 1000 }),
            fetchOreTypes({ page_size: 1000 }),
            fetchCustomers({ page_size: 1000 }),
            fetchDestinations({ page_size: 1000 }),
            fetchWagonTypes({ page_size: 1000 }),
            listEDemands().catch(() => ({ results: [] })),
          ]);

        if (cancelled) return;

        const demandRows = Array.isArray(demands) ? demands : asResults(demands);
        const fNoteIndex = {};
        for (const demand of demandRows) {
          const key = String(demand.fNote || "").trim().toLowerCase();
          if (key && !fNoteIndex[key]) {
            fNoteIndex[key] = demand;
          }
        }
        setEdemandByFNote(fNoteIndex);

        setLookupOptions({
          sidings: toLookupOptions(
            asResults(sidings),
            (item) => item.siding_code || item.siding_description,
          ),
          routes: toLookupOptions(
            asResults(routes),
            (item) => item.route_code || (item.route_no != null ? String(item.route_no) : ""),
          ),
          oreTypes: toLookupOptions(asResults(oreTypes), (item) => item.ore_type),
          customers: toLookupOptions(asResults(customers), (item) => item.customer_name),
          destinations: toLookupOptions(
            asResults(destinations),
            (item) => item.destination_name,
          ),
          wagonTypes: toLookupOptions(asResults(wagonTypes), (item) => item.wagon_type),
          fNotes: [...new Set(demandRows.map((demand) => demand.fNote).filter(Boolean))].sort(),
        });
      } catch (err) {
        console.error("Failed to load rake form options:", err);
      }
    }

    loadLookupOptions();
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  const createFNoteOption = useCallback(
    async (label, formContext = {}) => {
      const trimmed = String(label ?? "").trim();
      if (!trimmed) {
        throw new Error("Enter an F-Note value before creating.");
      }

      const existing = lookupOptions.fNotes?.find(
        (note) => note.toLowerCase() === trimmed.toLowerCase(),
      );
      if (existing) {
        return { id: existing, label: existing };
      }

      const fNote = await quickCreateFNote(trimmed, {
        customer: formContext.customer,
        destination: formContext.destination,
        oreType: formContext.oreType,
      });

      setLookupOptions((prev) => ({
        ...prev,
        fNotes: [...new Set([...(prev.fNotes ?? []), fNote])].sort((a, b) =>
          a.localeCompare(b, undefined, { sensitivity: "base" }),
        ),
      }));

      return { id: fNote, label: fNote };
    },
    [lookupOptions.fNotes],
  );

  const getEdemandForFNote = useCallback(
    (fNote) => {
      const key = String(fNote ?? "").trim().toLowerCase();
      return key ? edemandByFNote[key] ?? null : null;
    },
    [edemandByFNote],
  );

  return { lookupOptions, createFNoteOption, getEdemandForFNote };
}