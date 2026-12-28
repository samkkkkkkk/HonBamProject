import { Link, useNavigate } from 'react-router-dom';
import { postApi } from '@/api/post';
import PostCreate from '@/Component/Feed/PostCreate';
import PostList from '@/Component/Feed/PostList';
import { usePosts } from '@/Component/Feed/usePosts';

const FeedPage = () => {
  const navigate = useNavigate();
  const feed = usePosts(postApi.getFeed);

  return (
    <>
      {/* 피드에는 팔로우한 사람의 글만 나오므로, 올린 글이 보이는 '내 글'로 이동한다 */}
      <PostCreate onCreated={() => navigate('/feed?tab=my')} />
      <PostList
        feed={feed}
        empty={
          <>
            <p>팔로우한 사람의 글이 여기에 모입니다.</p>
            <Link
              className="hb-button hb-button--line hb-button--small"
              to="/feed?tab=explore"
            >
              탐색에서 둘러보기
            </Link>
          </>
        }
      />
    </>
  );
};

export default FeedPage;
