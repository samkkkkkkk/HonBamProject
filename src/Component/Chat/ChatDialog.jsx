import { useLayoutEffect, useRef } from 'react';
import './ChatDialog.scss';

// 채팅 화면의 팝업 틀. Esc, 바깥 클릭, 닫기 버튼으로 닫힌다.
const ChatDialog = ({ title, onClose, onSubmit, children }) => {
  const dialogRef = useRef(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    // 좁은 화면에서는 키보드가 목록을 가리므로 검색 칸을 자동으로 선택하지 않는다
    if (window.matchMedia('(min-width: 901px)').matches) {
      dialog.querySelector('input[type="search"]')?.focus();
    }
    // 화면에서 사라지기 전에 닫아야 포커스가 팝업을 연 버튼으로 돌아간다
    return () => dialog.close();
  }, []);

  const submitHandler = (e) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <dialog
      ref={dialogRef}
      className="chat-dialog"
      aria-labelledby="chat-dialog-title"
      onClose={onClose}
      onMouseDown={(e) => e.target === dialogRef.current && onClose()}
    >
      <form className="chat-dialog__body" onSubmit={submitHandler} noValidate>
        <div className="chat-dialog__top">
          <h2 id="chat-dialog-title">{title}</h2>
          <button
            type="button"
            className="chat-dialog__close"
            aria-label="닫기"
            onClick={onClose}
          >
            ×
          </button>
        </div>
        {children}
      </form>
    </dialog>
  );
};

export default ChatDialog;
