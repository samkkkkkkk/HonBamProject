import CommentForm from './CommentForm';
import CommentItem from './CommentItem';
import styles from './Comments.module.css';

/** @param {object} feed useComments의 반환값 */
const Comments = ({ feed }) => {
  const { comments, status, total } = feed;

  return (
    <section className={styles.section} aria-labelledby="comments-title">
      <h2 id="comments-title" className={styles.title}>
        댓글 {status === 'done' && total}
      </h2>
      <CommentForm
        label="댓글을 입력해 주세요"
        submitText="댓글 남기기"
        onSubmit={(content) => feed.add(content)}
      />

      {status === 'loading' && (
        <p className={styles.message}>불러오는 중입니다.</p>
      )}
      {status === 'failed' && (
        <div className={styles.message}>
          <p>댓글을 불러오지 못했습니다.</p>
          <button
            type="button"
            className="hb-button hb-button--line hb-button--small"
            onClick={feed.reload}
          >
            다시 시도
          </button>
        </div>
      )}
      {status === 'done' && comments.length === 0 && (
        <p className={styles.message}>첫 댓글을 남겨 보세요.</p>
      )}
      {status === 'done' && comments.length > 0 && (
        <ul className={styles.list}>
          {comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              onAdd={feed.add}
              onEdit={feed.edit}
              onRemove={feed.remove}
            />
          ))}
        </ul>
      )}
    </section>
  );
};

export default Comments;
