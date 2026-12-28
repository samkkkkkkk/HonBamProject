import { useContext, useState } from 'react';
import { useChat } from '@/util/ChatContext';
import ChatInput from '@/Component/Chat/ChatInput';
import ChatMessageList from '@/Component/Chat/ChatMessageList';
import InviteDialog from '@/Component/Chat/InviteDialog';
import UserContext from '@/util/UserContext';
import './ChatPage.css';

const ChatPage = ({ room, onBack, onInvited }) => {
  const { rooms, sendChatMessage } = useChat();
  const { id: userId } = useContext(UserContext);
  const [inviting, setInviting] = useState(false);

  // room은 방에 들어온 시점의 값이다. 초대하면 이름과 인원이 바뀌므로 목록의 최신 값을 보여 준다.
  const info = rooms.find((r) => r.roomUuid === room.roomUuid) ?? room;

  const invitedHandler = (updatedRoom) => {
    setInviting(false);
    onInvited(updatedRoom);
  };

  return (
    <div className="chat-page">
      <div className="chat-header">
        <button
          type="button"
          className="chat-header__back"
          aria-label="채팅방 목록으로"
          onClick={onBack}
        >
          ‹
        </button>
        <strong>{info.name}</strong>
        {info.participantCount > 0 && <span>{info.participantCount}명</span>}
        <button
          type="button"
          className="hb-button hb-button--line hb-button--small"
          onClick={() => setInviting(true)}
        >
          초대
        </button>
      </div>
      <ChatMessageList
        room={room}
        currentUserId={userId}
        isDirect={info.isDirect}
      />
      <ChatInput onSend={sendChatMessage} />

      {inviting && (
        <InviteDialog
          room={info}
          onClose={() => setInviting(false)}
          onInvited={invitedHandler}
        />
      )}
    </div>
  );
};

export default ChatPage;
