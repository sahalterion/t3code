import { createAgentSessionPickerAtoms } from "@t3tools/client-runtime/state/agentSessions";

import { connectionAtomRuntime } from "../connection/runtime.ts";

/** A project's Claude Code and Codex sessions, and importing one as a thread. */
export const agentSessionsEnvironment = createAgentSessionPickerAtoms(connectionAtomRuntime);
