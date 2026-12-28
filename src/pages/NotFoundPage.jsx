import { Link } from 'react-router-dom';
import styles from './NotFoundPage.module.css';

const NotFoundPage = ({
  title = '페이지를 찾을 수 없습니다',
  message = '주소를 잘못 입력했거나 없어진 페이지일 수 있습니다.',
}) => {
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.message}>{message}</p>
      <Link className="hb-button" to="/">
        홈으로
      </Link>
    </main>
  );
};

export default NotFoundPage;
