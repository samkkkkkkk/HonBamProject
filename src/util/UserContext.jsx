import { createContext, useState } from 'react';
import { userAPI } from '@/api/user';

// 사용자 정보 Context
const UserContext = createContext({
  id: '',
  userName: '',
  address: '',
  phoneNumber: '',
  nickname: '',
  userRole: '',
  email: '',
  profileUrl: null,
  loading: false,
  error: null,
  fetchUserInfo: () => {},
  updateUserInfo: (_userData) => {},
  clearUserInfo: () => {},
  fetchProfileImage: () => {},
});

const toUserInfo = (data) => ({
  id: data?.id || '',
  userName: data?.userName || '',
  address: data?.address || '',
  phoneNumber: data?.phoneNumber || '',
  nickname: data?.nickname || '',
  userRole: data?.userRole || '',
  email: data?.email || '',
});

export const UserContextProvider = ({ children }) => {
  const [userInfo, setUserInfo] = useState({
    id: '',
    userName: '',
    address: '',
    phoneNumber: '',
    nickname: '',
    userRole: '',
    email: '',
  });
  const [profileUrl, setProfileUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // 사용자 정보 가져오기
  const fetchUserInfo = async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await userAPI.getUserInfo();

      if (result.success) {
        setUserInfo(toUserInfo(result.data));
      } else {
        setError(result.message || '사용자 정보 요청 실패');
        if (result.status === 401) {
          clearUserInfo();
        }
      }
    } catch (error) {
      console.error('Fetch user info failed:', error);
      setError('사용자 정보를 가져오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const fetchProfileImage = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await userAPI.getUserProfileImage();

      // 에러 플래그가 있으면 즉시 예외
      if (res.error) {
        throw new Error(res.message || '이미지 요청 실패');
      }

      if (typeof res.data === 'string' && res.data.startsWith('http')) {
        setProfileUrl(res.data);
        return;
      }

      const ct = res.headers?.['content-type'] || '';
      if (ct.startsWith('image')) {
        // 기존 blob url 정리
        if (profileUrl) {
          URL.revokeObjectURL(profileUrl);
        }

        const imgUrl = URL.createObjectURL(res.data);
        setProfileUrl(imgUrl);
      } else {
        setProfileUrl(null);
        setError('알 수 없는 이미지 포맷');
      }
    } catch (err) {
      console.error('Fetch profile image failed:', err);
      setProfileUrl(null);
      setError('프로필 이미지 요청 실패');
    } finally {
      setLoading(false);
    }
  };

  // 회원 정보 수정. 바꿀 항목만 받고, 저장되면 메뉴 등 다른 화면에도 바로 반영한다.
  const updateUserInfo = async (changes) => {
    const result = await userAPI.updateUserInfo(changes);
    if (result.success) {
      if (changes.profileImageKey || changes.removeProfileImage) {
        await fetchProfileImage();
      }
      setUserInfo(toUserInfo(result.data));
    }
    return result;
  };

  const clearUserInfo = () => {
    setUserInfo({
      id: '',
      userName: '',
      address: '',
      phoneNumber: '',
      nickname: '',
      userRole: '',
      email: '',
    });
    setProfileUrl(null);
    setError(null);
  };

  const contextValue = {
    ...userInfo,
    profileUrl,
    loading,
    error,
    fetchUserInfo,
    updateUserInfo,
    clearUserInfo,
    fetchProfileImage,
  };

  return (
    <UserContext.Provider value={contextValue}>{children}</UserContext.Provider>
  );
};

export default UserContext;
