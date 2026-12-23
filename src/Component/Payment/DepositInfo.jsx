import { formatDateTime, formatWon, getBankName } from './payment';

// 가상계좌 입금 안내. 결제 화면과 완료 화면에서 함께 쓴다.
const DepositInfo = ({ payment }) => (
  <dl className="pay-list">
    <div>
      <dt>구독권</dt>
      <dd>{payment.orderName}</dd>
    </div>
    <div>
      <dt>입금 계좌</dt>
      <dd>
        {getBankName(payment.bank)} {payment.accountNumber}
      </dd>
    </div>
    {payment.depositDueAt && (
      <div>
        <dt>입금 기한</dt>
        <dd>{formatDateTime(payment.depositDueAt)}까지</dd>
      </div>
    )}
    <div className="pay-list__total">
      <dt>입금할 금액</dt>
      <dd>{formatWon(payment.amount)}</dd>
    </div>
  </dl>
);

export default DepositInfo;
