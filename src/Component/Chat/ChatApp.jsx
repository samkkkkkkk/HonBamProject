import { useState } from 'react';
import { useChat } from '@/util/ChatContext';
import ChatRoomList from './ChatRoomList';
import ChatPage from '@/pages/ChatPage';
import NewChatDialog from './NewChatDialog';
import './ChatApp.css';
import ChatTabs from './ChatTabs';

const getTab = (room) => {
  if (room.isOpen) {
    return 'open';
  }
  return room.isDirect ? 'direct' : 'group';
};

const ChatApp = () => {
  const { currentRoom, selectRoom } = useChat();
  const [creating, setCreating] = useState(false);
  const [activeTab, setActiveTab] = useState('direct');
  const [showList, setShowList] = useState(true); // 좁은 화면에서만 쓴다

  const openRoom = (room) => {
    setShowList(false);
    selectRoom(room);
  };

  const createdHandler = (room) => {
    setCreating(false);
    // 방은 만들어졌지만 목록을 불러오지 못했으면 room이 없다
    if (room) {
      setActiveTab(getTab(room));
      openRoom(room);
    }
  };

  return (
    <div className="chat-app-wrapper">
      <div
        className={`chat-app-container ${currentRoom && !showList ? 'is-room' : 'is-list'}`}
      >
        {/* 왼쪽 사이드바 */}
        <div className="chat-sidebar">
          <div className="sidebar-header">
            <h2>채팅</h2>
            <button
              type="button"
              className="hb-button hb-button--line hb-button--small"
              onClick={() => setCreating(true)}
            >
              새 채팅
            </button>
          </div>

          {/* 탭 영역 */}
          <ChatTabs activeTab={activeTab} onTabChange={setActiveTab} />
          <ChatRoomList type={activeTab} onSelectRoom={openRoom} />
        </div>

        {/* 오른쪽 채팅 메인 영역 */}
        <div className="chat-main">
          {currentRoom ? (
            <ChatPage
              room={currentRoom}
              onBack={() => setShowList(true)}
              onInvited={(room) => room && setActiveTab(getTab(room))}
            />
          ) : (
            <div className="chat-placeholder">채팅방을 선택하세요</div>
          )}
        </div>
      </div>

      {creating && (
        <NewChatDialog
          onClose={() => setCreating(false)}
          onCreated={createdHandler}
        />
      )}
    </div>
  );
};

export default ChatApp;
