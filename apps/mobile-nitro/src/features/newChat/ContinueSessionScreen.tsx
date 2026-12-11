import { useAtomValue } from "@effect/atom-react";
import { filterAgentSessions } from "@t3tools/client-runtime/state/agentSessions";
import { runAtomCommand } from "@t3tools/client-runtime/state/runtime";
import type { AgentSessionListItem } from "@t3tools/contracts";
import { AsyncResult } from "effect/reactivity";
import { msg } from "gt-i18n";
import { useState } from "react";
import { type StackNavigationProp, useNavigation, useRoute } from "nitro-ui-navigation";
import { Text, View } from "nitro-ui-renderer";

import { useMessages } from "../../i18n/messages.ts";
import type { DetailRoutes } from "../../routes.ts";
import { agentSessionsEnvironment } from "../../state/agentSessions.ts";
import { commandError, formatQueryError } from "../../state/forge.ts";
import { appAtomRegistry } from "../../state/registry.ts";
import { GroupedRow, GroupedSection } from "../../ui/Grouped.tsx";
import { NavigationBar } from "../../ui/NavigationBar.tsx";
import { ScrollPage } from "../../ui/ScrollPage.tsx";
import { useTheme } from "../../ui/theme.ts";
import { ListMessage, TextButton } from "../forge/ForgeUI.tsx";
import { relativeTime } from "../home/threadRowStatus.ts";
import { useNowMinuteMs } from "../usage/UsageLimits.tsx";

const PROVIDER_LABEL = { claudeAgent: "Claude Code", codex: "Codex" } as const;

/** apps/mobile's ContinueSessionRouteScreen: pick up a Claude Code or Codex session of the project. */
export function ContinueSessionScreen() {
  const m = useMessages();
  const theme = useTheme();
  const navigation = useNavigation<StackNavigationProp<DetailRoutes>>();
  const { environmentId, projectId, projectTitle } = useRoute()
    .params as DetailRoutes["NewChatContinueSession"];
  const nowMs = useNowMinuteMs();
  const [query, setQuery] = useState("");
  const [importingId, setImportingId] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const listAtom = agentSessionsEnvironment.list({ environmentId, input: { projectId } });
  const list = useAtomValue(listAtom);
  const canImport = useAtomValue(agentSessionsEnvironment.importOne.permissionAtom(environmentId));
  const data = AsyncResult.getOrElse(list, () => null);
  const sessions = filterAgentSessions(data?.sessions ?? [], query);

  const openThread = (
    session: AgentSessionListItem,
    threadId: NonNullable<AgentSessionListItem["threadId"]>,
  ) =>
    navigation.replace("Thread", {
      environmentId,
      threadId,
      title: session.title,
      subtitle: projectTitle,
    });
  const choose = async (session: AgentSessionListItem) => {
    if (session.threadId !== null) {
      openThread(session, session.threadId);
      return;
    }
    setImportError(null);
    setImportingId(session.providerSessionId);
    const result = await runAtomCommand(
      appAtomRegistry,
      agentSessionsEnvironment.importOne,
      {
        environmentId,
        input: {
          projectId,
          providerInstanceId: session.providerInstanceId,
          providerSessionId: session.providerSessionId,
        },
      },
      { reportFailure: false },
    );
    setImportingId(null);
    if (result._tag === "Success") openThread(session, result.value.threadId);
    else setImportError(commandError(result, m));
  };

  return (
    <View layout={{ flex: 1 }} style={{ background: theme.screen }}>
      <NavigationBar
        title={{ text: m(msg("Continue a session")) }}
        search={{ placeholder: m(msg("Search sessions")), onChange: setQuery }}
      />
      {sessions.length === 0 ? (
        <>
          <ListMessage
            icon="clock"
            title={
              data === null
                ? list._tag === "Failure"
                  ? formatQueryError(list.cause, m)
                  : m(msg("Loading sessions…"))
                : data.sessions.length === 0
                  ? m(msg("No Claude Code or Codex sessions found for this project."))
                  : m(msg("No matching sessions."))
            }
          />
          {data === null && list._tag === "Failure" ? (
            <TextButton
              label={m(msg("Try again"))}
              onPress={() => appAtomRegistry.refresh(listAtom)}
            />
          ) : null}
        </>
      ) : (
        <ScrollPage gap={16} paddingTop={16} paddingBottom={24} paddingHorizontal={16}>
          {importError === null ? null : (
            <Text key="error" fontSize={14} color={theme.danger} numberOfLines={0}>
              {importError}
            </Text>
          )}
          <GroupedSection key="sessions">
            {sessions.map((session) => (
              <GroupedRow
                key={`${session.providerInstanceId}:${session.providerSessionId}`}
                icon="clock"
                title={session.title}
                subtitle={[
                  relativeTime(session.lastActiveAt, nowMs, m),
                  session.branch,
                  PROVIDER_LABEL[session.provider],
                ]
                  .filter((part) => part !== null)
                  .join(" · ")}
                detail={
                  importingId === session.providerSessionId
                    ? "…"
                    : session.threadId === null
                      ? m(msg("Continue"))
                      : m(msg("Open"))
                }
                disabled={importingId !== null || (session.threadId === null && !canImport)}
                onPress={() => void choose(session)}
              />
            ))}
          </GroupedSection>
        </ScrollPage>
      )}
    </View>
  );
}
