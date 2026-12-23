// src/components/Feed/PostList.jsx
import React from 'react';
import styles from './PostList.module.css';
import PostCard from './PostCard';
import { likeApi } from '@/api/like';
import { postApi } from '@/api/post';

// 응답에 작성자 ID가 없어 글마다 내 글인지 알 수 없다. 내 글만 보여 주는 화면에서만 showDelete를 켠다.
const PostList = ({ posts = [], setPosts, showDelete = false }) => {
  if (!posts || posts.length === 0) {
    return <p className={styles.empty}>게시물이 없습니다.</p>;
  }

  const handleLike = async (postId) => {
    const post = posts.find((p) => p.postId === postId);
    const res = await likeApi.toggle({
      postId,
      liked: post.liked,
    });

    setPosts((prev) =>
      prev.map((p) =>
        p.postId === postId
          ? { ...p, liked: res.liked, likeCount: res.likeCount }
          : p
      )
    );
  };

  const handleDelete = async (postId) => {
    if (!window.confirm('정말 삭제하시겠습니까?')) {
      return;
    }
    await postApi.deletePost(postId);
    setPosts((prev) => prev.filter((p) => p.postId !== postId));
  };

  return (
    <div className={styles.list}>
      {posts.map((post) => (
        <PostCard
          key={post.postId}
          post={post}
          onLike={handleLike}
          onDelete={handleDelete}
          showDelete={showDelete}
        />
      ))}
    </div>
  );
};

export default PostList;
