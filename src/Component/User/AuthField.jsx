import { forwardRef, useState } from 'react';

// 이름, 입력칸, 안내 문구, 오류를 한 묶음으로 보여주는 입력 항목
const AuthField = forwardRef(
  ({ id, label, type = 'text', hint, error, success, ...inputProps }, ref) => {
    const [visible, setVisible] = useState(false);
    const isPassword = type === 'password';
    const message = error || success;
    const describedBy = [hint && `${id}-hint`, message && `${id}-message`]
      .filter(Boolean)
      .join(' ');

    return (
      <div className="auth-field">
        <label htmlFor={id}>{label}</label>
        <div className="auth-field__control">
          <input
            {...inputProps}
            ref={ref}
            id={id}
            type={isPassword && visible ? 'text' : type}
            className={isPassword ? 'auth-field__password' : undefined}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy || undefined}
          />
          {isPassword && (
            <button
              type="button"
              className="auth-field__toggle"
              aria-label={`${label} ${visible ? '숨기기' : '보기'}`}
              onClick={() => setVisible((prev) => !prev)}
            >
              {visible ? '숨기기' : '보기'}
            </button>
          )}
        </div>
        {hint && (
          <div id={`${id}-hint`} className="auth-field__hint">
            {hint}
          </div>
        )}
        <p
          id={`${id}-message`}
          className={error ? 'auth-error' : 'auth-success'}
          aria-live="polite"
        >
          {message}
        </p>
      </div>
    );
  }
);

AuthField.displayName = 'AuthField';

export default AuthField;
