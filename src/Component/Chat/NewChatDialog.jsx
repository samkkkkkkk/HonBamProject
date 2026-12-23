import { useState } from 'react';
import { useChat } from '@/util/ChatContext';
import ChatDialog from './ChatDialog';
import PeoplePicker from './PeoplePicker';

const getSubmitLabel = (isOpen, count) => {
  if (isOpen) {
    return '오픈 채팅방 만들기';
  }
  if (count === 0) {
    return '대화할 사람을 골라 주세요';
  }
  return count === 1 ? '1:1 채팅 시작하기' : '그룹 채팅 만들기';
};

const NewChatDialog = ({ onClose, onCreated }) => {
  const { createRoom } = useChat();
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');
  const [allowJoinAll, setAllowJoinAll] = useState(true);
  const [picked, setPicked] = useState([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  // 1:1 채팅은 상대방 닉네임이 방 이름이 된다
  const hasName = isOpen || picked.length > 1;
  const canSubmit = isOpen ? Boolean(name.trim()) : picked.length > 0;

  const submitHandler = async () => {
    if (sending || !canSubmit) {
      return;
    }
    setSending(true);
    setError('');
    const res = await createRoom({
      name: hasName ? name.trim() : '',
      isOpen,
      allowJoinAll: isOpen && allowJoinAll,
      participantIds: picked.map((p) => p.userId),
    });
    setSending(false);
    if (res.success) {
      onCreated(res.room);
    } else {
      setError(res.message);
    }
  };

  return (
    <ChatDialog title="새 채팅방" onClose={onClose} onSubmit={submitHandler}>
      <div className="chat-segment" role="group" aria-label="채팅방 종류">
        <button
          type="button"
          aria-pressed={!isOpen}
          onClick={() => setIsOpen(false)}
        >
          일반 채팅
        </button>
        <button
          type="button"
          aria-pressed={isOpen}
          onClick={() => setIsOpen(true)}
        >
          오픈 채팅
        </button>
      </div>
      {hasName && (
        <div className="chat-dialog__field">
          <label htmlFor="chat-room-name">
            {isOpen ? '방 이름' : '방 이름 (선택)'}
          </label>
          <input
            id="chat-room-name"
            className="chat-dialog__input"
            maxLength={50}
            autoComplete="off"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
      )}
      {isOpen && (
        <label className="chat-dialog__check">
          <input
            type="checkbox"
            checked={allowJoinAll}
            onChange={(e) => setAllowJoinAll(e.target.checked)}
          />
          초대 없이 누구나 들어올 수 있게 하기
        </label>
      )}
      <PeoplePicker picked={picked} onChange={setPicked} />
      <p className="chat-dialog__error" role="alert">
        {error}
      </p>
      <button
        type="submit"
        className="hb-button"
        disabled={sending || !canSubmit}
      >
        {getSubmitLabel(isOpen, picked.length)}
      </button>
    </ChatDialog>
  );
};

export default NewChatDialog;
