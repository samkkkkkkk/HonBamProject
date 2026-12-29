import { useState } from 'react';
import styles from './Photo.module.css';

/** 불러오는 동안 자리를 비워 두고, 다 받으면 서서히 보여 주는 사진 */
const Photo = ({ src, alt }) => {
  const [isShown, setIsShown] = useState(false);
  const show = () => setIsShown(true);

  return (
    <span className={styles.frame}>
      <img
        className={isShown ? styles.shown : ''}
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={show}
        onError={show} // 실패하면 대체 글자를 보여 준다
      />
    </span>
  );
};

export default Photo;
