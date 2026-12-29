import axios from 'axios';
import { API_BASE_URL, AUTH, USER } from '@/config/host-config';

const apiClient = axios.create({
  baseURL: API_BASE_URL || 'http://localhost:8181',
  timeout: 10000,
  withCredentials: true, // httpOnly 쿠키 포함을 위한 설정
  headers: {
    'Content-Type': 'application/json',
  },
});

let refreshing = null; // 진행 중인 토큰 재발급

const requestRefresh = () => apiClient.post(`${AUTH}/refresh`);

/**
 * 토큰 재발급. Refresh Token은 한 번만 쓸 수 있으므로 동시에 요청하지 않는다.
 * 같은 탭에서는 진행 중인 재발급을 함께 기다리고, 다른 탭과는 차례로 요청한다.
 */
const refreshSession = () => {
  refreshing ??= (
    navigator.locks?.request('honbam-token-refresh', requestRefresh) ??
    requestRefresh()
  ).finally(() => {
    refreshing = null;
  });
  return refreshing;
};

// 요청 인터셉터
apiClient.interceptors.request.use(
  (config) => {
    console.log(`[API Request] ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.log('[API Request Error]', error);
    return Promise.reject(error);
  }
);

// 응답 인터셉터
apiClient.interceptors.response.use(
  (response) => {
    console.log(`[API Response] ${response.status} ${response.config.url}`);
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    console.error(
      `[API Response Error] ${error.response?.status} ${originalRequest.url}`
    );

    // refresh 요청 자체는 재시도 하지 않도록 차단
    if (originalRequest.url.includes('/refresh')) {
      window.dispatchEvent(new CustomEvent('auth:logout'));
      return Promise.reject(error);
    }

    // 401 에러이고 재시도하지 않은 요청인 경우
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        // refresh token으로 토큰 갱신 시도
        await refreshSession();
        console.log('[Token Refresh] 토큰이 갱싱되었습니다.');

        // 원래 요청 재시도
        return apiClient(originalRequest);
      } catch (refreshError) {
        console.error('[Token Refresh Error] 토큰 갱신 실패:', refreshError);

        // 토큰 갱신 실패 시 로그아웃 처리를 위하나 커스텀 이벤트 발생
        window.dispatchEvent(new CustomEvent('auth:logout'));

        return Promise.reject(refreshError);
      }
    }

    if (error.response?.status === 401) {
      window.dispatchEvent(new CustomEvent('auth:logout'));
    }

    return Promise.reject(error);
  }
);

export default apiClient;
