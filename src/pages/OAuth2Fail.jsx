import { Link, useSearchParams } from 'react-router-dom';
import AuthLayout from '@/Component/User/AuthLayout';
import { API_BASE_URL } from '@/config/host-config';

const KAKAO_LOGIN_URL = `${API_BASE_URL}/oauth2/authorization/kakao`;

// 키는 서버가 보내는 오류 코드
const FAILURES = {
  email_required: {
    title: '이메일 제공 동의가 필요합니다',
    message:
      '이메일로 회원을 확인하고 있습니다. 다시 시도해서 이메일 제공에 동의해 주세요.',
    // 이미 거부한 항목이라 동의를 다시 요청해야 한다
    retryUrl: `${KAKAO_LOGIN_URL}?consent=email`,
  },
  access_denied: {
    title: '카카오 로그인을 취소했습니다',
    message: '계속하려면 다시 시도하거나 이메일로 로그인해 주세요.',
    retryUrl: KAKAO_LOGIN_URL,
  },
};

const DEFAULT_FAILURE = {
  title: '카카오 로그인을 하지 못했습니다',
  message: '잠시 후 다시 시도하거나 이메일로 로그인해 주세요.',
  retryUrl: KAKAO_LOGIN_URL,
};

export default function OAuth2Failure() {
  const [searchParams] = useSearchParams();
  const { title, message, retryUrl } =
    FAILURES[searchParams.get('error')] ?? DEFAULT_FAILURE;

  return (
    <AuthLayout>
      <h1>{title}</h1>
      <p>{message}</p>
      <a className="hb-button" href={retryUrl}>
        카카오로 다시 시도
      </a>
      <p className="auth__switch">
        <Link to="/login">로그인 화면으로 돌아가기</Link>
      </p>
    </AuthLayout>
  );
}
