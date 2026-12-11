import { useAtomValue } from "@effect/atom-react";
import { filterAgentSessions } from "@t3tools/client-runtime/state/agentSessions";
import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import type { AgentSessionListItem, ScopedProjectRef } from "@t3tools/contracts";
import { useNavigate } from "@tanstack/react-router";
import { T, useGT, useMessages } from "gt-react";
import { GitBranchIcon } from "lucide-react";
import { useState } from "react";

import { agentSessionsEnvironment } from "../state/agentSessions";
import { formatEnvironmentQueryError, useEnvironmentQuery } from "../state/query";
import { useAtomCommand } from "../state/use-atom-command";
import { buildThreadRouteParams } from "../threadRoutes";
import { ClaudeAI, OpenAI } from "./Icons";
import { RelativeTime } from "./RelativeTime";
import { closeContinueSession } from "./continueSessionDialogStore";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "./ui/dialog";
import { Empty, EmptyDescription, EmptyHeader } from "./ui/empty";
import { Input } from "./ui/input";
import { Spinner } from "./ui/spinner";

export function ContinueSessionDialog({ projectRef }: { readonly projectRef: ScopedProjectRef }) {
  const gt = useGT();
  const resolve = useMessages();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [importingId, setImportingId] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const list = useEnvironmentQuery(
    agentSessionsEnvironment.list({
      environmentId: projectRef.environmentId,
      input: { projectId: projectRef.projectId },
    }),
    resolve,
  );
  const importOne = useAtomCommand(agentSessionsEnvironment.importOne, { reportFailure: false });
  const canImport = useAtomValue(
    agentSessionsEnvironment.importOne.permissionAtom(projectRef.environmentId),
  );
  const sessions = filterAgentSessions(list.data?.sessions ?? [], query);

  const openThread = (threadId: NonNullable<AgentSessionListItem["threadId"]>) => {
    closeContinueSession();
    void navigate({
      to: "/$environmentId/$threadId",
      params: buildThreadRouteParams(scopeThreadRef(projectRef.environmentId, threadId)),
    });
  };
  const choose = async (session: AgentSessionListItem) => {
    if (session.threadId !== null) {
      openThread(session.threadId);
      return;
    }
    setImportError(null);
    setImportingId(session.providerSessionId);
    const result = await importOne({
      environmentId: projectRef.environmentId,
      input: {
        projectId: projectRef.projectId,
        providerInstanceId: session.providerInstanceId,
        providerSessionId: session.providerSessionId,
      },
    });
    setImportingId(null);
    if (result._tag === "Success") {
      openThread(result.value.threadId);
    } else {
      setImportError(formatEnvironmentQueryError(result.cause, resolve));
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) closeContinueSession();
      }}
    >
      <DialogPopup className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            <T>Continue a session</T>
          </DialogTitle>
          <DialogDescription>
            <T>Pick up a Claude Code or Codex session from this project in a T3 Code thread.</T>
          </DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <div className="flex flex-col gap-3">
            <Input
              aria-label={gt`Search sessions`}
              placeholder={gt`Search sessions...`}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {importError === null ? null : (
              <p role="alert" className="text-destructive-foreground text-sm">
                {importError}
              </p>
            )}
            {list.data === null ? (
              list.error === null ? (
                <div className="flex justify-center py-8">
                  <Spinner aria-label={gt`Loading sessions`} />
                </div>
              ) : (
                <p role="alert" className="text-destructive-foreground text-sm">
                  {list.error}
                </p>
              )
            ) : sessions.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyDescription>
                    {list.data.sessions.length === 0 ? (
                      <T>No Claude Code or Codex sessions found for this project.</T>
                    ) : (
                      <T>No matching sessions.</T>
                    )}
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <ul className="-mx-2 flex max-h-96 flex-col overflow-y-auto">
                {sessions.map((session) => (
                  <li
                    key={`${session.providerInstanceId}:${session.providerSessionId}`}
                    className="flex items-center gap-3 rounded-md px-2 py-1.5"
                  >
                    {session.provider === "claudeAgent" ? (
                      <ClaudeAI aria-hidden className="size-4 shrink-0" />
                    ) : (
                      <OpenAI aria-hidden className="size-4 shrink-0" />
                    )}
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm">{session.title}</span>
                      <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground text-xs">
                        <RelativeTime timestamp={session.lastActiveAt} />
                        {session.branch === null ? null : (
                          <span className="flex min-w-0 items-center gap-1">
                            <GitBranchIcon aria-hidden className="size-3 shrink-0" />
                            <span className="truncate">{session.branch}</span>
                          </span>
                        )}
                      </span>
                    </div>
                    <Button
                      size="sm"
                      variant={session.threadId === null ? "default" : "outline"}
                      disabled={importingId !== null || (session.threadId === null && !canImport)}
                      onClick={() => void choose(session)}
                    >
                      {importingId === session.providerSessionId ? (
                        <Spinner aria-hidden />
                      ) : session.threadId === null ? (
                        <T>Continue</T>
                      ) : (
                        <T>Open</T>
                      )}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  );
}
