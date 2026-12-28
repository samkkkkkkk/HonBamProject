import React, {
  createContext,
  useState,
  useContext,
  useRef,
  useEffect,
  useMemo,
  useCallback,
} from 'react';
import { chatApi } from '@/api/chat';
import {
  initializeWebSocket,
  subscribeToRoom,
  unsubscribeFromRoom,
  sendMessage,
  disconnectWebSocket,
} from '@/config/stompClient';
import UserContext from './UserContext';
import AuthContext from './AuthContext';
import {
  applyRead,
  getLastServerMessage,
  isLocalMessage,
  loadUnsentMessages,
  mergeServerMessages,
  revokePreview,
  saveUnsentMessages,
  unsentKey,
} from './chatMessages';
import { applySummary } from './chatRooms';

const SEND_TIMEOUT_MS = 10000; // 저장 확인을 기다리는 시간
const SYNC_PAGE_SIZE = 50;
const SYNC_RETRY_DELAY_MS = 2000;

const ChatContext = createContext();

export const ChatProvider = ({ children }) => {
  // === 기본 상태 ===
  const [rooms, setRooms] = useState([]);
  const [roomsLoaded, setRoomsLoaded] = useState(false);
  const [openRooms, setOpenRooms] = useState([]);
  const [currentRoom, setCurrentRoom] = useState(null);
  const [messages, setMessagesState] = useState([]);

  // 비동기 콜백에서도 항상 최신 목록을 볼 수 있도록 ref와 state를 함께 갱신
  const messagesRef = useRef([]);
  const activeUnsentKey = useRef(null); // 현재 방의 미확인 메시지 저장 위치
  const setMessages = useCallback((next) => {
    messagesRef.current =
      typeof next === 'function' ? next(messagesRef.current) : next;
    setMessagesState(messagesRef.current);
    if (activeUnsentKey.current) {
      saveUnsentMessages(activeUnsentKey.current, messagesRef.current);
    }
  }, []);

  const activeRoomUuid = useRef(null);
  const missedAfterId = useRef(null); // 이 id 이후로 놓친 메시지가 있을 수 있음
  const localSeq = useRef(0);
  const pendingRoomFetches = useRef(new Set()); // 목록 조회마다, 조회하는 동안 받은 변경
  const roomsRef = useRef(rooms);
  roomsRef.current = rooms;
  const countRefresh = useRef({ seq: 0, timer: null, pending: false });

  const stompInitialized = useRef(false); // 중복 연결 방지
  const { id: userId, nickname, userName } = useContext(UserContext);
  const { isLoggedIn } = useContext(AuthContext);

  // === 필터링된 목록 ===
  const directRooms = useMemo(() => rooms.filter((r) => r.isDirect), [rooms]);
  const groupRooms = useMemo(
    () => rooms.filter((r) => !r.isDirect && !r.isOpen),
    [rooms]
  );
  const joinedOpenRooms = useMemo(() => rooms.filter((r) => r.isOpen), [rooms]);

  // === 방 목록 불러오기 ===
  const fetchRooms = async () => {
    if (!isLoggedIn) {
      return [];
    }
    const received = [];
    pendingRoomFetches.current.add(received);
    const res = await chatApi.roomList();
    pendingRoomFetches.current.delete(received);
    if (!res.success) {
      console.error('[ChatContext] 방 목록 로드 실패:', res.message);
      return [];
    }
    // 조회하는 동안 메시지를 읽었거나 새로 왔으면, 응답은 그 전 값일 수 있다
    const loaded = received.reduce(applySummary, res.data);
    setRooms(loaded);
    setRoomsLoaded(true);
    return loaded;
  };

  useEffect(() => {
    if (isLoggedIn && userId) {
      fetchRooms();
    }
  }, [isLoggedIn, userId]);

  // === 놓친 메시지 불러오기 ===
  // 마지막으로 받은 메시지까지 최신순으로 거슬러 올라가며 조회해 병합한다.
  const syncMissedMessages = async (attempts = 1) => {
    const roomUuid = activeRoomUuid.current;
    if (!roomUuid) {
      return;
    }
    const baseId =
      missedAfterId.current ??
      getLastServerMessage(messagesRef.current)?.id ??
      null;
    // 저장 여부가 불확실한 메시지가 있으면 그 전송 시점까지 거슬러 확인
    const sentAfterIds = messagesRef.current
      .filter((m) => isLocalMessage(m) && m.sent)
      .map((m) => m.afterId);
    const afterId =
      baseId === null && sentAfterIds.length === 0
        ? null
        : Math.min(...sentAfterIds, Number(baseId ?? Infinity));

    const missed = [];
    let cursorId = null;
    let attemptsLeft = attempts;
    let done = false;

    while (!done) {
      const res = await chatApi.getMessagesCursor(
        roomUuid,
        cursorId,
        SYNC_PAGE_SIZE
      );
      if (activeRoomUuid.current !== roomUuid) {
        return; // 조회 중 방이 바뀜
      }
      if (!res.success) {
        attemptsLeft -= 1;
        if (attemptsLeft <= 0) {
          console.error('[ChatContext] 놓친 메시지 조회 실패:', res.message);
          return; // missedAfterId가 남아 있어 다음 동기화 때 이어서 복구
        }
        await new Promise((r) => setTimeout(r, SYNC_RETRY_DELAY_MS));
        continue;
      }

      missed.unshift(...[...res.data].reverse());
      cursorId = missed[0]?.id;
      done =
        res.data.length < SYNC_PAGE_SIZE ||
        afterId === null ||
        Number(cursorId) <= Number(afterId);
    }

    setMessages((prev) => mergeServerMessages(prev, missed, userId));
    if (missedAfterId.current === baseId) {
      missedAfterId.current = null;
    }
  };

  // === 안 읽은 수 다시 조회 ===
  // 여러 명이 한꺼번에 읽어도 한 번만 조회하고, 조회하는 동안 또 읽으면 다시 조회한다.
  const refreshUnreadCounts = () => {
    const refresh = countRefresh.current;
    refresh.seq += 1;
    refresh.pending = true;
    clearTimeout(refresh.timer);

    const { seq } = refresh;
    refresh.timer = setTimeout(async () => {
      const roomUuid = activeRoomUuid.current;
      const oldestId = messagesRef.current.find((m) => !isLocalMessage(m))?.id;
      const counts = new Map();
      let cursorId = null;
      let hasMore = true;

      // 이전 대화를 불러와 보고 있으면 거기까지 조회한다
      while (hasMore) {
        const res = await chatApi.getMessagesCursor(
          roomUuid,
          cursorId,
          SYNC_PAGE_SIZE
        );
        if (seq !== refresh.seq) {
          return;
        }
        if (!res.success || activeRoomUuid.current !== roomUuid) {
          break;
        }
        res.data.forEach((m) => counts.set(Number(m.id), m.unReadUserCount));
        cursorId = res.data.at(-1)?.id;
        hasMore =
          res.data.length === SYNC_PAGE_SIZE &&
          Number(cursorId) > Number(oldestId);
      }
      refresh.pending = false;
      setMessages((prev) =>
        prev.map((m) =>
          counts.has(Number(m.id))
            ? { ...m, unReadUserCount: counts.get(Number(m.id)) }
            : m
        )
      );
    }, 300);
  };

  const handleConnected = () => {
    fetchRooms(); // 끊긴 동안 바뀐 안읽음 수 갱신

    // 새 메시지가 도착해 마지막 id가 바뀌기 전에 기준점을 기록
    missedAfterId.current ??=
      getLastServerMessage(messagesRef.current)?.id ?? null;
    syncMissedMessages(3);
  };

  // === WebSocket 초기화 ===
  useEffect(() => {
    if (!isLoggedIn || !userId || stompInitialized.current) {
      return;
    }
    stompInitialized.current = true;

    // 1회만 WebSocket 연결
    const handleSummary = (summary) => {
      pendingRoomFetches.current.forEach((received) => received.push(summary));
      setRooms((prev) => applySummary(prev, summary));

      // 상대방이 만들었거나 초대한 방이라 아직 목록에 없다
      if (!roomsRef.current.some((r) => r.roomUuid === summary.roomUuid)) {
        fetchRooms();
      }
    };
    initializeWebSocket(userId, handleSummary, handleConnected);

    return () => {
      handleLogoutCleanup(); // 다음 사용자에게 이전 대화가 남지 않도록 초기화
      stompInitialized.current = false;
    };
  }, [isLoggedIn, userId]);

  // === 오픈채팅 검색 ===
  const fetchOpenRooms = async (keyword) => {
    const res = await chatApi.openRoomList(keyword);
    if (res.success) {
      setOpenRooms(res.data);
    }
  };

  // 방을 만들거나 초대하면 이름, 인원, 종류가 바뀌므로 목록에서 최신 정보를 찾아 함께 돌려준다.
  const refreshRoom = async (roomUuid) =>
    (await fetchRooms()).find((r) => r.roomUuid === roomUuid);

  // === 방 생성 ===
  const createRoom = async (payload) => {
    const res = await chatApi.createRoom(payload);
    if (!res.success) {
      return res;
    }
    return { ...res, room: await refreshRoom(res.data.roomUuid) };
  };

  // === 오픈채팅 참여 ===
  const joinOpenRoom = async (roomUuid) => {
    const res = await chatApi.joinOpenRoom(roomUuid);
    if (res.success) {
      await fetchRooms();
    }
    return res;
  };

  // === 유저 초대 ===
  const inviteUsers = async (roomUuid, userIds) => {
    const res = await chatApi.inviteUsers(roomUuid, userIds);
    if (!res.success) {
      return res;
    }
    return { ...res, room: await refreshRoom(roomUuid) };
  };

  // === 방 선택 ===
  const selectRoom = async (room) => {
    if (!room?.roomUuid) {
      return;
    }
    if (currentRoom?.roomUuid === room.roomUuid) {
      return;
    }

    // 서버에 입장 요청
    const joinRes = await chatApi.joinRoom(room.roomUuid);
    if (!joinRes.success) {
      console.error('[ChatContext] 방 입장 실패: ', joinRes.message);
      return;
    }

    const { lastReadMessageId } = joinRes.data || {};

    // 기존 구독 해제
    if (currentRoom?.roomUuid) {
      unsubscribeFromRoom(currentRoom.roomUuid);
    }

    setCurrentRoom((prev) => ({
      ...room,
      lastReadMessageId: lastReadMessageId ?? room.lastReadMessageId ?? null,
    }));
    activeRoomUuid.current = room.roomUuid;
    activeUnsentKey.current = unsentKey(userId, room.roomUuid);
    missedAfterId.current = null;
    const unsent = loadUnsentMessages(activeUnsentKey.current);
    setMessages(unsent);

    // 새 구독 등록
    subscribeToRoom(room.roomUuid, (event) => {
      switch (event.type) {
        case 'MESSAGE': {
          const msg = event.body;
          setMessages((prev) => mergeServerMessages(prev, [msg], userId));
          break;
        }

        case 'READ_UPDATE': {
          const { previousMessageId, messageId, readerId } = event.body;
          const isMe = readerId === userId;
          if (isMe) {
            setCurrentRoom((prev) =>
              prev && prev.roomUuid === room.roomUuid
                ? { ...prev, lastReadMessageId: messageId }
                : prev
            );
          }
          // 다른 사람이 처음 읽었으면 화면의 안 읽은 수에 그 사람이 포함됐는지 알 수 없고(방금 초대된 경우 등),
          // 메시지를 조회하는 중이면 이 읽음이 결과에 반영됐는지 알 수 없어 다시 조회한다
          if (
            (previousMessageId === null && !isMe) ||
            countRefresh.current.pending ||
            !getLastServerMessage(messagesRef.current)
          ) {
            refreshUnreadCounts();
            break;
          }
          setMessages((prev) =>
            applyRead(prev, {
              previousMessageId: previousMessageId ?? 0,
              messageId,
              readerId,
            })
          );
          break;
        }

        default:
          console.debug('[ChatContext] Unhandled event:', event);
      }
    });

    // 복원한 메시지 중 실제로는 저장된 것이 있는지 확인
    if (unsent.some((m) => m.sent)) {
      syncMissedMessages();
    }
  };

  // === 메시지 전송 ===
  const setMessageStatus = (localId, status) =>
    setMessages((prev) =>
      prev.map((m) => (m.id === localId ? { ...m, status } : m))
    );

  const isSending = (localId) =>
    messagesRef.current.some((m) => m.id === localId && m.status === 'sending');

  // 로컬 메시지를 목록 맨 아래에 추가하고 전송
  const transmit = (draft) => {
    const { roomUuid, messageType, content, mediaIds } = draft;
    const localId = `local-${Date.now()}-${localSeq.current++}`;
    const sent = sendMessage({
      roomUuid,
      messageType,
      content: content || null,
      mediaIds,
    });

    setMessages((prev) => [
      ...prev,
      {
        ...draft,
        id: localId,
        timestamp: new Date().toISOString(),
        status: sent ? 'sending' : 'failed',
        sent,
        afterId: Number(
          getLastServerMessage(prev)?.id ?? currentRoom?.lastReadMessageId ?? 0
        ),
      },
    ]);

    if (!sent) {
      return;
    }

    // 제한 시간 내에 저장본이 돌아오지 않으면 서버에서 확인 후 실패 처리
    setTimeout(async () => {
      if (!isSending(localId)) {
        return;
      }
      await syncMissedMessages();
      if (isSending(localId)) {
        setMessageStatus(localId, 'failed');
      }
    }, SEND_TIMEOUT_MS);
  };

  const sendChatMessage = ({ content, messageType, mediaIds, files }) => {
    if (!currentRoom?.roomUuid) {
      return;
    }
    transmit({
      roomUuid: currentRoom.roomUuid,
      senderId: userId,
      senderName: nickname || userName || '나',
      messageType,
      content,
      mediaIds: mediaIds || [],
      files: files?.length
        ? files
        : (mediaIds || []).map((id) => ({
            mediaId: id,
            fileUrl: null,
            fileName: null,
            contentType: null,
            fileSize: null,
          })),
      unReadUserCount: null,
    });
  };

  // === 실패한 메시지 재전송 / 삭제 ===
  const retryMessage = async (localId) => {
    const findFailed = () =>
      messagesRef.current.find(
        (m) => m.id === localId && m.status === 'failed'
      );

    // 응답만 못 받고 실제로는 저장됐을 수 있으므로 먼저 확인 (중복 전송 방지)
    if (findFailed()?.sent) {
      await syncMissedMessages();
    }

    const message = findFailed();
    if (!message) {
      return;
    }
    setMessages((prev) => prev.filter((m) => m.id !== localId));
    transmit(message);
  };

  const discardMessage = (localId) => {
    revokePreview(messagesRef.current.find((m) => m.id === localId));
    setMessages((prev) => prev.filter((m) => m.id !== localId));
  };

  // === 로그아웃 처리 ===
  const handleLogoutCleanup = () => {
    disconnectWebSocket();
    setCurrentRoom(null);
    activeRoomUuid.current = null;
    activeUnsentKey.current = null; // 보관된 메시지는 지우지 않도록 먼저 해제
    setMessages([]);
    missedAfterId.current = null;
  };

  return (
    <ChatContext.Provider
      value={{
        rooms,
        roomsLoaded,
        directRooms,
        groupRooms,
        joinedOpenRooms,
        openRooms,
        currentRoom,
        messages,
        setMessages,
        fetchRooms,
        fetchOpenRooms,
        createRoom,
        joinOpenRoom,
        inviteUsers,
        selectRoom,
        setCurrentRoom,
        sendChatMessage,
        retryMessage,
        discardMessage,
        handleLogoutCleanup,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => useContext(ChatContext);
export default ChatContext;
