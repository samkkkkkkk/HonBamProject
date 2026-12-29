import { useRef } from 'react';

/**
 * 프로필 사진 고르기
 * @param {string|null} previewUrl 보여 줄 사진. 없으면 빈 원을 보여 준다
 * @param {(file: File) => void} onSelect
 * @param {() => void} onRemove
 */
const PhotoField = ({ previewUrl, error, onSelect, onRemove }) => {
  const inputRef = useRef(null);

  const changeHandler = (e) => {
    const file = e.target.files[0];
    e.target.value = ''; // 같은 파일을 다시 고를 수 있게 비운다
    if (file) {
      onSelect(file);
    }
  };

  return (
    <div className="auth-photo">
      <div className="auth-photo__preview">
        {previewUrl ? (
          <img src={previewUrl} alt="선택한 프로필 사진" />
        ) : (
          <span aria-hidden="true">사진</span>
        )}
      </div>
      <div className="auth-photo__info">
        <div className="auth-photo__buttons">
          <button
            type="button"
            className="hb-button hb-button--line hb-button--small"
            onClick={() => inputRef.current.click()}
          >
            {previewUrl ? '사진 바꾸기' : '사진 선택'}
          </button>
          {previewUrl && (
            <button
              type="button"
              className="hb-button hb-button--line hb-button--small"
              onClick={onRemove}
            >
              삭제
            </button>
          )}
        </div>
        {error ? (
          <p className="auth-error" role="alert">
            {error}
          </p>
        ) : (
          <p className="auth-field__hint">
            선택 사항입니다. jpg, png, gif 5MB까지
          </p>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif"
        aria-label="프로필 사진"
        hidden
        onChange={changeHandler}
      />
    </div>
  );
};

export default PhotoField;
