// 최근에 메시지가 온 방부터
const byLastMessage = (a, b) =>
  Number(b.lastMessageId ?? 0) - Number(a.lastMessageId ?? 0);

/**
 * 서버가 알려 준 변경을 방 목록에 반영한다.
 * @param {object} summary 바뀐 값만 들어 있다. 메시지를 읽으면 unReadCount만 온다.
 */
export const applySummary = (rooms, summary) => {
  const room = rooms.find((r) => r.roomUuid === summary.roomUuid);
  // 서버가 메시지를 동시에 처리해 먼저 온 메시지의 알림이 늦게 올 수 있다
  if (
    !room ||
    Number(summary.lastMessageId) < Number(room.lastMessageId ?? 0)
  ) {
    return rooms;
  }

  const updated = rooms.map((r) => (r === room ? { ...r, ...summary } : r));
  return summary.lastMessageId ? updated.sort(byLastMessage) : updated;
};
