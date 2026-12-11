import { EnvironmentId, ProjectId, ProviderInstanceId, ThreadId } from "@t3tools/contracts";
import type { AgentSessionListItem } from "@t3tools/contracts";
import { Cause } from "effect";
import { AsyncResult, Atom } from "effect/reactivity";
import { expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import "~/index.css";
import { render } from "../../test/render";

const state = vi.hoisted(() => ({
  sessions: null as unknown,
  importOne: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock(import("../state/agentSessions"), async (original) => ({
  ...(await original()),
  agentSessionsEnvironment: {
    list: (() => state.sessions) as never,
    importOne: { permissionAtom: () => Atom.make(true) } as never,
  } as never,
}));
vi.mock(import("../state/use-atom-command"), async (original) => ({
  ...(await original()),
  useAtomCommand: (() => state.importOne) as never,
}));
vi.mock(import("@tanstack/react-router"), async (original) => ({
  ...(await original()),
  useNavigate: (() => state.navigate) as never,
}));

import { ContinueSessionDialog } from "./ContinueSessionDialog";

const environmentId = EnvironmentId.make("primary");
const projectRef = { environmentId, projectId: ProjectId.make("project-1") };
const importedThreadId = ThreadId.make("import:claudeAgent:11111111-1111-4111-8111-111111111111");

function session(overrides: Partial<AgentSessionListItem>): AgentSessionListItem {
  return {
    provider: "claudeAgent",
    providerInstanceId: ProviderInstanceId.make("claudeAgent"),
    providerSessionId: "22222222-2222-4222-8222-222222222222",
    title: "Fix the login bug",
    lastActiveAt: "2026-01-01T00:00:00.000Z",
    branch: null,
    cwd: "/work/project",
    threadId: null,
    ...overrides,
  };
}

function setup() {
  state.sessions = Atom.make(
    AsyncResult.success({
      sessions: [
        session({}),
        session({
          provider: "codex",
          providerInstanceId: ProviderInstanceId.make("codex"),
          providerSessionId: "11111111-1111-4111-8111-111111111111",
          title: "Rework billing",
          branch: "feat/billing",
          threadId: importedThreadId,
        }),
      ],
    }),
  );
  state.importOne.mockReset();
  state.navigate.mockReset();
}

it("continues a new session by importing it and opens an imported one directly", async () => {
  setup();
  state.importOne
    .mockResolvedValueOnce(
      AsyncResult.failure(Cause.fail(new Error("Claude Code is still running this session."))),
    )
    .mockResolvedValueOnce(AsyncResult.success({ threadId: ThreadId.make("import:new") }));
  await using _screen = await render(<ContinueSessionDialog projectRef={projectRef} />);

  await expect.element(page.getByText("feat/billing")).toBeVisible();
  await userEvent.click(page.getByRole("button", { name: "Continue", exact: true }));
  await expect.element(page.getByText("Claude Code is still running this session.")).toBeVisible();
  expect(state.navigate).not.toHaveBeenCalled();

  await userEvent.click(page.getByRole("button", { name: "Continue", exact: true }));
  expect(state.importOne).toHaveBeenLastCalledWith({
    environmentId,
    input: {
      projectId: projectRef.projectId,
      providerInstanceId: "claudeAgent",
      providerSessionId: "22222222-2222-4222-8222-222222222222",
    },
  });
  await vi.waitFor(() =>
    expect(state.navigate).toHaveBeenCalledWith({
      to: "/$environmentId/$threadId",
      params: { environmentId, threadId: "import:new" },
    }),
  );

  await userEvent.click(page.getByRole("button", { name: "Open", exact: true }));
  expect(state.navigate).toHaveBeenLastCalledWith({
    to: "/$environmentId/$threadId",
    params: { environmentId, threadId: importedThreadId },
  });
});
