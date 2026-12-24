import { describe, expect, it } from "vitest";
import {
  buildLoadingDraftPayload,
  resolveRakeIdFromCreateResponse,
} from "../features/rake/utils/rakeLoadingProvision";

describe("rakeLoadingProvision", () => {
  it("resolves rake id from create response", () => {
    expect(resolveRakeIdFromCreateResponse({ id: 42 }, "RK-1")).toBe(42);
    expect(resolveRakeIdFromCreateResponse({ rake_id: 7 }, "RK-1")).toBe(7);
    expect(resolveRakeIdFromCreateResponse({}, "RK-1")).toBeNull();
  });

  it("builds loading draft with placement fallback to offer time", () => {
    const payload = buildLoadingDraftPayload(9, {
      placementTime: "",
      offerTime: "2026-01-15T10:00",
    });
    expect(payload.rake).toBe(9);
    expect(payload.status).toBe(10);
    expect(payload.is_submitted).toBe(false);
    expect(payload.placement_time).toContain("2026");
  });
});