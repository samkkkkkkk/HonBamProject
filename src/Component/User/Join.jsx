import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { API_BASE_URL, USER } from '@/config/host-config';
import { uploadApi } from '@/api/upload';
import { getUploadErrorMessage } from '@/util/s3Uploader';
import { shrinkImage } from '@/util/shrinkImage';
import AuthLayout from './AuthLayout';
import AuthField from './AuthField';
import {
  PASSWORD_RULES,
  formatPhone,
  toDigits,
  validateField,
  validatePhoto,
} from './joinValidation';

const REQUEST_URI = API_BASE_URL + USER;

const INITIAL_VALUES = {
  email: '',
  password: '',
  passwordCheck: '',
  nickname: '',
  userName: '',
  phoneNumber: '',
};

const STEPS = [
  { name: '로그인 정보', fields: ['email', 'password', 'passwordCheck'] },
  { name: '프로필', fields: ['nickname', 'userName', 'phoneNumber'] },
];

// 서버에 중복 여부를 물어보는 항목
const UNIQUE_FIELDS = { email: '이메일', nickname: '닉네임' };

const Join = () => {
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState({});
  const [available, setAvailable] = useState({}); // 중복이 아니라고 확인된 값
  const [photo, setPhoto] = useState(null); // { file, previewUrl }
  const [submitting, setSubmitting] = useState(false);

  const inputs = useRef({});
  const headingRef = useRef(null);
  const fileRef = useRef(null);
  const focusAfterStep = useRef(null);
  const duplicateChecks = useRef({}); // 같은 값을 두 번 물어보지 않도록 결과를 보관

  // 중복 확인 응답이 늦게 왔을 때 그 사이 값이 바뀌었는지 비교한다
  const latestValues = useRef(values);
  latestValues.current = values;

  const setError = (key, message) =>
    setErrors((prev) => ({ ...prev, [key]: message }));

  // 단계가 바뀌면 새 화면의 제목(또는 고쳐야 할 입력칸)으로 초점을 옮긴다
  useEffect(() => {
    if (focusAfterStep.current) {
      const target = inputs.current[focusAfterStep.current];
      (target ?? headingRef.current)?.focus();
      focusAfterStep.current = null;
    }
  }, [step]);

  useEffect(() => {
    return () => {
      if (photo) {
        URL.revokeObjectURL(photo.previewUrl);
      }
    };
  }, [photo]);

  const moveToStep = (next, focusKey = 'heading') => {
    focusAfterStep.current = focusKey;
    setStep(next);
  };

  // 중복이면 안내 문구를, 아니면 빈 문자열을 돌려준다
  const checkDuplicate = (key, value) => {
    const previous = duplicateChecks.current[key];
    if (previous?.value === value) {
      return previous.result;
    }

    const request = async () => {
      try {
        // 닉네임에 쓸 수 있는 #이 URL에서 잘리지 않도록 params로 넘겨 인코딩한다
        const res = await axios.get(`${REQUEST_URI}/check`, {
          params: { value, target: key },
        });
        if (res.data) {
          return `이미 사용 중인 ${UNIQUE_FIELDS[key]}입니다.`;
        }
        setAvailable((prev) => ({ ...prev, [key]: value }));
        return '';
      } catch {
        delete duplicateChecks.current[key]; // 다음에 다시 물어본다
        return '중복 확인을 하지 못했습니다. 잠시 후 다시 시도해 주세요.';
      }
    };

    const result = request();
    duplicateChecks.current[key] = { value, result };
    return result;
  };

  const findError = async (key) =>
    validateField(key, values) ||
    (UNIQUE_FIELDS[key] ? checkDuplicate(key, values[key]) : '');

  const changeHandler = (key) => (e) => {
    const value =
      key === 'phoneNumber' ? formatPhone(e.target.value) : e.target.value;
    const next = { ...values, [key]: value };
    setValues(next);

    // 입력하는 동안에는 이미 보이는 오류만 갱신한다
    setErrors((prev) => ({
      ...prev,
      form: '',
      [key]: prev[key] ? validateField(key, next) : '',
      ...(key === 'password' &&
        prev.passwordCheck && {
          passwordCheck: validateField('passwordCheck', next),
        }),
    }));
  };

  const blurHandler = (key) => async () => {
    const value = values[key];
    if (!value) {
      return; // 빈 칸은 다음 단계로 넘어갈 때 알려준다
    }
    if (key === 'password' && values.passwordCheck) {
      setError('passwordCheck', validateField('passwordCheck', values));
    }
    const message = await findError(key);
    if (latestValues.current[key] === value) {
      setError(key, message);
    }
  };

  const photoHandler = (e) => {
    const file = e.target.files[0];
    e.target.value = ''; // 같은 파일을 다시 고를 수 있게 비운다
    if (!file) {
      return;
    }
    const message = validatePhoto(file);
    setError('photo', message);
    if (!message) {
      setPhoto({ file, previewUrl: URL.createObjectURL(file) });
    }
  };

  const removePhoto = () => {
    setPhoto(null);
    setError('photo', '');
  };

  const uploadPhoto = async (photo) => {
    const file = await shrinkImage(photo.file, 512);
    const { uploadUrl, fileKey } = await uploadApi.getProfilePresigned({
      fileName: file.name,
      contentType: file.type,
      fileSize: file.size,
    });
    try {
      await uploadApi.putToS3({ uploadUrl, file });
    } catch (error) {
      // S3의 XML 응답이 화면에 나오지 않도록 원인만 남긴다
      throw new Error('프로필 사진 S3 업로드 실패', { cause: error });
    }
    return fileKey;
  };

  const showSignupError = (error) => {
    const { status, data } = error.response ?? {};
    const reason = typeof data === 'string' ? data : data?.message;

    // 중복 확인을 통과한 뒤 다른 사람이 먼저 가입한 경우
    const takenKey = Object.keys(UNIQUE_FIELDS).find((key) =>
      reason?.includes(`중복된 ${UNIQUE_FIELDS[key]}`)
    );
    if (status === 400 && takenKey) {
      delete duplicateChecks.current[takenKey];
      setAvailable((prev) => ({ ...prev, [takenKey]: null }));
      setError(takenKey, `이미 사용 중인 ${UNIQUE_FIELDS[takenKey]}입니다.`);
      const target = STEPS.findIndex(({ fields }) => fields.includes(takenKey));
      if (target === step) {
        inputs.current[takenKey]?.focus();
      } else {
        moveToStep(target, takenKey);
      }
      return;
    }

    setError(
      'form',
      status === 400 && reason
        ? reason
        : '가입하지 못했습니다. 잠시 후 다시 시도해 주세요.'
    );
  };

  const signup = async () => {
    let profileImageKey = null;
    if (photo) {
      try {
        profileImageKey = await uploadPhoto(photo);
      } catch (error) {
        console.error('프로필 사진 업로드 실패:', error);
        setError('photo', getUploadErrorMessage(error));
        return;
      }
    }

    const { email, password, nickname, userName, phoneNumber } = values;
    try {
      await axios.post(
        REQUEST_URI,
        {
          email,
          password,
          nickname,
          userName,
          phoneNumber: toDigits(phoneNumber),
          profileImageKey,
        },
        { withCredentials: true }
      );
      navigate('/login', { state: { joinedEmail: email } });
    } catch (error) {
      showSignupError(error);
    }
  };

  const submitHandler = async (e) => {
    e.preventDefault();
    if (submitting) {
      return;
    }

    setSubmitting(true);
    try {
      const { fields } = STEPS[step];
      const messages = await Promise.all(fields.map(findError));
      setErrors((prev) => ({
        ...prev,
        form: '',
        ...Object.fromEntries(fields.map((key, i) => [key, messages[i]])),
      }));

      const firstInvalid = fields.find((_, i) => messages[i]);
      if (firstInvalid) {
        inputs.current[firstInvalid]?.focus();
      } else if (step < STEPS.length - 1) {
        moveToStep(step + 1);
      } else {
        await signup();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const fieldProps = (key) => ({
    id: key,
    ref: (element) => {
      inputs.current[key] = element;
    },
    value: values[key],
    onChange: changeHandler(key),
    onBlur: blurHandler(key),
    error: errors[key],
    success:
      UNIQUE_FIELDS[key] && values[key] && available[key] === values[key]
        ? `사용할 수 있는 ${UNIQUE_FIELDS[key]}입니다.`
        : '',
  });

  return (
    <AuthLayout>
      <div className="auth-step">
        <div className="auth-step__bar" aria-hidden="true">
          {STEPS.map(({ name }, i) => (
            <span key={name} className={i <= step ? 'is-done' : ''} />
          ))}
        </div>
        {`${STEPS.length}단계 중 ${step + 1}단계, ${STEPS[step].name}`}
      </div>
      <h1 ref={headingRef} tabIndex={-1}>
        회원가입
      </h1>

      <form className="auth__form" onSubmit={submitHandler} noValidate>
        {step === 0 && (
          <>
            <AuthField
              {...fieldProps('email')}
              label="이메일"
              type="email"
              autoComplete="email"
            />
            <AuthField
              {...fieldProps('password')}
              label="비밀번호"
              type="password"
              autoComplete="new-password"
              hint={
                <ul className="auth-rules">
                  {PASSWORD_RULES.map(({ label, test }) => (
                    <li
                      key={label}
                      className={test(values.password) ? 'is-met' : ''}
                    >
                      {label}
                    </li>
                  ))}
                </ul>
              }
            />
            <AuthField
              {...fieldProps('passwordCheck')}
              label="비밀번호 확인"
              type="password"
              autoComplete="new-password"
            />
            <button type="submit" className="hb-button" disabled={submitting}>
              {submitting ? '확인 중' : '다음'}
            </button>
          </>
        )}

        {step === 1 && (
          <>
            <div className="auth-photo">
              <div className="auth-photo__preview">
                {photo ? (
                  <img src={photo.previewUrl} alt="선택한 프로필 사진" />
                ) : (
                  <span aria-hidden="true">사진</span>
                )}
              </div>
              <div className="auth-photo__info">
                <div className="auth-photo__buttons">
                  <button
                    type="button"
                    className="hb-button hb-button--line hb-button--small"
                    onClick={() => fileRef.current.click()}
                  >
                    {photo ? '사진 바꾸기' : '사진 선택'}
                  </button>
                  {photo && (
                    <button
                      type="button"
                      className="hb-button hb-button--line hb-button--small"
                      onClick={removePhoto}
                    >
                      삭제
                    </button>
                  )}
                </div>
                {errors.photo ? (
                  <p className="auth-error" role="alert">
                    {errors.photo}
                  </p>
                ) : (
                  <p className="auth-field__hint">
                    선택 사항입니다. jpg, png, gif 5MB까지
                  </p>
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/gif"
                aria-label="프로필 사진"
                hidden
                onChange={photoHandler}
              />
            </div>
            <AuthField
              {...fieldProps('nickname')}
              label="닉네임"
              autoComplete="nickname"
              maxLength={10}
              hint="한글이나 영문으로 시작하는 5~10자"
            />
            <AuthField
              {...fieldProps('userName')}
              label="이름"
              autoComplete="name"
            />
            <AuthField
              {...fieldProps('phoneNumber')}
              label="휴대폰 번호"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="010-0000-0000"
              maxLength={13}
            />
            <p className="auth-error" role="alert">
              {errors.form}
            </p>
            <div className="auth__actions">
              <button
                type="button"
                className="hb-button hb-button--line"
                disabled={submitting}
                onClick={() => moveToStep(0)}
              >
                이전
              </button>
              <button type="submit" className="hb-button" disabled={submitting}>
                {submitting ? '가입 중' : '가입하기'}
              </button>
            </div>
          </>
        )}
      </form>

      {step === 0 && (
        <p className="auth__switch">
          이미 회원이신가요? <Link to="/login">로그인</Link>
        </p>
      )}
    </AuthLayout>
  );
};

export default Join;
