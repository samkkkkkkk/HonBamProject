import { useContext, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { v4 as uuidv4 } from 'uuid';
import { payAPI } from '@/api/pay';
import AuthContext from '@/util/AuthContext';
import UserContext from '@/util/UserContext';
import DepositInfo from './DepositInfo';
import {
  formatWon,
  loadPayments,
  openPaymentWindow,
  PAY_METHODS,
} from './payment';
import './Payment.scss';

// 매달 자동으로 결제하는 기능이 아직 없어 정기 구독권은 팔지 않는다
const getPlans = (subscriptions) =>
  subscriptions
    .filter((sub) => !sub.orderName.includes('정기'))
    .sort((a, b) => b.period - a.period)
    .map((sub) => ({ ...sub, months: Math.round(sub.period / 30) }));

const PayPage = () => {
  const { isLoggedIn, isLoading } = useContext(AuthContext);
  const { userName, email, fetchUserInfo } = useContext(UserContext);

  const [plans, setPlans] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [planId, setPlanId] = useState(null);
  const [methodId, setMethodId] = useState(PAY_METHODS[0].id);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');

  const [deposits, setDeposits] = useState([]);
  const [depositStarted, setDepositStarted] = useState(false);
  const [depositMessage, setDepositMessage] = useState('');
  const [checking, setChecking] = useState(false);

  const loadPlans = async () => {
    setLoadError('');
    const res = await payAPI.getSubscriptions();
    if (!res.success) {
      setLoadError(res.message);
      return;
    }
    const nextPlans = getPlans(res.data);
    setPlans(nextPlans);
    setPlanId(nextPlans[0]?.subId ?? null);
  };

  const checkDeposits = async () => {
    const res = await payAPI.checkDeposits();
    if (!res.success) {
      return res;
    }
    setDeposits(res.data.filter((p) => p.paymentStatus !== 'DONE'));
    if (res.data.some((p) => p.paymentStatus === 'DONE')) {
      setDepositStarted(true);
      await fetchUserInfo();
    }
    return res;
  };

  useEffect(() => {
    if (!isLoggedIn) {
      return;
    }
    loadPlans();
    checkDeposits();
    // 결제 버튼을 누르자마자 창이 열리도록 미리 받아 둔다. 실패하면 누를 때 다시 받는다.
    loadPayments().catch(() => {});
  }, [isLoggedIn]);

  if (isLoading) {
    return null;
  }
  if (!isLoggedIn) {
    return <Navigate to="/login" />;
  }

  const plan = plans?.find((p) => p.subId === planId);
  const method = PAY_METHODS.find((m) => m.id === methodId);

  const checkHandler = async () => {
    setChecking(true);
    setDepositMessage('');
    const res = await checkDeposits();
    setChecking(false);
    if (!res.success) {
      setDepositMessage(res.message);
    } else if (res.data.some((p) => p.paymentStatus !== 'DONE')) {
      setDepositMessage('아직 입금이 확인되지 않았습니다.');
    }
  };

  const payHandler = async (e) => {
    e.preventDefault();
    if (paying) {
      return;
    }
    setPaying(true);
    setPayError('');

    try {
      const orderId = uuidv4();
      const saved = await payAPI.savePayInfo({
        orderId,
        subId: plan.subId,
        amount: plan.price,
        method: method.id,
      });
      if (!saved.success) {
        setPayError(saved.message);
        return;
      }
      await openPaymentWindow({ orderId, plan, method, email, userName });
    } catch (error) {
      // 결제창을 직접 닫은 것은 오류로 보여 주지 않는다
      if (error.code !== 'USER_CANCEL') {
        console.error('결제창 오류:', error);
        setPayError(
          '결제창을 열지 못했습니다. 잠시 후 다시 시도하거나 다른 결제 방법을 골라 주세요.'
        );
      }
    } finally {
      setPaying(false);
    }
  };

  return (
    <main className="pay">
      <header className="pay__header">
        <h1>구독권 결제</h1>
        <p>구독하는 동안 추천맛집과 레시피를 모두 이용할 수 있습니다.</p>
      </header>

      {depositStarted && (
        <p className="pay-notice" role="status">
          입금이 확인되어 구독이 시작되었습니다.
        </p>
      )}

      {deposits.length > 0 && (
        <section className="pay-box pay-deposit">
          <h2>입금을 기다리는 결제가 있습니다</h2>
          {deposits.map((payment) => (
            <DepositInfo key={payment.orderId} payment={payment} />
          ))}
          <button
            type="button"
            className="hb-button hb-button--line"
            disabled={checking}
            onClick={checkHandler}
          >
            {checking ? '확인 중' : '입금 확인'}
          </button>
          <p className="pay-hint" role="status">
            {depositMessage}
          </p>
        </section>
      )}

      {loadError && (
        <div className="pay-empty" role="alert">
          <p>{loadError}</p>
          <button
            type="button"
            className="hb-button hb-button--line"
            onClick={loadPlans}
          >
            다시 불러오기
          </button>
        </div>
      )}

      {!loadError && !plans && (
        <p className="pay-empty" role="status">
          구독권을 불러오는 중입니다.
        </p>
      )}

      {plans?.length === 0 && (
        <p className="pay-empty">지금 판매 중인 구독권이 없습니다.</p>
      )}

      {plan && (
        <form className="pay__form" onSubmit={payHandler}>
          <div className="pay__choices">
            <fieldset>
              <legend>구독 기간</legend>
              <div className="pay-plans">
                {plans.map((p) => (
                  <label key={p.subId} className="pay-option">
                    <input
                      type="radio"
                      name="plan"
                      checked={p.subId === planId}
                      onChange={() => setPlanId(p.subId)}
                    />
                    <span>
                      <strong>{p.orderName.replace(/\s*구독권$/, '')}</strong>
                      {p.months > 1 && (
                        <small>
                          한 달에 {formatWon(Math.round(p.price / p.months))}
                        </small>
                      )}
                    </span>
                    <span className="pay-option__price">
                      {formatWon(p.price)}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend>결제 방법</legend>
              <div className="pay-methods">
                {PAY_METHODS.map((m) => (
                  <label key={m.id} className="pay-option">
                    <input
                      type="radio"
                      name="method"
                      checked={m.id === methodId}
                      onChange={() => setMethodId(m.id)}
                    />
                    {m.label}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <aside className="pay-box pay__summary">
            <h2>결제 내용</h2>
            <dl className="pay-list">
              <div>
                <dt>구독권</dt>
                <dd>{plan.orderName}</dd>
              </div>
              <div>
                <dt>결제 방법</dt>
                <dd>{method.label}</dd>
              </div>
              <div className="pay-list__total">
                <dt>결제 금액</dt>
                <dd>{formatWon(plan.price)}</dd>
              </div>
            </dl>
            <button type="submit" className="hb-button" disabled={paying}>
              {paying ? '결제창 여는 중' : `${formatWon(plan.price)} 결제하기`}
            </button>
            <p className="pay-error" role="alert">
              {payError}
            </p>
            <p className="pay-hint">
              {method.id === 'VIRTUAL_ACCOUNT'
                ? '입금이 확인되면 구독이 시작됩니다.'
                : '한 번만 결제되며 자동으로 갱신되지 않습니다.'}
            </p>
          </aside>
        </form>
      )}
    </main>
  );
};

export default PayPage;
