// 서버 오류 응답은 문자열이거나 { errorCode, message } 형태다.
// 프록시가 돌려주는 HTML 오류 페이지는 화면에 보여 주지 않는다.
export const getErrorMessage = (error, fallback) => {
  const data = error?.response?.data;
  const message = typeof data === 'string' ? data : data?.message;
  return message && !message.trimStart().startsWith('<') ? message : fallback;
};
