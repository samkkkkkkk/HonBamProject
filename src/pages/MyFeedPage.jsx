import { Link } from 'react-router-dom';
import { postApi } from '@/api/post';
import PostList from '@/Component/Feed/PostList';
import { usePosts } from '@/Component/Feed/usePosts';

const MyFeedPage = () => {
  const feed = usePosts(postApi.getMyFeed);

  return (
    <PostList
      feed={feed}
      empty={
        <>
          <p>아직 올린 글이 없습니다.</p>
          <Link
            className="hb-button hb-button--line hb-button--small"
            to="/feed"
          >
            글쓰기
          </Link>
        </>
      }
    />
  );
};

export default MyFeedPage;
