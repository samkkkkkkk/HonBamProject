import { useState } from 'react';
import styles from './Avatar.module.css';

// 프로필 사진이 없거나 불러오지 못하면 닉네임의 첫 글자를 보여 준다
const Avatar = ({ url, nickname, large = false }) => {
  const [failedUrl, setFailedUrl] = useState(null);

  return (
    <span className={`${styles.avatar} ${large ? styles.large : ''}`}>
      {url && url !== failedUrl ? (
        <img src={url} alt="" onError={() => setFailedUrl(url)} />
      ) : (
        <span aria-hidden="true">{nickname?.[0]?.toUpperCase() ?? '?'}</span>
      )}
    </span>
  );
};

export default Avatar;
