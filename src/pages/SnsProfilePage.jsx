import { useCallback, useContext, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { followApi } from '@/api/follow';
import { postApi } from '@/api/post';
import Avatar from '@/Component/Feed/Avatar';
import PostList from '@/Component/Feed/PostList';
import { usePosts } from '@/Component/Feed/usePosts';
import NotFoundPage from '@/pages/NotFoundPage';
import { getErrorMessage } from '@/util/errorMessage';
import UserContext from '@/util/UserContext';
import styles from './SnsProfilePage.module.css';

const SnsProfilePage = () => {
  const { authorId } = useParams();
  const { id: currentUserId } = useContext(UserContext);
  const [profile, setProfile] = useState(null);
  const [errorStatus, setErrorStatus] = useState(null); // 응답 코드. 응답이 없으면 0
  const [followLoading, setFollowLoading] = useState(false);

  const fetchPage = useCallback(
    (page, size) => postApi.getUserPosts(authorId, page, size),
    [authorId]
  );
  const feed = usePosts(fetchPage);

  useEffect(() => {
    let ignore = false; // 응답이 오기 전에 다른 프로필로 이동하면 무시한다
    setProfile(null);
    setErrorStatus(null);
    followApi
      .getFollowInfo(authorId)
      .then((loaded) => {
        if (!ignore) {
          setProfile(loaded);
        }
      })
      .catch((err) => {
        console.error('프로필 로드 실패:', err);
        if (!ignore) {
          setErrorStatus(err.response?.status ?? 0);
        }
      });
    return () => {
      ignore = true;
    };
  }, [authorId]);

  if (errorStatus !== null) {
    return errorStatus === 404 ? (
      <NotFoundPage
        title="사용자를 찾을 수 없습니다"
        message="탈퇴했거나 주소가 잘못된 사용자입니다."
      />
    ) : (
      <NotFoundPage
        title="프로필을 불러오지 못했습니다"
        message="로그인했는지 확인하고 잠시 후 다시 시도해 주세요."
      />
    );
  }
  if (!profile) {
    return <p className={styles.loading}>불러오는 중입니다.</p>;
  }

  const { nickname, profileImageUrl, following } = profile;
  const isOwner = currentUserId === profile.userId;

  const handleFollowToggle = async () => {
    setFollowLoading(true);
    try {
      const res = following
        ? await followApi.unfollow(authorId)
        : await followApi.follow(authorId);
      setProfile((prev) => ({
        ...prev,
        following: res.following,
        followerCount: res.followerCount,
      }));
    } catch (err) {
      console.error('팔로우 변경 실패:', err);
      alert(getErrorMessage(err, '팔로우를 변경하지 못했습니다.'));
    } finally {
      setFollowLoading(false);
    }
  };

  // 글을 지우면 위의 게시물 수도 함께 줄인다
  const removePost = (postId) => {
    feed.removePost(postId);
    setProfile((prev) => ({ ...prev, postCount: prev.postCount - 1 }));
  };

  return (
    <main className={styles.page}>
      <header className={styles.profile}>
        <Avatar url={profileImageUrl} nickname={nickname} large />
        <div className={styles.info}>
          <h1>{nickname}</h1>
          <dl className={styles.stats}>
            <div>
              <dt>게시물</dt>
              <dd>{profile.postCount}</dd>
            </div>
            <div>
              <dt>팔로워</dt>
              <dd>{profile.followerCount}</dd>
            </div>
            <div>
              <dt>팔로잉</dt>
              <dd>{profile.followingCount}</dd>
            </div>
          </dl>
        </div>
        {currentUserId && !isOwner && (
          <button
            type="button"
            className={`hb-button hb-button--small ${following ? 'hb-button--line' : ''}`}
            onClick={handleFollowToggle}
            disabled={followLoading}
          >
            {following ? '팔로우 취소' : '팔로우'}
          </button>
        )}
      </header>

      <PostList
        feed={{ ...feed, removePost }}
        empty={<p>아직 올린 글이 없습니다.</p>}
      />
    </main>
  );
};

export default SnsProfilePage;
