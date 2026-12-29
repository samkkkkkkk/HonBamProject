import { useContext, useEffect } from 'react';
import '@/App.css';
import AuthContext, { AuthContextProvider } from '@/util/AuthContext';
import { Route, Routes, Navigate } from 'react-router-dom';
import KakaoLoginHandler from '@/Component/User/KakaoLoginHandler';
import SearchPage from '@/Component/SearchPage/SearchPage';
import Main from '@/Component/mainpage/Main';
import { Navbar } from '@/Component/Navbar/Navbar';
import Recipe from '@/Component/Recipe/Recipe';
import { MapContainer } from '@/Component/SearchPlace/MapContainer';
import PayPage from '@/Component/Payment/PayPage';
import { CheckoutPage } from '@/Component/Toss/Checkout';
import { SuccessPage } from '@/Component/Toss/Success';
import { FailPage } from '@/Component/Toss/Fail';
import Login from '@/Component/User/Login';
import Join from '@/Component/User/Join';
import ProfileEdit from '@/Component/User/ProfileEdit';
import UserContext, { UserContextProvider } from '@/util/UserContext';
import OAuth2Success from './pages/OAuth2Success';
import OAuth2Failure from './pages/OAuth2Fail';
import KakaoMapGuard from './Component/Map/KakaoMapGuard';
import ChatApp from './Component/Chat/ChatApp';
import ChatContext, { ChatProvider } from './util/ChatContext';
import FeedPage from './pages/FeedPage';
import PostDetailPage from './Component/Feed/PostDetailPage';
import FeedTabs from './Component/Feed/FeedTabs';
import SnsProfilePage from './pages/SnsProfilePage';
import NotFoundPage from './pages/NotFoundPage';
import PlaceSearchPage from './pages/PlaceSearchPage';

// 프리미엄 회원만 볼 수 있는 화면
function ProtectedRoute({ element }) {
  const { isLoggedIn, isLoading } = useContext(AuthContext);
  const { id, userRole } = useContext(UserContext);
  const isDenied = isLoggedIn && Boolean(id) && userRole !== 'PREMIUM';

  useEffect(() => {
    if (isDenied) {
      window.alert('프리미엄 회원만 이용 가능합니다!');
    }
  }, [isDenied]);

  // 새로고침하면 로그인 여부와 회원 등급을 서버에서 다시 받는다. 받기 전에 판단하면 엉뚱한 화면으로 보낸다
  if (isLoading) {
    return null;
  }
  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }
  if (!id) {
    return (
      <p className="route-loading" role="status">
        불러오는 중입니다.
      </p>
    );
  }
  return isDenied ? <Navigate to="/Pay" replace /> : element;
}

function App() {
  return (
    <>
      <AuthContextProvider>
        <UserContextProvider>
          <ChatProvider>
            <div>
              <Navbar />
            </div>
            <Routes>
              <Route path="/Pay" element={<PayPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/success" element={<SuccessPage />} />
              <Route path="/fail" element={<FailPage />} />

              <Route path="/modify" element={<ProfileEdit />} />

              <Route path="/login" element={<Login />} />
              <Route path="/Join" element={<Join />} />
              <Route
                path="/MapContainer"
                element={
                  <KakaoMapGuard>
                    <MapContainer />
                  </KakaoMapGuard>
                }
              />
              <Route
                path="/searchPlace"
                element={
                  <KakaoMapGuard>
                    <PlaceSearchPage />
                  </KakaoMapGuard>
                }
              />
              <Route path="/ProfileEdit" element={<ProfileEdit />} />
              <Route
                path="/oauth/redirected/HonBam"
                element={<KakaoLoginHandler />}
              />
              <Route path="/oauth2/success" element={<OAuth2Success />} />
              <Route path="/oauth2/failure" element={<OAuth2Failure />} />

              <Route path="/" element={<Main />}></Route>
              <Route path="/search" element={<SearchPage />}></Route>

              <Route
                path="/recipe"
                element={<ProtectedRoute element={<Recipe />} />}
              />

              {/* 채팅 라우트 */}
              {/* <Route
              path="/chat/*"
              element={<ProtectedRoute element={<ChatApp />} />}
            /> */}

              {/* 테스트 용도라면 보호 안 해도 됨 */}
              <Route path="/chat" element={<ChatApp />} />
              <Route path="/feed" element={<FeedTabs />} />
              <Route path="/sns/posts/:postId" element={<PostDetailPage />} />

              <Route
                path="/sns/profile/:authorId"
                element={<SnsProfilePage />}
              />

              {/* 등록하지 않은 주소 */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </ChatProvider>
        </UserContextProvider>
      </AuthContextProvider>
    </>
  );
}

export default App;
