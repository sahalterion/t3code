import type { ScopedProjectRef } from "@t3tools/contracts";
import { create } from "zustand";

export const useContinueSessionRequest = create<{ projectRef: ScopedProjectRef | null }>(() => ({
  projectRef: null,
}));

export function openContinueSession(projectRef: ScopedProjectRef) {
  useContinueSessionRequest.setState({ projectRef });
}

export function closeContinueSession() {
  useContinueSessionRequest.setState({ projectRef: null });
}
