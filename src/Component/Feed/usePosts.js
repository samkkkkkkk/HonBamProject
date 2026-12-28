import { useCallback, useEffect, useRef, useState } from 'react';

const PAGE_SIZE = 10;

/**
 * 글 목록을 불러오고 '더 보기'로 이어서 불러온다.
 * @param {(page: number, size: number) => Promise<object[]>} fetchPage 바뀌면 처음부터 다시 불러온다
 */
export const usePosts = (fetchPage) => {
  const [posts, setPosts] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | done | failed
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const requestSeq = useRef(0); // 정렬을 빠르게 바꿔도 마지막 요청의 결과만 보여 준다
  const nextPage = useRef(0);
  const removedCount = useRef(0);

  const reload = useCallback(async () => {
    requestSeq.current += 1;
    const seq = requestSeq.current;
    setPosts([]);
    setStatus('loading');
    setHasMore(false);
    setIsLoadingMore(false);

    try {
      const loaded = await fetchPage(0, PAGE_SIZE);
      if (seq !== requestSeq.current) {
        return;
      }
      nextPage.current = 1;
      removedCount.current = 0;
      setPosts(loaded);
      setHasMore(loaded.length === PAGE_SIZE);
      setStatus('done');
    } catch (err) {
      console.error('글 목록 로드 실패:', err);
      if (seq === requestSeq.current) {
        setStatus('failed');
      }
    }
  }, [fetchPage]);

  useEffect(() => {
    reload();
    return () => {
      requestSeq.current += 1;
    };
  }, [reload]);

  const loadMore = async () => {
    const seq = requestSeq.current;
    // 글을 삭제하면 뒤의 글이 앞 페이지로 당겨지므로, 그만큼 앞 페이지부터 다시 조회한다
    const page = Math.max(
      0,
      nextPage.current - Math.ceil(removedCount.current / PAGE_SIZE)
    );
    setIsLoadingMore(true);

    try {
      const loaded = await fetchPage(page, PAGE_SIZE);
      if (seq !== requestSeq.current) {
        return;
      }
      nextPage.current = page + 1;
      removedCount.current = 0;
      // 그 사이 새 글이 올라오면 이미 보여 준 글이 다시 올 수 있다
      setPosts((prev) => {
        const shown = new Set(prev.map((p) => p.postId));
        return [...prev, ...loaded.filter((p) => !shown.has(p.postId))];
      });
      setHasMore(loaded.length === PAGE_SIZE);
    } catch (err) {
      console.error('글 더 보기 실패:', err);
      if (seq === requestSeq.current) {
        alert('글을 더 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.');
      }
    } finally {
      if (seq === requestSeq.current) {
        setIsLoadingMore(false);
      }
    }
  };

  const updatePost = (postId, changes) =>
    setPosts((prev) =>
      prev.map((p) => (p.postId === postId ? { ...p, ...changes } : p))
    );

  const removePost = (postId) => {
    removedCount.current += 1;
    setPosts((prev) => prev.filter((p) => p.postId !== postId));
  };

  return {
    posts,
    status,
    hasMore,
    isLoadingMore,
    reload,
    loadMore,
    updatePost,
    removePost,
  };
};
