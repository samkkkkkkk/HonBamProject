import { Link, useSearchParams } from 'react-router-dom';
import '@/Component/Payment/Payment.scss';

export function FailPage() {
  const [searchParams] = useSearchParams();

  return (
    <main className="pay-result">
      <div className="pay-result__title">
        <h1>결제를 마치지 못했습니다</h1>
        <p>
          {searchParams.get('message') ||
            '일시적인 문제일 수 있습니다. 잠시 후 다시 시도해 주세요.'}
        </p>
      </div>
      <div className="pay-result__actions">
        <Link className="hb-button" to="/pay">
          다시 결제하기
        </Link>
        <Link className="hb-button hb-button--line" to="/">
          홈으로
        </Link>
      </div>
    </main>
  );
}
