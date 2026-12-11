import { describe, expect, it } from "vite-plus/test";

import { filterAgentSessions } from "./agentSessions.ts";

describe("filterAgentSessions", () => {
  const sessions = [
    { title: "Fix the Login bug", branch: null },
    { title: "Refactor billing", branch: "feat/Invoices" },
  ];

  it("keeps everything for an empty or blank query", () => {
    expect(filterAgentSessions(sessions, "")).toBe(sessions);
    expect(filterAgentSessions(sessions, "   ")).toBe(sessions);
  });

  it("matches the title or the branch, ignoring case", () => {
    expect(filterAgentSessions(sessions, "login")).toEqual([sessions[0]]);
    expect(filterAgentSessions(sessions, "INVOICES")).toEqual([sessions[1]]);
    expect(filterAgentSessions(sessions, "nothing")).toEqual([]);
  });
});
