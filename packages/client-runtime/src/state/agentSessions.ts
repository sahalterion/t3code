import { WS_METHODS } from "@t3tools/contracts";
import { Atom } from "effect/reactivity";

import type { EnvironmentRegistry } from "../connection/registry.ts";
import { createEnvironmentRpcCommand, createEnvironmentRpcQueryAtomFamily } from "./runtime.ts";

/** The session list for a project and the import of one session, shared by every client's picker. */
export function createAgentSessionPickerAtoms<R, E>(
  runtime: Atom.AtomRuntime<EnvironmentRegistry | R, E>,
) {
  return {
    // Always fetched on open: an import elsewhere changes which sessions are already threads.
    list: createEnvironmentRpcQueryAtomFamily(runtime, {
      label: "environment-data:agent-sessions:list",
      tag: WS_METHODS.agentSessionsList,
      staleTimeMs: 0,
      idleTtlMs: 60_000,
    }),
    importOne: createEnvironmentRpcCommand(runtime, {
      label: "environment-data:agent-sessions:import-one",
      tag: WS_METHODS.agentSessionsImportOne,
    }),
  };
}

/** The sessions whose title or branch contains the query, case-insensitively; no query keeps them all. */
export function filterAgentSessions<
  T extends { readonly title: string; readonly branch: string | null },
>(sessions: ReadonlyArray<T>, query: string): ReadonlyArray<T> {
  const needle = query.trim().toLocaleLowerCase();
  if (needle === "") return sessions;
  return sessions.filter(
    (session) =>
      session.title.toLocaleLowerCase().includes(needle) ||
      (session.branch?.toLocaleLowerCase().includes(needle) ?? false),
  );
}
