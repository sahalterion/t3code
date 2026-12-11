import { WS_METHODS } from "@t3tools/contracts";
import { createAgentSessionPickerAtoms } from "@t3tools/client-runtime/state/agentSessions";
import {
  createEnvironmentRpcCommand,
  createEnvironmentRpcQueryAtomFamily,
} from "@t3tools/client-runtime/state/runtime";

import { connectionAtomRuntime } from "../connection/runtime";

export const agentSessionScan = createEnvironmentRpcQueryAtomFamily(connectionAtomRuntime, {
  label: "environment-data:agent-sessions:scan",
  tag: WS_METHODS.agentSessionsScan,
  staleTimeMs: 30_000,
  idleTtlMs: 5 * 60_000,
});

export const agentSessionImport = createEnvironmentRpcCommand(connectionAtomRuntime, {
  label: "environment-data:agent-sessions:import",
  tag: WS_METHODS.agentSessionsImport,
});

const picker = createAgentSessionPickerAtoms(connectionAtomRuntime);
export const agentSessionList = picker.list;
export const agentSessionImportOne = picker.importOne;
