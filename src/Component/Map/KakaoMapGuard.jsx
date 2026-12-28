import { useEffect } from 'react';
import NotFoundPage from '@/pages/NotFoundPage';

// 카카오 지도 SDK는 index.html에서 불러온다. 불러오지 못한 채 지도를 그리면 앱 전체가 멈춘다.
const KakaoMapGuard = ({ children }) => {
  const loaded = Boolean(window.kakao?.maps?.services);

  useEffect(() => {
    if (!loaded) {
      console.error(
        '카카오 지도를 불러오지 못했습니다. .env의 VITE_APP_KAKAO_KEY와 카카오 디벨로퍼스의 도메인 등록을 확인하세요.'
      );
    }
  }, [loaded]);

  if (!loaded) {
    return (
      <NotFoundPage
        title="지도를 불러오지 못했습니다"
        message="지도 서비스에 연결할 수 없습니다. 잠시 후 새로고침해 주세요."
      />
    );
  }
  return children;
};

export default KakaoMapGuard;
