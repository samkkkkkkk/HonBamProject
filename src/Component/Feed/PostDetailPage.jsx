import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { postApi } from '@/api/post';
import PostCard from '@/Component/Feed/PostCard';
import NotFoundPage from '@/pages/NotFoundPage';
import styles from '@/pages/FeedPage.module.css';

const PostDetailPage = () => {
  const { postId } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | done | notFound | failed

  useEffect(() => {
    // 숫자가 아니면 /feed/my 같은 다른 API가 호출될 수 있다
    if (!/^\d+$/.test(postId)) {
      setStatus('notFound');
      return undefined;
    }

    let ignore = false; // 응답이 오기 전에 다른 글로 이동하면 무시한다
    setStatus('loading');
    postApi
      .getPost(postId)
      .then((loaded) => {
        if (!ignore) {
          setPost(loaded);
          setStatus('done');
        }
      })
      .catch((err) => {
        console.error('게시글 로드 실패:', err);
        if (!ignore) {
          // 400은 글 번호로 쓸 수 없는 큰 숫자
          setStatus(
            [400, 404].includes(err.response?.status) ? 'notFound' : 'failed'
          );
        }
      });
    return () => {
      ignore = true;
    };
  }, [postId]);

  if (status === 'loading') {
    return <p className={styles.loading}>불러오는 중입니다.</p>;
  }
  if (status === 'notFound') {
    return (
      <NotFoundPage
        title="게시글을 찾을 수 없습니다"
        message="삭제되었거나 주소가 잘못된 게시글입니다."
      />
    );
  }
  if (status === 'failed') {
    return (
      <NotFoundPage
        title="게시글을 불러오지 못했습니다"
        message="로그인했는지 확인하고 잠시 후 다시 시도해 주세요."
      />
    );
  }

  return (
    <main className={styles.container}>
      <PostCard
        post={post}
        onUpdate={(_, changes) => setPost((prev) => ({ ...prev, ...changes }))}
        onRemove={() => navigate('/feed?tab=my', { replace: true })}
      />
    </main>
  );
};

export default PostDetailPage;
