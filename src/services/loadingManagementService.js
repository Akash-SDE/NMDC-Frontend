import { apiRequest } from "./apiClient";

const BASE = "/rake-management/v1/loading_management";

function asResults(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.results)) return response.results;
  return [];
}

export function listLoadingRecords(filters = {}) {
  return apiRequest(`${BASE}/list`, {
    method: "POST",
    body: JSON.stringify(filters),
  });
}

/** Latest loading record for a rake (load management), if any. */
export async function findLoadingRecordByRakeId(rakeId) {
  if (rakeId == null || rakeId === "") return null;
  const id = Number(rakeId);
  if (!Number.isFinite(id)) return null;

  try {
    const filtered = await listLoadingRecords({ rake: id, page_size: 10 });
    const match = asResults(filtered).find((row) => Number(row.rake) === id);
    if (match) return match;
  } catch {
    // Some environments may not support rake filter on list.
  }

  const broad = await listLoadingRecords({ page_size: 1000 });
  const matches = asResults(broad).filter((row) => Number(row.rake) === id);
  if (!matches.length) return null;
  matches.sort((a, b) => Number(b.id) - Number(a.id));
  return matches[0];
}

export function createLoadingRecord(data) {
  return apiRequest(BASE, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateLoadingRecord(id, data) {
  return apiRequest(`${BASE}/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}
