import './Auth.scss';

// 로그인과 회원가입이 함께 쓰는 틀. 왼쪽은 사진, 오른쪽은 내용
const AuthLayout = ({ children }) => (
  <main className="auth">
    <div className="auth__photo" />
    <div className="auth__body">
      <div className="auth__content">{children}</div>
    </div>
  </main>
);

export default AuthLayout;
