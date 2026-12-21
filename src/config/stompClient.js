import SockJS from 'sockjs-client';
import { Client } from '@stomp/stompjs';
import apiClient from './axiosConfig';

let stompClient = null;
const roomSubscriptions = new Map(); // roomUuid -> { subs, onEventReceived }
const lastSummaryMap = new Map(); // 최근 unReadCount 캐시

/**
 * WebSocket 초기화 (앱 전체에서 1회만 실행)
 * @param {string} userId - 로그인 사용자 ID
 * @param {function} onSummaryUpdate - 방 요약 정보 변경 콜백
 * @param {function} onConnected - (재)연결 및 구독 복구 직후 콜백
 */
export const initializeWebSocket = (userId, onSummaryUpdate, onConnected) => {
  if (stompClient?.active) {
    console.log('[STOMP] WebSocket already active.');
    return;
  }

  const client = new Client({
    // 재연결 시 닫힌 소켓을 재사용하지 않도록 매번 새로 생성
    webSocketFactory: () => new SockJS('/ws-chat'),
    reconnectDelay: 10000, // 안정성 향상
    debug: (str) => console.log('[STOMP]', str),
  });
  stompClient = client;

  // 티켓은 1회용이므로 (재)연결할 때마다 새로 발급
  client.beforeConnect = async () => {
    try {
      const res = await apiClient.post('/api/ws-ticket');
      client.connectHeaders = { ticket: res.data.ticket };
    } catch (error) {
      // 여기서 throw하면 재연결이 중단되므로, 연결 실패 후 다음 주기에 재시도
      console.error('[STOMP] WebSocket ticket 발급 실패:', error);
      client.connectHeaders = {};
    }
  };

  client.onConnect = () => {
    console.log('[STOMP] WebSocket 연결 성공');
    lastSummaryMap.clear(); // 끊긴 동안 값이 바뀌었을 수 있으므로 초기화

    // 사용자별 summary 토픽 (1회만)
    client.subscribe(`/topic/chat.summary.${userId}`, (msg) => {
      const payload = JSON.parse(msg.body);
      if (payload.type === 'ROOM_SUMMARY_UPDATE') {
        const { roomUuid, unReadCount } = payload.body;

        //  동일 값이면 무시 → 무한 루프 방지 핵심
        const prevCount = lastSummaryMap.get(roomUuid);
        if (prevCount === unReadCount) {
          return;
        }
        lastSummaryMap.set(roomUuid, unReadCount);

        console.log('[STOMP] ROOM_SUMMARY_UPDATE:', payload.body);
        onSummaryUpdate?.(payload.body);
      }
    });

    // 재연결 시 보고 있던 채팅방 구독 복구
    roomSubscriptions.forEach((entry, roomUuid) => {
      entry.subs = openRoomSubscriptions(roomUuid, entry.onEventReceived);
    });

    onConnected?.();
  };

  client.onStompError = (frame) => {
    console.error('[STOMP ERROR]', frame);
  };

  client.onDisconnect = () => {
    console.log('[STOMP] 연결 종료');
  };

  client.activate();
};

const openRoomSubscriptions = (roomUuid, onEventReceived) => {
  const handler = (msg) => onEventReceived(JSON.parse(msg.body));
  return [
    stompClient.subscribe(`/topic/chat.room.${roomUuid}`, handler), // 메시지
    stompClient.subscribe(`/topic/chat.room.${roomUuid}.read`, handler), // 읽음
  ];
};

/**
 * 특정 채팅방 이벤트 구독
 * @param {string} roomUuid - 채팅방 UUID
 * @param {function} onEventReceived - 메시지/읽음 이벤트 콜백
 */
export const subscribeToRoom = (roomUuid, onEventReceived) => {
  unsubscribeFromRoom(roomUuid); // 중복 구독 방지

  const entry = { subs: [], onEventReceived };
  roomSubscriptions.set(roomUuid, entry);

  if (!stompClient?.connected) {
    console.warn('[STOMP] 연결 전 - 연결되면 구독합니다.');
    return;
  }
  entry.subs = openRoomSubscriptions(roomUuid, onEventReceived);
  console.log(`[STOMP] Subscribed to room ${roomUuid}`);
};

/**
 * 특정 채팅방 구독 해제
 * @param {string} roomUuid - 채팅방 UUID
 */
export const unsubscribeFromRoom = (roomUuid) => {
  if (!roomSubscriptions.has(roomUuid)) {
    return;
  }

  // 연결이 끊긴 상태면 서버 측 구독은 이미 사라졌으므로 목록에서만 제거
  if (stompClient?.connected) {
    roomSubscriptions.get(roomUuid).subs.forEach((s) => s.unsubscribe());
  }
  roomSubscriptions.delete(roomUuid);
  console.log(`[STOMP] Unsubscribed from room ${roomUuid}`);
};

/**
 * 메시지 전송
 * @param {object} payload - { roomUuid, messageType, content, mediaIds }
 * @returns {boolean} 소켓으로 내보냈는지 여부 (서버 저장 여부는 아님)
 */
export const sendMessage = (payload) => {
  if (!stompClient || !stompClient.connected) {
    console.warn('[STOMP] 메시지 전송 실패 - 연결 안됨');
    return false;
  }

  stompClient.publish({
    destination: '/app/chat/send',
    body: JSON.stringify(payload),
  });
  return true;
};

/**
 * WebSocket 완전 종료
 */
export const disconnectWebSocket = () => {
  if (stompClient) {
    stompClient.deactivate();
    stompClient = null;
    roomSubscriptions.clear();
    lastSummaryMap.clear(); // 캐시도 초기화
    console.log('[STOMP] WebSocket 완전 종료');
  }
};
