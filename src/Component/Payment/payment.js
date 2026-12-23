import { loadTossPayments } from '@tosspayments/tosspayments-sdk';
import { v4 as uuidv4 } from 'uuid';

const TOSS_CLIENT_KEY = 'test_ck_yZqmkKeP8gBg1P1nEOqdrbQRxB9l';

const CASH_RECEIPT = { type: '소득공제' };

export const PAY_METHODS = [
  {
    id: 'CARD',
    label: '카드',
    options: {
      card: {
        useEscrow: false,
        flowMode: 'DEFAULT',
        useCardPoint: false,
        useAppCardOnly: false,
      },
    },
  },
  {
    id: 'TRANSFER',
    label: '계좌이체',
    options: { transfer: { cashReceipt: CASH_RECEIPT, useEscrow: false } },
  },
  {
    id: 'VIRTUAL_ACCOUNT',
    label: '가상계좌',
    options: {
      virtualAccount: {
        cashReceipt: CASH_RECEIPT,
        useEscrow: false,
        validHours: 24,
      },
    },
  },
  { id: 'MOBILE_PHONE', label: '휴대폰', options: {} },
];

// 토스가 가상계좌를 발급하는 은행의 코드
const BANK_NAMES = {
  '03': 'IBK기업은행',
  '06': 'KB국민은행',
  '07': 'Sh수협은행',
  11: 'NH농협은행',
  20: '우리은행',
  31: 'iM뱅크(대구)',
  32: '부산은행',
  34: '광주은행',
  37: '전북은행',
  39: '경남은행',
  71: '우체국',
  81: '하나은행',
  88: '신한은행',
};

// 020처럼 세 자리로 올 때도 있어 뒤의 두 자리로 찾는다
export const getBankName = (code) =>
  BANK_NAMES[String(code ?? '').slice(-2)] ?? `은행 코드 ${code}`;

export const formatWon = (amount) => `${amount.toLocaleString('ko-KR')}원`;

export const formatDateTime = (value) =>
  new Date(value).toLocaleString('ko-KR', {
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

export const loadPayments = () => loadTossPayments(TOSS_CLIENT_KEY);

// 토스 결제창을 연다. 결제를 마치면 successUrl로, 실패하면 failUrl로 이동한다.
export const openPaymentWindow = async ({
  orderId,
  plan,
  method,
  email,
  userName,
}) => {
  const tossPayments = await loadPayments();
  const { origin } = window.location;

  await tossPayments.payment({ customerKey: uuidv4() }).requestPayment({
    method: method.id,
    amount: { currency: 'KRW', value: plan.price },
    orderId,
    orderName: plan.orderName,
    successUrl: `${origin}/success`,
    failUrl: `${origin}/fail`,
    customerEmail: email || undefined,
    customerName: userName || undefined,
    ...method.options,
  });
};
