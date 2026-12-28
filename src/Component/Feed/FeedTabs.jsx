import { useSearchParams } from 'react-router-dom';
import FeedPage from '@/pages/FeedPage';
import MyFeedPage from '@/pages/MyFeedPage';
import ExploreFeedPage from '@/pages/ExploreFeedPage';
import styles from './FeedTabs.module.css';

const TABS = {
  feed: { label: '피드', Page: FeedPage },
  my: { label: '내 글', Page: MyFeedPage },
  explore: { label: '탐색', Page: ExploreFeedPage },
};

// 새로 고치거나 프로필에 다녀와도 보던 탭이 유지되도록 주소에 적어 둔다 (/feed?tab=explore)
const FeedTabs = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get('tab');
  const tab = Object.hasOwn(TABS, requested) ? requested : 'feed';
  const { Page } = TABS[tab];

  return (
    <main className={styles.wrapper}>
      <nav className={styles.tabs} aria-label="SNS">
        {Object.entries(TABS).map(([key, { label }]) => (
          <button
            key={key}
            type="button"
            aria-current={key === tab ? 'page' : undefined}
            onClick={() => setSearchParams({ tab: key })}
          >
            {label}
          </button>
        ))}
      </nav>
      <Page />
    </main>
  );
};

export default FeedTabs;
