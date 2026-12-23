# HonBam Web

홈텐딩(Home-tending)을 즐기는 사람들이 게시물을 공유하고 실시간으로 대화하는 소셜 플랫폼 **혼밤**의 웹 클라이언트입니다.

![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?style=flat-square&logo=vite&logoColor=white)
![STOMP](https://img.shields.io/badge/STOMP-SockJS-010101?style=flat-square)
![MUI](https://img.shields.io/badge/MUI-5-007FFF?style=flat-square&logo=mui&logoColor=white)

설계 결정, 아키텍처, 트러블슈팅은 [백엔드 저장소(HonBam-api)](https://github.com/samkkkkkkk/HonBam-api)에 정리했습니다.

---

## 주요 화면

**실시간 채팅**

![두 사용자가 메시지를 주고받고, 읽으면 안 읽음 표시가 사라지는 화면](assets/readme/chat.gif)

왼쪽과 오른쪽은 서로 다른 계정입니다. 메시지 옆의 숫자는 아직 읽지 않은 사람 수입니다.

| SNS 피드 | 칵테일 레시피 |
|---|---|
| ![팔로우한 사람의 게시물이 보이는 피드](assets/readme/feed.png) | ![드라이마티니 레시피 상세](assets/readme/recipe.png) |

| 구독 결제 | 로그인 |
|---|---|
| ![구독 기간과 결제 방법을 고르는 화면](assets/readme/payment.png) | ![이메일, 네이버, 카카오 로그인 화면](assets/readme/login.png) |

로컬에서 데모 데이터로 실행한 화면입니다.

| 화면 | 경로 | 내용 |
|---|---|---|
| 메인 | `/` | 서비스 소개, 오늘의 인증샷 |
| 로그인 · 회원가입 | `/login`, `/Join` | 이메일 로그인, Kakao · Naver 소셜 로그인 |
| SNS | `/feed` | 팔로잉 피드, 내 게시물, 탐색 |
| 채팅 | `/chat` | 1:1 · 그룹 · 오픈 채팅, 사람 검색과 초대, 파일 전송, 읽음 표시 |
| 레시피 | `/recipe` | 칵테일 레시피 조회 · 검색 (프리미엄 회원) |
| 맛집 검색 | `/searchPlace` | 카카오 지도로 장소 검색 |
| 추천 맛집 | `/naverSearchHotPlace` | 지도에서 추천 맛집 보기 (프리미엄 회원) |
| 구독 | `/Pay` | 프리미엄 구독 상품, Toss Payments 결제 |

전체 경로는 [`src/App.jsx`](src/App.jsx)에서 볼 수 있습니다. WebSocket 연결과 티켓 인증은 [`src/config/stompClient.js`](src/config/stompClient.js)에 있습니다.

---

## 시작하기

**준비물**: Node.js 20.19 이상 또는 22.12 이상, 실행 중인 [백엔드 서버](https://github.com/samkkkkkkk/HonBam-api#시작하기)

```bash
git clone https://github.com/samkkkkkkk/HonBamProject.git
cd HonBamProject
npm ci
```

프로젝트 루트에 `.env` 파일을 만듭니다.

```dotenv
VITE_API_BASE_URL=http://localhost:8181
VITE_APP_KAKAO_KEY=카카오_JavaScript_키
```

| 변수 | 필수 | 설명 |
|---|---|---|
| `VITE_API_BASE_URL` | 예 | 백엔드 주소. 없으면 앱이 실행되지 않습니다. |
| `VITE_APP_KAKAO_KEY` | 지도를 쓸 때 | 카카오 지도 JavaScript 키 |

API 경로는 [`src/config/host-config.js`](src/config/host-config.js)에 기본값이 있어 따로 설정하지 않아도 됩니다. `VITE_`로 시작하는 값은 브라우저에 공개될 수 있으므로 비밀키를 넣지 마세요.

```bash
npm run dev
```

http://localhost:3000 으로 접속합니다. 개발 서버는 `/api`와 `/ws-chat` 요청을 `http://localhost:8181`로 전달합니다.

| 명령 | 용도 |
|---|---|
| `npm run dev` | 개발 서버 실행 |
| `npm run build` | `dist/`에 배포용 파일 생성 |
| `npm run preview` | 빌드 결과 미리 보기 |

---

## 커밋 메시지 규약

커밋 메시지는 아래 단어 중 하나로 시작합니다. 첫 글자는 대문자로 씁니다.

| 단어 | 용도 |
|---|---|
| `Fix` | 버그 수정, 에러 해결 |
| `Add` | 파일, 기능, 함수 추가 |
| `Delete` | 파일 삭제 |
| `Refactor` | 기존 코드 개선 · 보완 |
| `Move` | 코드 내용은 그대로 두고 파일 위치나 이름 변경 |
