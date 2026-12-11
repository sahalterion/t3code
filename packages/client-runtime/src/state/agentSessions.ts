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
