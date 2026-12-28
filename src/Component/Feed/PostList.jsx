import PostCard from './PostCard';
import styles from './PostList.module.css';

/**
 * @param {object} feed usePosts의 반환값
 * @param {React.ReactNode} empty 글이 없을 때 보여 줄 안내
 */
const PostList = ({ feed, empty }) => {
  const { posts, status, hasMore, isLoadingMore } = feed;

  if (status === 'loading') {
    return <p className={styles.message}>불러오는 중입니다.</p>;
  }
  if (status === 'failed') {
    return (
      <div className={styles.message}>
        <p>글을 불러오지 못했습니다. 로그인했는지 확인해 주세요.</p>
        <button
          type="button"
          className="hb-button hb-button--line hb-button--small"
          onClick={feed.reload}
        >
          다시 시도
        </button>
      </div>
    );
  }
  if (posts.length === 0 && !hasMore) {
    return <div className={styles.message}>{empty}</div>;
  }

  return (
    <div className={styles.list}>
      {posts.map((post) => (
        <PostCard
          key={post.postId}
          post={post}
          onUpdate={feed.updatePost}
          onRemove={feed.removePost}
        />
      ))}
      {hasMore && (
        <button
          type="button"
          className="hb-button hb-button--line"
          disabled={isLoadingMore}
          onClick={feed.loadMore}
        >
          {isLoadingMore ? '불러오는 중' : '더 보기'}
        </button>
      )}
    </div>
  );
};

export default PostList;
