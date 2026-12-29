import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { getErrorMessage } from '@/util/errorMessage';
import UserContext from '@/util/UserContext';
import Avatar from './Avatar';
import CommentForm from './CommentForm';
import { formatDate } from './formatDate';
import styles from './Comments.module.css';

/** 댓글 하나와 그 답글. 답글에는 다시 답글을 달 수 없다. */
const CommentItem = ({ comment, onAdd, onEdit, onRemove }) => {
  const { id: userId } = useContext(UserContext);
  const [openForm, setOpenForm] = useState(null); // null | reply | edit
  const [isDeleting, setIsDeleting] = useState(false);
  const {
    id,
    parentId,
    authorId,
    authorNickname,
    authorProfileUrl,
    content,
    createdAt,
    children,
  } = comment;
  const closeForm = () => setOpenForm(null);

  const handleDelete = async () => {
    const message =
      children.length > 0
        ? '댓글을 삭제할까요? 답글도 함께 사라집니다.'
        : '댓글을 삭제할까요?';
    if (!window.confirm(message)) {
      return;
    }
    setIsDeleting(true);
    try {
      await onRemove(id);
    } catch (err) {
      console.error('댓글 삭제 실패:', err);
      alert(getErrorMessage(err, '댓글을 삭제하지 못했습니다.'));
      setIsDeleting(false);
    }
  };

  return (
    <li>
      <article className={styles.comment}>
        <Avatar url={authorProfileUrl} nickname={authorNickname} />
        <div className={styles.body}>
          <header className={styles.header}>
            <Link className={styles.author} to={`/sns/profile/${authorId}`}>
              {authorNickname}
            </Link>
            <time className={styles.date} dateTime={createdAt}>
              {formatDate(createdAt)}
            </time>
          </header>

          {openForm === 'edit' ? (
            <CommentForm
              label="댓글 수정"
              submitText="저장"
              initialContent={content}
              onSubmit={async (edited) => {
                await onEdit(id, edited);
                closeForm();
              }}
              onCancel={closeForm}
            />
          ) : (
            <>
              <p className={styles.content}>{content}</p>
              <div className={styles.actions}>
                {parentId === null && (
                  <button type="button" onClick={() => setOpenForm('reply')}>
                    답글
                  </button>
                )}
                {userId && userId === authorId && (
                  <>
                    <button type="button" onClick={() => setOpenForm('edit')}>
                      수정
                    </button>
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={handleDelete}
                    >
                      삭제
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </article>

      {(children.length > 0 || openForm === 'reply') && (
        <div className={styles.replies}>
          {children.length > 0 && (
            <ul className={styles.list} aria-label="답글">
              {children.map((reply) => (
                <CommentItem
                  key={reply.id}
                  comment={reply}
                  onEdit={onEdit}
                  onRemove={onRemove}
                />
              ))}
            </ul>
          )}
          {openForm === 'reply' && (
            <CommentForm
              label={`${authorNickname} 님에게 답글 쓰기`}
              submitText="답글 남기기"
              onSubmit={async (reply) => {
                await onAdd(reply, id);
                closeForm();
              }}
              onCancel={closeForm}
            />
          )}
        </div>
      )}
    </li>
  );
};

export default CommentItem;
