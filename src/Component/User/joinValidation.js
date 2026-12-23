// 회원가입 입력 규칙. 문제가 없으면 빈 문자열, 있으면 안내 문구를 돌려준다.

const PASSWORD_SPECIALS = '$@!%*#?&';

export const PASSWORD_RULES = [
  { label: '8~20자', test: (v) => v.length >= 8 && v.length <= 20 },
  { label: '영문', test: (v) => /[A-Za-z]/.test(v) },
  { label: '숫자', test: (v) => /\d/.test(v) },
  {
    label: `특수문자(${PASSWORD_SPECIALS})`,
    test: (v) => /[$@!%*#?&]/.test(v),
  },
];

const REQUIRED = {
  email: '이메일을 입력해 주세요.',
  password: '비밀번호를 입력해 주세요.',
  passwordCheck: '비밀번호를 한 번 더 입력해 주세요.',
  nickname: '닉네임을 입력해 주세요.',
  userName: '이름을 입력해 주세요.',
  phoneNumber: '휴대폰 번호를 입력해 주세요.',
};

export const toDigits = (value) => value.replace(/\D/g, '').slice(0, 11);

export const formatPhone = (value) => {
  const number = toDigits(value);
  if (number.length <= 3) {
    return number;
  }
  if (number.length <= 7) {
    return `${number.slice(0, 3)}-${number.slice(3)}`;
  }
  return `${number.slice(0, 3)}-${number.slice(3, -4)}-${number.slice(-4)}`;
};

const RULES = {
  email: (v) =>
    /^[A-Za-z0-9_.-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(v)
      ? ''
      : '이메일 형식이 올바르지 않습니다.',
  password: (v) => {
    if (!PASSWORD_RULES.every((rule) => rule.test(v))) {
      return '네 가지 조건을 모두 채워 주세요.';
    }
    return /^[A-Za-z\d$@!%*#?&]+$/.test(v)
      ? ''
      : `영문, 숫자, 특수문자(${PASSWORD_SPECIALS})만 쓸 수 있습니다.`;
  },
  passwordCheck: (v, values) =>
    v === values.password ? '' : '비밀번호가 서로 다릅니다.',
  nickname: (v) =>
    /^[가-힣a-zA-Z][가-힣a-zA-Z0-9!@#_]{4,9}$/.test(v)
      ? ''
      : '한글이나 영문으로 시작해 5~10자로 입력해 주세요. 숫자와 !@#_도 쓸 수 있습니다.',
  userName: (v) =>
    /^[가-힣]{2,5}$/.test(v) ? '' : '한글 2~5자로 입력해 주세요.',
  phoneNumber: (v) =>
    /^01[016789]\d{7,8}$/.test(toDigits(v))
      ? ''
      : '휴대폰 번호를 끝까지 입력해 주세요.',
};

export const validateField = (key, values) =>
  values[key] ? RULES[key](values[key], values) : REQUIRED[key];

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/gif'];
const MAX_PHOTO_SIZE = 5 * 1024 * 1024; // 서버의 프로필 사진 제한과 같다

export const validatePhoto = (file) => {
  if (!PHOTO_TYPES.includes(file.type)) {
    return 'jpg, png, gif 사진만 올릴 수 있습니다.';
  }
  return file.size > MAX_PHOTO_SIZE ? '사진은 5MB까지 올릴 수 있습니다.' : '';
};
