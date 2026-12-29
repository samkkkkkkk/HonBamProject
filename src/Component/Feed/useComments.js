import { useCallback, useEffect, useRef, useState } from 'react';
import { commentApi } from '@/api/comment';

/**
 * 댓글 목록을 불러온다. 쓰거나 지운 뒤에는 다시 불러와, 그 사이 다른 사람이 쓴 댓글과 개수도 맞춘다.
 */
export const useComments = (postId) => {
  const [comments, setComments] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | done | failed
  const requestSeq = useRef(0); // 마지막 요청의 결과만 보여 준다

  const reload = useCallback(async () => {
    requestSeq.current += 1;
    const seq = requestSeq.current;
    try {
      const loaded = await commentApi.getComments(postId);
      if (seq === requestSeq.current) {
        setComments(loaded);
        setStatus('done');
      }
    } catch (err) {
      console.error('댓글 로드 실패:', err);
      if (seq === requestSeq.current) {
        setStatus('failed');
      }
    }
  }, [postId]);

  useEffect(() => {
    reload();
  }, [reload]);

  return {
    comments,
    status,
    total: comments.reduce((sum, c) => sum + 1 + c.children.length, 0),
    reload,
    add: async (content, parentId) => {
      await commentApi.createComment(postId, content, parentId);
      await reload();
    },
    edit: async (commentId, content) => {
      await commentApi.updateComment(postId, commentId, content);
      await reload();
    },
    remove: async (commentId) => {
      await commentApi.deleteComment(postId, commentId);
      await reload();
    },
  };
};
