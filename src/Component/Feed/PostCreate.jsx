import { useEffect, useRef, useState } from 'react';
import { postApi } from '@/api/post';
import apiClient from '@/config/axiosConfig';
import { getErrorMessage } from '@/util/errorMessage';
import { getUploadErrorMessage, uploadToS3 } from '@/util/s3Uploader';
import styles from './PostCreate.module.css';

const PostCreate = ({ onCreated }) => {
  const [content, setContent] = useState('');
  const [images, setImages] = useState([]); // { url: 미리보기 주소, name, mediaId }
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 화면을 떠날 때 남은 미리보기 정리
  const imagesRef = useRef(images);
  imagesRef.current = images;
  useEffect(
    () => () => imagesRef.current.forEach((i) => URL.revokeObjectURL(i.url)),
    []
  );

  const handleFileChange = async (e) => {
    const input = e.target;
    const files = Array.from(input.files);
    if (files.length === 0) {
      return;
    }

    setIsUploading(true);
    try {
      const uploaded = await uploadToS3(files, 'POST');
      const res = await apiClient.post(
        '/api/upload/complete',
        uploaded.map((u) => ({ fileKey: u.fileKey, purpose: 'POST' }))
      );
      setImages((prev) => [
        ...prev,
        ...res.data.map((media, i) => ({
          url: URL.createObjectURL(files[i]),
          name: files[i].name,
          mediaId: media.mediaId,
        })),
      ]);
    } catch (err) {
      console.error('이미지 업로드 실패:', err);
      alert(getUploadErrorMessage(err));
    } finally {
      setIsUploading(false);
      input.value = ''; // 같은 파일을 다시 고를 수 있도록 초기화
    }
  };

  const removeImage = (image) => {
    URL.revokeObjectURL(image.url);
    setImages((prev) => prev.filter((i) => i !== image));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) {
      alert('내용을 입력해 주세요.');
      return;
    }

    setIsSubmitting(true);
    try {
      await postApi.createPost({
        content,
        mediaIds: images.map((i) => i.mediaId),
      });
      onCreated();
    } catch (err) {
      console.error('글 등록 실패:', err);
      alert(getErrorMessage(err, '글을 올리지 못했습니다.'));
      setIsSubmitting(false);
    }
  };

  return (
    <form className={styles.create} onSubmit={handleSubmit}>
      <textarea
        className={styles.textarea}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="무슨 생각을 하고 있나요?"
        aria-label="글 내용"
        rows={3}
        maxLength={20000}
      />

      {images.length > 0 && (
        <ul className={styles.images}>
          {images.map((image) => (
            <li key={image.url}>
              <img src={image.url} alt={image.name} />
              <button
                type="button"
                aria-label={`${image.name} 빼기`}
                onClick={() => removeImage(image)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className={styles.actions}>
        <label
          className={`hb-button hb-button--line hb-button--small ${styles.upload}`}
        >
          {isUploading ? '올리는 중' : '사진 추가'}
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileChange}
            disabled={isUploading || isSubmitting}
          />
        </label>
        <button
          type="submit"
          className="hb-button hb-button--small"
          disabled={isUploading || isSubmitting}
        >
          {isSubmitting ? '올리는 중' : '게시'}
        </button>
      </div>
    </form>
  );
};

export default PostCreate;
