import { createAgentSessionPickerAtoms } from "@t3tools/client-runtime/state/agentSessions";

import { connectionAtomRuntime } from "../connection/runtime";

export const agentSessionsEnvironment = createAgentSessionPickerAtoms(connectionAtomRuntime);
