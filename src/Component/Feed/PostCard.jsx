import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaCommentDots, FaHeart, FaRegHeart } from 'react-icons/fa';
import { likeApi } from '@/api/like';
import { postApi } from '@/api/post';
import { getErrorMessage } from '@/util/errorMessage';
import UserContext from '@/util/UserContext';
import Avatar from './Avatar';
import styles from './PostCard.module.css';

const formatDate = (value) =>
  new Date(value).toLocaleString('ko-KR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

/**
 * @param {(postId: number, changes: object) => void} onUpdate 좋아요가 바뀌었을 때
 * @param {(postId: number) => void} onRemove 삭제했을 때
 */
const PostCard = ({ post, onUpdate, onRemove }) => {
  const { id: userId } = useContext(UserContext);
  const [isBusy, setIsBusy] = useState(false);
  const {
    postId,
    authorId,
    authorProfileUrl,
    authorNickname,
    content,
    medias = [],
    likeCount,
    commentCount,
    liked,
    createdAt,
  } = post;

  const handleLike = async () => {
    setIsBusy(true);
    try {
      onUpdate(postId, await likeApi.toggle({ postId, liked }));
    } catch (err) {
      console.error('좋아요 실패:', err);
      alert(getErrorMessage(err, '좋아요를 반영하지 못했습니다.'));
    } finally {
      setIsBusy(false);
    }
  };

  const handleDelete = async () => {
    if (
      !window.confirm('이 글을 삭제할까요? 댓글과 좋아요도 함께 사라집니다.')
    ) {
      return;
    }
    setIsBusy(true);
    try {
      await postApi.deletePost(postId);
      onRemove(postId);
    } catch (err) {
      console.error('글 삭제 실패:', err);
      alert(getErrorMessage(err, '글을 삭제하지 못했습니다.'));
      setIsBusy(false);
    }
  };

  return (
    <article className={styles.card}>
      <header className={styles.header}>
        <Link className={styles.author} to={`/sns/profile/${authorId}`}>
          <Avatar url={authorProfileUrl} nickname={authorNickname} />
          <strong>{authorNickname}</strong>
        </Link>
        <time className={styles.date} dateTime={createdAt}>
          {formatDate(createdAt)}
        </time>
      </header>

      <p className={styles.content}>{content}</p>

      {medias.length > 0 && (
        <div
          className={`${styles.images} ${medias.length > 1 ? styles.grid : ''}`}
        >
          {medias.map((media, i) => (
            <img
              key={media.mediaId}
              src={media.url}
              alt={`${authorNickname} 님이 올린 사진 ${i + 1}`}
              loading="lazy"
            />
          ))}
        </div>
      )}

      <footer className={styles.footer}>
        <button
          type="button"
          className={styles.like}
          aria-pressed={liked}
          aria-label={`좋아요 ${likeCount}개`}
          disabled={isBusy}
          onClick={handleLike}
        >
          {liked ? <FaHeart /> : <FaRegHeart />} {likeCount}
        </button>
        <span className={styles.comments} aria-label={`댓글 ${commentCount}개`}>
          <FaCommentDots /> {commentCount}
        </span>
        {userId && userId === authorId && (
          <button
            type="button"
            className={styles.delete}
            disabled={isBusy}
            onClick={handleDelete}
          >
            삭제
          </button>
        )}
      </footer>
    </article>
  );
};

export default PostCard;
