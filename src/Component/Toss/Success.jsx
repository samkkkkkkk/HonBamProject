import { useContext, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { payAPI } from '@/api/pay';
import DepositInfo from '@/Component/Payment/DepositInfo';
import { formatDateTime, formatWon } from '@/Component/Payment/payment';
import UserContext from '@/util/UserContext';
import '@/Component/Payment/Payment.scss';

export function SuccessPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { fetchUserInfo } = useContext(UserContext);
  const [payment, setPayment] = useState(null);
  const calledRef = useRef(false);

  useEffect(() => {
    if (calledRef.current) {
      return;
    }
    calledRef.current = true;

    (async () => {
      const res = await payAPI.confirm({
        orderId: searchParams.get('orderId'),
        amount: Number(searchParams.get('amount')),
        paymentKey: searchParams.get('paymentKey'),
      });
      if (!res.success) {
        navigate(`/fail?message=${encodeURIComponent(res.message)}`, {
          replace: true,
        });
        return;
      }
      setPayment(res.data);
      await fetchUserInfo(); // 상단 메뉴의 회원 등급을 갱신한다
    })();
  }, []);

  if (!payment) {
    return (
      <main className="pay-result">
        <div className="pay-result__title" role="status">
          <h1>결제를 확인하고 있습니다</h1>
          <p>창을 닫지 말고 잠시만 기다려 주세요.</p>
        </div>
      </main>
    );
  }

  if (payment.paymentStatus === 'WAITING_FOR_DEPOSIT') {
    return (
      <main className="pay-result">
        <div className="pay-result__title">
          <h1>아래 계좌로 입금해 주세요</h1>
          <p>
            입금한 뒤 구독권 결제 화면에서 입금 확인을 누르면 구독이 시작됩니다.
          </p>
        </div>
        <section className="pay-box">
          <DepositInfo payment={payment} />
        </section>
        <div className="pay-result__actions">
          <Link className="hb-button" to="/pay">
            입금 확인하러 가기
          </Link>
          <Link className="hb-button hb-button--line" to="/">
            홈으로
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="pay-result">
      <div className="pay-result__title">
        <h1>결제가 완료되었습니다</h1>
        <p>지금부터 추천맛집과 레시피를 모두 이용할 수 있습니다.</p>
      </div>
      <section className="pay-box">
        <dl className="pay-list">
          <div>
            <dt>구독권</dt>
            <dd>{payment.orderName}</dd>
          </div>
          <div>
            <dt>결제 방법</dt>
            <dd>{payment.method}</dd>
          </div>
          <div>
            <dt>결제 시각</dt>
            <dd>{formatDateTime(payment.paidAt)}</dd>
          </div>
          <div>
            <dt>주문 번호</dt>
            <dd>{payment.orderId}</dd>
          </div>
          <div className="pay-list__total">
            <dt>결제 금액</dt>
            <dd>{formatWon(payment.amount)}</dd>
          </div>
        </dl>
      </section>
      <div className="pay-result__actions">
        <Link className="hb-button" to="/recipe">
          레시피 보러 가기
        </Link>
        <Link className="hb-button hb-button--line" to="/">
          홈으로
        </Link>
      </div>
    </main>
  );
}
