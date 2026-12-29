import { useState } from 'react';
import { getErrorMessage } from '@/util/errorMessage';
import styles from './Comments.module.css';

/**
 * 댓글 쓰기, 답글 쓰기, 수정에 함께 쓰는 입력창
 * @param {(content: string) => Promise<void>} onSubmit
 * @param {() => void} [onCancel] 있으면 취소 버튼을 보여 준다
 */
const CommentForm = ({
  label,
  submitText,
  initialContent = '',
  onSubmit,
  onCancel,
}) => {
  const [content, setContent] = useState(initialContent);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onSubmit(content.trim());
      setContent('');
    } catch (err) {
      console.error('댓글 저장 실패:', err);
      alert(getErrorMessage(err, '댓글을 저장하지 못했습니다.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder={label}
        aria-label={label}
        rows={2}
        maxLength={20000}
        autoFocus={Boolean(onCancel)}
      />
      <div className={styles.formActions}>
        {onCancel && (
          <button
            type="button"
            className="hb-button hb-button--line hb-button--small"
            onClick={onCancel}
          >
            취소
          </button>
        )}
        <button
          type="submit"
          className="hb-button hb-button--small"
          disabled={isSubmitting || !content.trim()}
        >
          {isSubmitting ? '저장 중' : submitText}
        </button>
      </div>
    </form>
  );
};

export default CommentForm;
