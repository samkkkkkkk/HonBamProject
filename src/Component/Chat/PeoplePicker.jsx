import { useEffect, useRef, useState } from 'react';
import { chatApi } from '@/api/chat';
import bambam from '@/assets/bambam.png';

const SEARCH_DELAY_MS = 250;

const Avatar = ({ person }) => {
  const [failed, setFailed] = useState(false);

  return (
    <span className="chat-people__avatar" aria-hidden="true">
      {person.profileImageUrl && !failed ? (
        <img
          src={person.profileImageUrl}
          alt=""
          onError={() => setFailed(true)}
        />
      ) : (
        [...person.nickname][0]?.toUpperCase()
      )}
    </span>
  );
};

/**
 * 닉네임으로 사람을 찾아 고른다. 새 채팅방과 초대 화면이 함께 쓴다.
 * roomUuid를 주면 그 방에 이미 있는 사람은 고를 수 없게 표시한다.
 */
const PeoplePicker = ({ roomUuid, picked, onChange }) => {
  const [keyword, setKeyword] = useState('');
  const [result, setResult] = useState(null); // { keyword, people } 또는 { error }
  const [retryCount, setRetryCount] = useState(0);
  const searchRef = useRef(null);
  const trimmed = keyword.trim();

  useEffect(() => {
    let cancelled = false; // 늦게 온 이전 검색 결과가 새 결과를 덮지 않게 한다
    const timer = setTimeout(
      async () => {
        const res = await chatApi.findInvitees(trimmed, roomUuid);
        if (cancelled) {
          return;
        }
        setResult(
          res.success
            ? {
                keyword: trimmed,
                people: res.data.map((p) => ({
                  ...p,
                  nickname: p.nickname || '닉네임 없음',
                })),
              }
            : { error: res.message }
        );
      },
      trimmed ? SEARCH_DELAY_MS : 0
    );
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [trimmed, roomUuid, retryCount]);

  const isPicked = (person) => picked.some((p) => p.userId === person.userId);

  const toggle = (person) =>
    onChange(
      isPicked(person)
        ? picked.filter((p) => p.userId !== person.userId)
        : [...picked, person]
    );

  const unpick = (person) => {
    toggle(person);
    searchRef.current.focus(); // 누른 버튼이 사라지므로 포커스를 옮긴다
  };

  const renderResult = () => {
    if (!result) {
      return (
        <p className="chat-people__empty" role="status">
          불러오는 중입니다.
        </p>
      );
    }
    if (result.error) {
      return (
        <div className="chat-people__empty" role="alert">
          <p>{result.error}</p>
          <button
            type="button"
            className="hb-button hb-button--line hb-button--small"
            onClick={() => {
              setResult(null);
              setRetryCount((n) => n + 1);
            }}
          >
            다시 불러오기
          </button>
        </div>
      );
    }
    if (result.people.length === 0) {
      return (
        <div className="chat-people__empty" role="status">
          <img src={bambam} alt="" />
          <p>
            {result.keyword
              ? '그 닉네임을 쓰는 회원이 없습니다.'
              : '닉네임을 검색해 대화할 사람을 찾아보세요.'}
          </p>
        </div>
      );
    }
    return (
      <>
        {!result.keyword && (
          <p className="chat-people__label">팔로우하는 사람</p>
        )}
        <ul>
          {result.people.map((person) => (
            <li key={person.userId}>
              <label>
                <Avatar person={person} />
                <span className="chat-people__name">{person.nickname}</span>
                {person.joined ? (
                  <small>참여 중</small>
                ) : (
                  <input
                    type="checkbox"
                    checked={isPicked(person)}
                    onChange={() => toggle(person)}
                  />
                )}
              </label>
            </li>
          ))}
        </ul>
      </>
    );
  };

  return (
    <>
      <input
        ref={searchRef}
        type="search"
        className="chat-dialog__input"
        placeholder="닉네임으로 찾기"
        aria-label="닉네임으로 찾기"
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
        // 검색 중에 누른 Enter로 초대가 보내지지 않게 한다
        onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
      />
      {picked.length > 0 && (
        <div className="chat-picked">
          {picked.map((person) => (
            <button
              key={person.userId}
              type="button"
              aria-label={`${person.nickname} 선택 해제`}
              onClick={() => unpick(person)}
            >
              {person.nickname} ×
            </button>
          ))}
        </div>
      )}
      <div className="chat-people">{renderResult()}</div>
    </>
  );
};

export default PeoplePicker;
