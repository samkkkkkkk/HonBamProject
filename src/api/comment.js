import apiClient from '@/config/axiosConfig';

const commentsUrl = (postId) => `/api/sns/posts/${postId}/comments`;

export const commentApi = {
  /** 댓글 목록. 답글은 각 댓글의 children에 들어 있다. */
  getComments: async (postId) => {
    const res = await apiClient.get(commentsUrl(postId));
    return res.data;
  },
  /** @param {number|null} parentId 답글이면 원래 댓글의 번호 */
  createComment: async (postId, content, parentId = null) => {
    await apiClient.post(commentsUrl(postId), { content, parentId });
  },
  updateComment: async (postId, commentId, content) => {
    await apiClient.put(`${commentsUrl(postId)}/${commentId}`, { content });
  },
  deleteComment: async (postId, commentId) => {
    await apiClient.delete(`${commentsUrl(postId)}/${commentId}`);
  },
};
