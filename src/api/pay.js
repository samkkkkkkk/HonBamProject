import apiClient from '@/config/axiosConfig';
import { TOSS_PAYMENTS } from '@/config/host-config';
import { getErrorMessage } from '@/util/errorMessage';

const request = async (send, fallbackMessage) => {
  try {
    const response = await send();
    return { success: true, data: response.data };
  } catch (error) {
    return {
      success: false,
      message: getErrorMessage(error, fallbackMessage),
      status: error.response?.status,
    };
  }
};

export const payAPI = {
  // 판매 중인 구독권
  getSubscriptions: () =>
    request(
      () => apiClient.get(`${TOSS_PAYMENTS}/subscription`),
      '구독권을 불러오지 못했습니다.'
    ),

  // 결제창을 열기 전에 주문을 저장한다. 서버가 구독권 가격과 금액이 같은지 확인한다.
  savePayInfo: ({ orderId, subId, amount, method }) =>
    request(
      () =>
        apiClient.post(`${TOSS_PAYMENTS}/info`, {
          orderId,
          subId,
          amount,
          method,
        }),
      '결제를 시작하지 못했습니다. 잠시 후 다시 시도해 주세요.'
    ),

  // 결제 승인. 승인되면 서버가 구독까지 시작한다.
  confirm: ({ orderId, amount, paymentKey }) =>
    request(
      () =>
        apiClient.post(
          `${TOSS_PAYMENTS}/confirm`,
          { orderId, amount, paymentKey },
          { timeout: 60000 } // 카드사 응답이 늦을 수 있다
        ),
      '결제를 승인하지 못했습니다.'
    ),

  // 가상계좌 입금 확인. 방금 입금이 확인된 결제와 아직 기다리는 결제를 돌려준다.
  checkDeposits: () =>
    request(
      () => apiClient.post(`${TOSS_PAYMENTS}/deposits/check`),
      '입금 내역을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.'
    ),

  // 결제 취소 (필요 시)
  cancel: (payload) =>
    request(
      () => apiClient.post(`${TOSS_PAYMENTS}/cancel`, payload),
      '결제 취소에 실패했습니다.'
    ),
};
