import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './PlaceSearchPage.module.css';

// 지도를 불러오지 못했으면 KakaoMapGuard가 이 화면을 그리지 않는다
const maps = window.kakao?.maps;
const FOOD = 'FD6'; // 카카오 장소 분류 중 음식점
const NO_RESULT = { status: 'idle', query: '', places: [], page: 1, pages: 1 };

// 번호가 적힌 마커. 고른 가게는 색을 반대로 칠한다.
const createMarkerImage = (number, selected) => {
  const [fill, text] = selected
    ? ['#2a1620', '#f8d0e0']
    : ['#f8d0e0', '#2a1620'];
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="40">' +
    `<path d="M16 39S31 24 31 15.5a15 15 0 0 0-30 0C1 24 16 39 16 39Z" fill="${fill}" stroke="#2a1620" stroke-width="1.5"/>` +
    `<text x="16" y="21" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="700" fill="${text}">${number}</text>` +
    '</svg>';

  return new maps.MarkerImage(
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
    new maps.Size(32, 40),
    { offset: new maps.Point(16, 39) }
  );
};

// '음식점 > 한식 > 국밥' → '국밥'
const getCategory = (place) => place.category_name.split(' > ').pop();

const getDistance = ({ distance }) => {
  if (!distance) {
    return '';
  }
  return distance < 1000 ? `${distance}m` : `${(distance / 1000).toFixed(1)}km`;
};

const PlaceSearchPage = () => {
  const mapElRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const positionRef = useRef(null); // 내 위치. 허용하지 않으면 null
  const paginationRef = useRef(null);
  const searchNoRef = useRef(0); // 마지막 검색의 번호

  const [keyword, setKeyword] = useState('');
  const [blank, setBlank] = useState(false);
  const [result, setResult] = useState(NO_RESULT);
  const [selectedId, setSelectedId] = useState(null);
  const [overlayEl] = useState(() => document.createElement('div'));

  const { status, query, places, page, pages } = result;
  const selectedIndex = places.findIndex((place) => place.id === selectedId);
  const selected = places[selectedIndex];

  // 지도 생성
  useEffect(() => {
    const mapEl = mapElRef.current;
    const map = new maps.Map(mapEl, {
      center: new maps.LatLng(37.5760222, 126.9769),
      level: 3,
    });
    mapRef.current = map;
    maps.event.addListener(map, 'click', () => setSelectedId(null));

    // 지도 영역의 크기가 바뀌면 알려야 빈 부분이 생기지 않는다
    const observer = new ResizeObserver(() => map.relayout());
    observer.observe(mapEl);

    return () => {
      observer.disconnect();
      mapEl.replaceChildren();
    };
  }, []);

  // 내 위치
  useEffect(() => {
    let left = false;
    navigator.geolocation?.getCurrentPosition(({ coords }) => {
      if (left) {
        return;
      }
      positionRef.current = new maps.LatLng(coords.latitude, coords.longitude);
      // 위치를 늦게 허용했을 때 이미 나온 검색 결과에서 지도를 옮기지 않는다
      if (searchNoRef.current === 0) {
        mapRef.current.setCenter(positionRef.current);
      }
    });
    return () => {
      left = true;
    };
  }, []);

  // 검색 결과가 바뀌면 이전 마커를 지우고 새로 그린다
  useEffect(() => {
    if (places.length === 0) {
      return undefined;
    }

    const map = mapRef.current;
    const bounds = new maps.LatLngBounds();
    const markers = places.map((place, index) => {
      const position = new maps.LatLng(place.y, place.x);
      bounds.extend(position);
      const marker = new maps.Marker({
        map,
        position,
        title: place.place_name,
        image: createMarkerImage(index + 1, false),
      });
      maps.event.addListener(marker, 'click', () => setSelectedId(place.id));
      return marker;
    });
    markersRef.current = markers;

    map.relayout();
    map.setBounds(bounds, 60, 40, 30, 40); // 마커가 잘리지 않게 위쪽을 더 비운다
    listRef.current.scrollTop = 0;

    return () => markers.forEach((marker) => marker.setMap(null));
  }, [places]);

  // 고른 가게를 지도와 목록에서 함께 보여 준다
  useEffect(() => {
    if (selectedIndex < 0) {
      return undefined;
    }

    const marker = markersRef.current[selectedIndex];
    marker.setImage(createMarkerImage(selectedIndex + 1, true));
    marker.setZIndex(1);
    const overlay = new maps.CustomOverlay({
      map: mapRef.current,
      position: marker.getPosition(),
      content: overlayEl,
      yAnchor: 1,
      zIndex: 2,
      clickable: true,
    });
    mapRef.current.panTo(marker.getPosition());
    listRef.current.children[selectedIndex].scrollIntoView({
      block: 'nearest',
    });

    return () => {
      marker.setImage(createMarkerImage(selectedIndex + 1, false));
      marker.setZIndex(0);
      overlay.setMap(null);
    };
  }, [places, selectedIndex, overlayEl]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextQuery = keyword.trim();
    if (!nextQuery) {
      setBlank(true);
      inputRef.current.focus();
      return;
    }

    searchNoRef.current += 1;
    const searchNo = searchNoRef.current;
    setSelectedId(null);
    setResult((prev) => ({ ...prev, status: 'loading' }));

    // 페이지를 넘길 때도 같은 함수가 다시 호출된다
    const showResult = (data, resultStatus, pagination) => {
      // 그 사이 새로 검색했으면 늦게 온 응답은 버린다
      if (searchNo !== searchNoRef.current) {
        return;
      }
      if (resultStatus === maps.services.Status.OK) {
        paginationRef.current = pagination;
        setResult({
          status: 'ok',
          query: nextQuery,
          places: data,
          page: pagination.current,
          pages: pagination.last,
        });
        return;
      }
      setResult({
        ...NO_RESULT,
        status:
          resultStatus === maps.services.Status.ZERO_RESULT ? 'empty' : 'error',
        query: nextQuery,
      });
    };

    // 내 위치를 알려 주면 가까운 곳이 먼저 나온다. 반경은 제한하지 않는다.
    // 제한하면 다른 지역을 검색했을 때(예: 광화문 맛집) 근처의 엉뚱한 가게가 나온다.
    new maps.services.Places().keywordSearch(nextQuery, showResult, {
      category_group_code: FOOD,
      ...(positionRef.current && { location: positionRef.current }),
    });
  };

  const goToPage = (nextPage) => {
    setSelectedId(null);
    setResult((prev) => ({ ...prev, status: 'loading' }));
    paginationRef.current.gotoPage(nextPage);
  };

  const getMessage = () => {
    if (blank) {
      return '검색어를 입력해 주세요.';
    }
    switch (status) {
      case 'loading':
        return '찾는 중...';
      case 'ok':
        return `'${query}' 검색 결과`;
      case 'empty':
        return `'${query}'에 맞는 음식점이 없습니다. 지역이나 메뉴를 바꿔 찾아보세요.`;
      case 'error':
        return '검색하지 못했습니다. 잠시 후 다시 시도해 주세요.';
      default:
        return '위치를 허용하면 가까운 곳부터 보여 드립니다.';
    }
  };

  return (
    <main className={`${styles.page} ${places.length ? styles.hasPlaces : ''}`}>
      <form className={styles.search} role="search" onSubmit={handleSubmit}>
        <h1 className={styles.title}>맛집 검색</h1>
        <div className={styles.searchRow}>
          <input
            ref={inputRef}
            className={styles.input}
            type="search"
            aria-label="지역, 메뉴, 가게 이름"
            placeholder="예: 광화문 국밥"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setBlank(false);
            }}
          />
          <button type="submit" className="hb-button">
            검색
          </button>
        </div>
      </form>

      <section className={styles.results} aria-label="검색 결과">
        <p className={styles.message} role="status">
          {getMessage()}
        </p>

        {places.length > 0 && (
          <ol ref={listRef} className={styles.list}>
            {places.map((place, index) => (
              <li
                key={place.id}
                className={`${styles.place} ${index === selectedIndex ? styles.selected : ''}`}
              >
                <button
                  type="button"
                  className={styles.placeButton}
                  aria-pressed={index === selectedIndex}
                  onClick={() => setSelectedId(place.id)}
                >
                  <span className={styles.number}>{index + 1}</span>
                  <span className={styles.info}>
                    <strong className={styles.name}>{place.place_name}</strong>
                    <span className={styles.sub}>
                      {[getCategory(place), getDistance(place)]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                    <span>{place.road_address_name || place.address_name}</span>
                  </span>
                </button>
                <div className={styles.links}>
                  {place.phone && (
                    <a href={`tel:${place.phone}`}>{place.phone}</a>
                  )}
                  <a href={place.place_url} target="_blank" rel="noreferrer">
                    상세 보기
                  </a>
                </div>
              </li>
            ))}
          </ol>
        )}

        {pages > 1 && (
          <nav className={styles.pages} aria-label="검색 결과 페이지">
            {Array.from({ length: pages }, (_, index) => index + 1).map(
              (number) => (
                <button
                  key={number}
                  type="button"
                  aria-current={number === page ? 'page' : undefined}
                  disabled={number === page || status === 'loading'}
                  onClick={() => goToPage(number)}
                >
                  {number}
                </button>
              )
            )}
          </nav>
        )}
      </section>

      <div ref={mapElRef} className={styles.map} />

      {selected &&
        createPortal(
          <div className={styles.overlay}>
            <div className={styles.overlayBox}>
              <strong>{selected.place_name}</strong>
              <a href={selected.place_url} target="_blank" rel="noreferrer">
                상세 보기
              </a>
            </div>
          </div>,
          overlayEl
        )}
    </main>
  );
};

export default PlaceSearchPage;
