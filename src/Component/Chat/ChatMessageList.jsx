import { chatApi } from '@/api/chat';
import { useChat } from '@/util/ChatContext';
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import ChatMessage from './ChatMessage';
import apiClient from '@/config/axiosConfig';
import { CHAT } from '@/config/host-config';
import {
  getLastReceivedMessage,
  getLastServerMessage,
  isLocalMessage,
  mergeServerMessages,
} from '@/util/chatMessages';

const BOTTOM_GAP = 40; // 맨 아래에서 이만큼 떨어져 있어도 맨 아래로 본다
const READ_INTERVAL_MS = 500; // 메시지가 연달아 와도 이 간격으로 묶어서 읽음 처리한다

const ChatMessageList = ({ room, currentUserId, isDirect }) => {
  const {
    messages,
    setMessages,
    setCurrentRoom,
    retryMessage,
    discardMessage,
  } = useChat();
  const roomUuid = room?.roomUuid;

  const [cursorId, setCursorId] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);

  const containerRef = useRef();
  const contentRef = useRef();
  const loaderRef = useRef();

  const stickToBottomRef = useRef(true); // 맨 아래를 보고 있는지
  const heightBeforeOlderRef = useRef(null); // 이전 메시지를 붙이기 직전의 높이
  const lastMessageIdRef = useRef(null);
  const isMarkingReadRef = useRef(false);

  // 비동기 콜백에서 최신 값을 보기 위한 ref
  const roomRef = useRef(room);
  const messagesRef = useRef(messages);
  roomRef.current = room;
  messagesRef.current = messages;

  // 맨 아래를 실제로 보고 있을 때만 읽음 처리한다
  const markAsRead = useCallback(async () => {
    const { roomUuid: targetUuid, lastReadMessageId } = roomRef.current;
    // 불러온 메시지가 모두 내 것이면, 그보다 앞에 안 읽은 메시지가 있을 수 있어 내 메시지까지 읽는다
    const target =
      getLastReceivedMessage(messagesRef.current, currentUserId) ??
      getLastServerMessage(messagesRef.current);
    const isVisible =
      document.visibilityState === 'visible' &&
      containerRef.current?.clientHeight > 0; // 좁은 화면에서 방 목록을 보는 중이면 0

    if (
      isMarkingReadRef.current ||
      !isVisible ||
      !stickToBottomRef.current ||
      !target ||
      target.roomUuid !== targetUuid ||
      Number(target.id) <= Number(lastReadMessageId ?? 0)
    ) {
      return;
    }

    isMarkingReadRef.current = true;
    let success = false;
    try {
      await apiClient.post(`${CHAT}/rooms/read`, null, {
        params: { roomUuid: targetUuid, messageId: target.id },
      });
      success = true;
      setCurrentRoom((prev) =>
        prev && prev.roomUuid === targetUuid
          ? { ...prev, lastReadMessageId: target.id }
          : prev
      );
    } catch (err) {
      console.error('읽음 처리 실패', err);
    }

    setTimeout(() => {
      isMarkingReadRef.current = false;
      // 처리하는 동안 새로 온 메시지가 있으면 이어서 처리한다
      if (success) {
        markAsRead();
      }
    }, READ_INTERVAL_MS);
  }, [currentUserId, setCurrentRoom]);

  const handleScroll = () => {
    const { scrollHeight, scrollTop, clientHeight } = containerRef.current;
    stickToBottomRef.current =
      scrollHeight - scrollTop - clientHeight < BOTTOM_GAP;
    markAsRead();
  };

  // 메시지가 바뀌면 화면에 그려지기 전에 스크롤 위치를 맞춘다
  useLayoutEffect(() => {
    const container = containerRef.current;
    const lastMessage = messages[messages.length - 1];

    // 실패한 내 메시지가 맨 아래 남아 있을 때는 새로 보낸 것으로 보지 않음
    const sentByMe =
      lastMessage &&
      lastMessage.id !== lastMessageIdRef.current &&
      String(lastMessage.senderId) === String(currentUserId);
    lastMessageIdRef.current = lastMessage?.id ?? null;

    if (heightBeforeOlderRef.current !== null) {
      // 이전 메시지가 위에 붙으면 보고 있던 메시지를 그 자리에 둔다
      container.scrollTop =
        container.scrollHeight - heightBeforeOlderRef.current;
      heightBeforeOlderRef.current = null;
    } else if (sentByMe || stickToBottomRef.current) {
      stickToBottomRef.current = true;
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, currentUserId]);

  // 방에 들어오거나 새 메시지가 왔을 때. 메시지가 적어 스크롤이 없는 방도 여기서 처리된다
  useEffect(() => {
    markAsRead();
  }, [messages, markAsRead]);

  // 사진이 늦게 뜨거나 창 크기가 바뀌어도 맨 아래를 유지하고, 화면에 다시 보이면 읽음 처리한다
  useEffect(() => {
    const container = containerRef.current;
    const observer = new ResizeObserver(() => {
      if (stickToBottomRef.current) {
        container.scrollTop = container.scrollHeight;
      }
      markAsRead();
    });
    observer.observe(container);
    observer.observe(contentRef.current);
    document.addEventListener('visibilitychange', markAsRead);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', markAsRead);
    };
  }, [markAsRead]);

  // 읽음 처리로 room 객체만 바뀔 때는 다시 불러오지 않도록 roomUuid에만 의존
  useEffect(() => {
    if (!roomUuid) {
      return;
    }

    let cancelled = false;
    stickToBottomRef.current = true;
    heightBeforeOlderRef.current = null;

    setHasMore(true);
    setCursorId(null);

    (async () => {
      const res = await chatApi.getMessagesCursor(roomUuid, null, 30);
      if (cancelled || !res.success || res.data.length === 0) {
        return;
      }
      const sorted = [...res.data].reverse();
      const oldestId = sorted[0].id;
      // 로딩 중 도착한 메시지와 미확인 메시지는 유지하고, 커서보다 오래된 것은 제거
      setMessages((prev) =>
        mergeServerMessages(prev, sorted, currentUserId).filter(
          (m) => isLocalMessage(m) || Number(m.id) >= Number(oldestId)
        )
      );
      setCursorId(oldestId);
    })();

    return () => {
      cancelled = true;
    };
  }, [roomUuid, currentUserId, setMessages]);

  const loadOlderMessages = useCallback(async () => {
    if (isLoadingOlder || !hasMore || !cursorId) {
      return;
    }

    setIsLoadingOlder(true);

    try {
      const res = await chatApi.getMessagesCursor(roomUuid, cursorId, 30);
      if (roomRef.current?.roomUuid !== roomUuid || !containerRef.current) {
        return; // 조회 중 방이 바뀌거나 화면을 떠남
      }
      if (res.success && res.data.length > 0) {
        const newMsgs = [...res.data].reverse();

        heightBeforeOlderRef.current = containerRef.current.scrollHeight;
        setMessages((prev) =>
          mergeServerMessages(prev, newMsgs, currentUserId)
        );

        setCursorId(newMsgs[0].id);
      } else {
        setHasMore(false);
      }
    } finally {
      setIsLoadingOlder(false);
    }
  }, [cursorId, hasMore, isLoadingOlder, roomUuid, currentUserId, setMessages]);

  useEffect(() => {
    const loader = loaderRef.current;
    if (!loader || !hasMore) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          loadOlderMessages();
        }
      },
      { root: containerRef.current, threshold: 0.5 }
    );

    observer.observe(loader);
    return () => observer.disconnect();
  }, [loadOlderMessages, hasMore]);

  return (
    <div ref={containerRef} className="chat-messages" onScroll={handleScroll}>
      <div ref={contentRef}>
        <div ref={loaderRef} style={{ height: '1px' }}></div>

        {messages.map((msg) => (
          <div
            key={msg.id}
            data-message-id={msg.id}
            data-sender-id={msg.senderId}
            className="chat-message-item"
          >
            <ChatMessage
              message={msg}
              currentUserId={currentUserId}
              isDirect={isDirect}
              onRetry={retryMessage}
              onDiscard={discardMessage}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export default ChatMessageList;
