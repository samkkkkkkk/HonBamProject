import { useContext, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthContext from '@/util/AuthContext';
import UserContext from '@/util/UserContext';
import { API_BASE_URL } from '@/config/host-config';
import AuthLayout from './AuthLayout';
import AuthField from './AuthField';

// 서버는 없는 이메일이면 404, 비밀번호가 틀리면 400을 준다.
// 가입된 이메일인지 드러나지 않도록 둘을 구분하지 않고 안내한다.
const getLoginErrorMessage = (status) =>
  status === 400 || status === 404
    ? '이메일 또는 비밀번호가 맞지 않습니다.'
    : '로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.';

const Login = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { onLogin } = useContext(AuthContext);
  const { fetchUserInfo } = useContext(UserContext);

  // 가입을 마치고 넘어오면 방금 쓴 이메일을 채워 둔다
  const [email, setEmail] = useState(state?.joinedEmail ?? '');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  const changeHandler = (key, setValue) => (e) => {
    setValue(e.target.value);
    setErrors((prev) => ({ ...prev, [key]: '', form: '' }));
  };

  const loginHandler = async (e) => {
    e.preventDefault();
    if (loading) {
      return;
    }

    const nextErrors = {
      email: email.trim() ? '' : '이메일을 입력해 주세요.',
      password: password ? '' : '비밀번호를 입력해 주세요.',
    };
    setErrors(nextErrors);
    if (nextErrors.email || nextErrors.password) {
      (nextErrors.email ? emailRef : passwordRef).current.focus();
      return;
    }

    setLoading(true);
    try {
      const result = await onLogin(email.trim(), password);
      if (!result?.success) {
        setErrors({ form: getLoginErrorMessage(result?.status) });
        return;
      }
      await fetchUserInfo();
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <h1>로그인</h1>
      {state?.joinedEmail && (
        <p className="auth__notice" role="status">
          가입이 완료되었습니다. 로그인해 주세요.
        </p>
      )}
      <form className="auth__form" onSubmit={loginHandler} noValidate>
        <AuthField
          ref={emailRef}
          id="email"
          label="이메일"
          type="email"
          autoComplete="username"
          value={email}
          onChange={changeHandler('email', setEmail)}
          error={errors.email}
        />
        <AuthField
          ref={passwordRef}
          id="password"
          label="비밀번호"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={changeHandler('password', setPassword)}
          error={errors.password}
        />
        <p className="auth-error" role="alert">
          {errors.form}
        </p>
        <button type="submit" className="auth-button" disabled={loading}>
          {loading ? '로그인 중' : '로그인'}
        </button>
      </form>
      <div className="auth-social">
        <a
          className="auth-social__naver"
          href={`${API_BASE_URL}/oauth2/authorization/naver`}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M10.8 8.6 5 0H0v16h5.2V7.4L11 16h5V0h-5.2z" />
          </svg>
          네이버로 로그인
        </a>
        <a
          className="auth-social__kakao"
          href={`${API_BASE_URL}/oauth2/authorization/kakao`}
        >
          <svg
            width="18"
            height="17"
            viewBox="0 0 18 17"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M9 0C4 0 0 3.1 0 7c0 2.5 1.7 4.7 4.2 5.9l-.9 3.4c-.1.3.3.5.5.4l4-2.7 1.2.1c5 0 9-3.1 9-7.1S14 0 9 0z" />
          </svg>
          카카오로 로그인
        </a>
      </div>
      <p className="auth__switch">
        아직 회원이 아니신가요? <Link to="/Join">회원가입</Link>
      </p>
    </AuthLayout>
  );
};

export default Login;
