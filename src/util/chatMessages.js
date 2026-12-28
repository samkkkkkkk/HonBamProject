// 채팅 메시지 목록 병합 유틸
// 서버 메시지는 숫자 id, 아직 서버에서 확인되지 않은 내 메시지는 'local-' id를 가진다.

export const isLocalMessage = (m) => String(m.id).startsWith('local-');

export const getLastServerMessage = (messages) => {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (!isLocalMessage(messages[i])) {
      return messages[i];
    }
  }
  return null;
};

// 다른 사람이 보낸 마지막 메시지
export const getLastReceivedMessage = (messages, userId) =>
  messages.findLast(
    (m) => !isLocalMessage(m) && String(m.senderId) !== String(userId)
  );

// 다른 사람이 previousMessageId 다음부터 messageId까지 읽었을 때 안 읽은 수를 하나씩 줄인다
export const applyRead = (
  messages,
  { previousMessageId, messageId, readerId }
) =>
  messages.map((m) => {
    const newlyRead =
      !isLocalMessage(m) &&
      Number(m.id) > Number(previousMessageId) &&
      Number(m.id) <= Number(messageId) &&
      String(m.senderId) !== String(readerId);
    return newlyRead && m.unReadUserCount > 0
      ? { ...m, unReadUserCount: m.unReadUserCount - 1 }
      : m;
  });

export const revokePreview = (message) => {
  const file = message?.files?.[0];
  if (file?.isLocalPreview && file.fileUrl) {
    URL.revokeObjectURL(file.fileUrl);
  }
};

// 서버 메시지가 내가 보낸 로컬 메시지의 저장본인지 판별
const isSavedCopy = (local, msg) =>
  local.sent &&
  Number(msg.id) > local.afterId && // 전송 이전의 같은 내용 메시지와 혼동 방지
  (local.content || '') === (msg.content || '') &&
  (local.mediaIds?.[0] ?? null) === (msg.files?.[0]?.mediaId ?? null);

/**
 * 서버 메시지를 목록에 병합한다.
 * - 같은 id는 최신 값으로 교체 (중복 방지)
 * - 내 메시지의 저장본이면 대응하는 로컬 메시지를 제거
 * - 서버 메시지는 id 순, 미확인 로컬 메시지는 항상 맨 아래
 */
export const mergeServerMessages = (prev, incoming, userId) => {
  const locals = prev.filter(isLocalMessage);
  const byId = new Map(
    prev.filter((m) => !isLocalMessage(m)).map((m) => [Number(m.id), m])
  );

  incoming.forEach((msg) => {
    const id = Number(msg.id);
    if (!byId.has(id) && String(msg.senderId) === String(userId)) {
      let idx = locals.findIndex(
        (m) => m.status === 'sending' && isSavedCopy(m, msg)
      );
      if (idx === -1) {
        // 실패로 표시됐지만 실제로는 저장된 경우
        idx = locals.findIndex((m) => isSavedCopy(m, msg));
      }
      if (idx !== -1) {
        revokePreview(locals[idx]);
        locals.splice(idx, 1);
      }
    }
    byId.set(id, msg);
  });

  const server = [...byId.values()].sort((a, b) => Number(a.id) - Number(b.id));
  return [...server, ...locals];
};

// === 미확인 메시지 보관 (새로고침·방 이동 대비) ===
// 탭마다 분리되는 sessionStorage를 사용해 여러 탭에서 같은 메시지를 중복 재전송하지 않게 한다.

export const unsentKey = (userId, roomUuid) =>
  `honbam:unsent:${userId}:${roomUuid}`;

export const saveUnsentMessages = (key, messages) => {
  try {
    const unsent = messages.filter(isLocalMessage);
    if (unsent.length > 0) {
      sessionStorage.setItem(key, JSON.stringify(unsent));
    } else {
      sessionStorage.removeItem(key);
    }
  } catch (error) {
    console.error('[Chat] 미확인 메시지 저장 실패:', error);
  }
};

export const loadUnsentMessages = (key) => {
  try {
    const unsent = JSON.parse(sessionStorage.getItem(key)) || [];
    return unsent.map((m) => ({
      ...m,
      status: 'failed', // 전송 중이던 메시지는 서버 조회로 저장 여부를 다시 확인
      files: (m.files || []).map((f) => ({
        ...f,
        fileUrl: null, // blob 미리보기 URL은 새로고침하면 무효
        isLocalPreview: false,
      })),
    }));
  } catch (error) {
    console.error('[Chat] 미확인 메시지 복원 실패:', error);
    return [];
  }
};
