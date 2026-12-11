import { useAtomValue } from "@effect/atom-react";
import { LegendList } from "@legendapp/list/react-native";
import { useNavigation, type StaticScreenProps } from "@react-navigation/native";
import { EnvironmentId, ProjectId, type AgentSessionListItem } from "@t3tools/contracts";
import { filterAgentSessions } from "@t3tools/client-runtime/state/agentSessions";
import { useGT, useMessages } from "gt-react-native";
import { useState } from "react";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppActivityIndicator } from "../../components/ui/AppActivityIndicator";
import { AppBar, type AppBarSearch } from "../../components/ui/AppBar";
import { AppText as Text } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import { ErrorBanner } from "../../components/ui/ErrorBanner";
import { NavigationRow } from "../../components/ui/NavigationRow";
import { ScreenContent } from "../../components/ui/ScreenContent";
import { useNowMinuteMs } from "../../lib/clock";
import { relativeTime } from "../../lib/time";
import { NativeScrollView } from "../../native/NativeScrollViewMarker";
import { agentSessionsEnvironment } from "../../state/agentSessions";
import { formatEnvironmentQueryError, useEnvironmentQuery } from "../../state/query";
import { useAtomCommand } from "../../state/use-atom-command";
import { useSelectWorkspaceDetail } from "../layout/workspace/useSelectWorkspaceDetail";

type ContinueSessionRouteParams = {
  readonly environmentId: string;
  readonly projectId: string;
};

const PROVIDER_LABEL = { claudeAgent: "Claude Code", codex: "Codex" } as const;

export function ContinueSessionRouteScreen({
  route,
}: StaticScreenProps<ContinueSessionRouteParams>) {
  const gt = useGT();
  const resolve = useMessages();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const selectDetail = useSelectWorkspaceDetail();
  const environmentId = EnvironmentId.make(route.params.environmentId);
  const projectId = ProjectId.make(route.params.projectId);
  const now = useNowMinuteMs();
  const [query, setQuery] = useState("");
  const [importingId, setImportingId] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const list = useEnvironmentQuery(
    agentSessionsEnvironment.list({ environmentId, input: { projectId } }),
  );
  const importOne = useAtomCommand(agentSessionsEnvironment.importOne, { reportFailure: false });
  const canImport = useAtomValue(agentSessionsEnvironment.importOne.permissionAtom(environmentId));
  const sessions = filterAgentSessions(list.data?.sessions ?? [], query);

  const openThread = (threadId: NonNullable<AgentSessionListItem["threadId"]>) => {
    selectDetail({
      name: "Thread",
      params: { environmentId: String(environmentId), threadId: String(threadId) },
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
      environmentId,
      input: {
        projectId,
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

  const search: AppBarSearch = {
    value: query,
    onChangeText: setQuery,
    placeholder: gt`Search sessions`,
    mode: "inline",
    compactToolbar: true,
  };
  const status =
    list.data === null
      ? list.error === null
        ? gt`Loading sessions…`
        : list.error
      : list.data.sessions.length === 0
        ? gt`No Claude Code or Codex sessions found for this project.`
        : gt`No matching sessions.`;

  return (
    <View className="flex-1 bg-sheet" collapsable={false}>
      <AppBar
        title={gt`Continue a session`}
        hideBottomBorder
        onBack={() => navigation.goBack()}
        search={search}
      />
      <ScreenContent>
        {sessions.length === 0 ? (
          <View className="flex-1 items-center justify-center gap-3 px-4">
            {importError === null ? null : <ErrorBanner message={importError} />}
            {list.data === null && list.error === null ? <AppActivityIndicator /> : null}
            <Text className="text-center text-sm text-foreground-muted">{status}</Text>
            {list.data === null && list.error !== null ? (
              <Button label={gt`Try again`} tone="secondary" onPress={list.refresh} />
            ) : null}
          </View>
        ) : (
          <LegendList
            renderScrollComponent={NativeScrollView}
            alwaysBounceVertical={false}
            automaticallyAdjustsScrollIndicatorInsets
            className="flex-1 bg-sheet android:bg-sheet-solid"
            contentInsetAdjustmentBehavior="automatic"
            contentContainerStyle={{
              paddingBottom: Math.max(insets.bottom, 16) + 16,
              paddingHorizontal: 16,
              paddingTop: 16,
              gap: Platform.OS === "android" ? 8 : 0,
            }}
            data={sessions}
            extraData={importingId}
            keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
            keyboardShouldPersistTaps="handled"
            keyExtractor={(session) => `${session.providerInstanceId}:${session.providerSessionId}`}
            ListHeaderComponent={
              importError === null ? null : (
                <View className="pb-3">
                  <ErrorBanner message={importError} />
                </View>
              )
            }
            renderItem={({ item }) => (
              <NavigationRow
                className="bg-grouped-card"
                title={item.title}
                subtitle={[
                  relativeTime(item.lastActiveAt, now, resolve),
                  item.branch,
                  PROVIDER_LABEL[item.provider],
                ]
                  .filter((part) => part !== null)
                  .join(" · ")}
                subtitleNumberOfLines={1}
                disabled={importingId !== null || (item.threadId === null && !canImport)}
                onPress={() => void choose(item)}
                trailing={
                  importingId === item.providerSessionId ? (
                    <AppActivityIndicator />
                  ) : (
                    <Text className="text-sm font-t3-medium text-foreground-muted">
                      {item.threadId === null ? gt`Continue` : gt`Open`}
                    </Text>
                  )
                }
              />
            )}
            showsVerticalScrollIndicator={false}
          />
        )}
      </ScreenContent>
    </View>
  );
}
