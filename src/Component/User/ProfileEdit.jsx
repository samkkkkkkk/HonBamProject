import { useContext, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { uploadApi } from '@/api/upload';
import AuthContext from '@/util/AuthContext';
import UserContext from '@/util/UserContext';
import { getUploadErrorMessage } from '@/util/s3Uploader';
import AuthLayout from './AuthLayout';
import AuthField from './AuthField';
import PhotoField from './PhotoField';
import {
  formatPhone,
  toDigits,
  validateField,
  validatePhoto,
} from './joinValidation';

const ProfileForm = () => {
  const { email, nickname, phoneNumber, profileUrl, updateUserInfo } =
    useContext(UserContext);
  const saved = { nickname, phoneNumber: formatPhone(phoneNumber) };

  const [values, setValues] = useState(saved);
  const [photo, setPhoto] = useState(null); // 새로 고른 사진 { file, previewUrl }
  const [photoRemoved, setPhotoRemoved] = useState(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    return () => {
      if (photo) {
        URL.revokeObjectURL(photo.previewUrl);
      }
    };
  }, [photo]);

  // 바꾸지 않은 항목은 검사하지 않는다. 소셜 가입 회원의 닉네임은 가입 규칙과 다를 수 있다.
  const changedKeys = Object.keys(saved).filter(
    (key) => values[key] !== saved[key]
  );
  const savedPhotoUrl = photoRemoved ? null : profileUrl;
  const hasChanges = changedKeys.length > 0 || photo || photoRemoved;

  const changeHandler = (key) => (e) => {
    const value =
      key === 'phoneNumber' ? formatPhone(e.target.value) : e.target.value;
    const next = { ...values, [key]: value };
    setValues(next);
    setMessage('');
    // 입력하는 동안에는 이미 보이는 오류만 갱신한다
    setErrors((prev) => ({
      ...prev,
      form: '',
      [key]: prev[key] && value !== saved[key] ? validateField(key, next) : '',
    }));
  };

  const selectPhoto = (file) => {
    const error = validatePhoto(file);
    setErrors((prev) => ({ ...prev, photo: error }));
    if (!error) {
      setPhoto({ file, previewUrl: URL.createObjectURL(file) });
      setMessage('');
    }
  };

  const removePhoto = () => {
    setErrors((prev) => ({ ...prev, photo: '' }));
    setMessage('');
    if (photo) {
      setPhoto(null); // 새로 고른 사진만 취소하고 원래 사진으로 돌아간다
    } else {
      setPhotoRemoved(true);
    }
  };

  const save = async () => {
    const changes = {};
    if (values.nickname !== saved.nickname) {
      changes.nickname = values.nickname;
    }
    if (values.phoneNumber !== saved.phoneNumber) {
      changes.phoneNumber = toDigits(values.phoneNumber);
    }
    if (photo) {
      try {
        changes.profileImageKey = await uploadApi.uploadProfilePhoto(
          photo.file
        );
      } catch (error) {
        console.error('프로필 사진 업로드 실패:', error);
        setErrors({ photo: getUploadErrorMessage(error) });
        return;
      }
    } else if (photoRemoved) {
      changes.removeProfileImage = true;
    }

    const result = await updateUserInfo(changes);
    if (result.success) {
      setPhoto(null);
      setPhotoRemoved(false);
      setMessage('저장했습니다.');
    } else if (result.message.includes('중복된 닉네임')) {
      setErrors({ nickname: '이미 사용 중인 닉네임입니다.' });
    } else {
      setErrors({ form: result.message });
    }
  };

  const submitHandler = async (e) => {
    e.preventDefault();
    if (saving) {
      return;
    }
    const nextErrors = Object.fromEntries(
      changedKeys.map((key) => [key, validateField(key, values)])
    );
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      return;
    }

    setSaving(true);
    try {
      await save();
    } finally {
      setSaving(false);
    }
  };

  const fieldProps = (key) => ({
    id: key,
    value: values[key],
    onChange: changeHandler(key),
    error: errors[key],
  });

  return (
    <form className="auth__form" onSubmit={submitHandler} noValidate>
      <PhotoField
        previewUrl={photo?.previewUrl ?? savedPhotoUrl}
        error={errors.photo}
        onSelect={selectPhoto}
        onRemove={removePhoto}
      />
      <AuthField
        id="email"
        label="이메일"
        type="email"
        value={email}
        readOnly
        hint="이메일은 바꿀 수 없습니다"
      />
      <AuthField
        {...fieldProps('nickname')}
        label="닉네임"
        autoComplete="nickname"
        maxLength={10}
        hint="한글이나 영문으로 시작하는 5~10자"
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
      <p className="auth-success" role="status">
        {message}
      </p>
      <button
        type="submit"
        className="hb-button"
        disabled={saving || !hasChanges}
      >
        {saving ? '저장 중' : '저장'}
      </button>
    </form>
  );
};

const ProfileEdit = () => {
  const { isLoggedIn, isLoading } = useContext(AuthContext);
  const { id } = useContext(UserContext);

  if (isLoading) {
    return null;
  }
  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }

  return (
    <AuthLayout>
      <h1>회원 정보 수정</h1>
      {/* 회원 정보를 받은 뒤에 열어야 입력칸에 지금 값이 채워진다 */}
      {id ? <ProfileForm key={id} /> : <p>불러오는 중입니다.</p>}
    </AuthLayout>
  );
};

export default ProfileEdit;
