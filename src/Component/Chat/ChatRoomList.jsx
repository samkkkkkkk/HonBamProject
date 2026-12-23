import { useEffect } from 'react';
import { useChat } from '@/util/ChatContext';
import './ChatRoomList.css';

const ChatRoomList = ({ type, onSelectRoom }) => {
  const {
    currentRoom,
    roomsLoaded,
    directRooms,
    groupRooms,
    joinedOpenRooms,
    fetchRooms,
  } = useChat();

  useEffect(() => {
    fetchRooms();
  }, []);

  const rooms = {
    direct: directRooms,
    group: groupRooms,
    open: joinedOpenRooms,
  }[type];

  if (rooms.length === 0) {
    return (
      roomsLoaded && (
        <p className="chat-rooms__empty">아직 참여한 채팅방이 없습니다.</p>
      )
    );
  }

  return (
    <div className="chat-rooms">
      {rooms.map((room) => (
        <button
          key={room.roomUuid}
          type="button"
          className="chat-rooms__item"
          aria-current={room.roomUuid === currentRoom?.roomUuid}
          onClick={() => onSelectRoom(room)}
        >
          <span className="chat-rooms__text">
            <strong>{room.name}</strong>
            <span>{room.lastMessage || '대화 없음'}</span>
          </span>
          {room.unReadCount > 0 && (
            <span className="chat-rooms__unread">{room.unReadCount}</span>
          )}
        </button>
      ))}
    </div>
  );
};

export default ChatRoomList;
