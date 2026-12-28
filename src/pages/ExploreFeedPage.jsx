import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { postApi } from '@/api/post';
import PostList from '@/Component/Feed/PostList';
import { usePosts } from '@/Component/Feed/usePosts';
import styles from './FeedPage.module.css';

// 서버가 받는 정렬 값. 다른 값을 보내면 인기순으로 조회된다.
const SORTS = { popular: '인기순', recent: '최신순' };

const ExploreFeedPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get('sort');
  const sort = Object.hasOwn(SORTS, requested) ? requested : 'popular';

  const fetchPage = useCallback(
    (page, size) => postApi.getExplore(sort, page, size),
    [sort]
  );
  const feed = usePosts(fetchPage);

  return (
    <>
      <div className={styles.sorts} role="group" aria-label="정렬">
        {Object.entries(SORTS).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === sort}
            onClick={() =>
              setSearchParams({ tab: 'explore', sort: key }, { replace: true })
            }
          >
            {label}
          </button>
        ))}
      </div>
      <PostList feed={feed} empty={<p>아직 올라온 글이 없습니다.</p>} />
    </>
  );
};

export default ExploreFeedPage;
