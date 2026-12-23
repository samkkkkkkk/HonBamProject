import { useState } from 'react';
import { useChat } from '@/util/ChatContext';
import ChatDialog from './ChatDialog';
import PeoplePicker from './PeoplePicker';

const InviteDialog = ({ room, onClose, onInvited }) => {
  const { inviteUsers } = useChat();
  const [picked, setPicked] = useState([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const submitHandler = async () => {
    if (sending || picked.length === 0) {
      return;
    }
    setSending(true);
    setError('');
    const res = await inviteUsers(
      room.roomUuid,
      picked.map((p) => p.userId)
    );
    setSending(false);
    if (res.success) {
      onInvited(res.room);
    } else {
      setError(res.message);
    }
  };

  return (
    <ChatDialog
      title="대화 상대 초대"
      onClose={onClose}
      onSubmit={submitHandler}
    >
      <PeoplePicker
        roomUuid={room.roomUuid}
        picked={picked}
        onChange={setPicked}
      />
      {picked.length > 0 && (
        <p className="chat-dialog__hint">
          {room.isDirect
            ? '초대하면 그룹 채팅으로 바뀌고, 새로 들어온 사람도 이전 대화를 볼 수 있습니다.'
            : '새로 들어온 사람도 이전 대화를 볼 수 있습니다.'}
        </p>
      )}
      <p className="chat-dialog__error" role="alert">
        {error}
      </p>
      <button
        type="submit"
        className="hb-button"
        disabled={sending || picked.length === 0}
      >
        {picked.length > 0
          ? `${picked.length}명 초대하기`
          : '초대할 사람을 골라 주세요'}
      </button>
    </ChatDialog>
  );
};

export default InviteDialog;
