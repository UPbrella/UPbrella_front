# Upbrella frontend

`upbrella.co.kr` 웹. iOS·Android 앱도 이 웹을 WebView로 띄우므로 모바일 폭(≈390px)이 기본 화면이다. 스택과 스크립트는 `package.json`을 본다.

## 실행

- `pnpm dev`: localhost:3000. 3000 포트만 운영 API CORS를 통과한다
- `VITE_MOCK_MODE=true pnpm dev`: 백엔드 없이 `src/shared/mocks` 응답으로 렌더링. 로그인·관리자 가드도 통과한다. 새 API를 붙이면 mock 응답도 같이 추가한다
- 검증: `pnpm type-check`, `pnpm check`

## 구조 (Feature Sliced Design)

`app → pages → widgets → features → entities → shared` 순서로, 각 레이어는 자기보다 아래 레이어만 import한다. 슬라이스를 만들거나 레이어를 고를 때는 `.claude/skills/fsd-fe/SKILL.md`를 읽는다.

- 라우트는 `src/app/router/routes.ts`의 그룹으로 헤더·로그인 여부가 정해진다. `LAYOUT_ROUTES`(헤더), `PRIVATE_LAYOUT_ROUTES`(헤더 + 로그인), `NOT_LAYOUT_ROUTES`(헤더 없음 + 로그인, 대여·반납 폼 전용), `ADMIN_ROUTES`(관리자 탭)
- 코드 주석은 한국어로 쓴다
- 문구는 `t()`로 넣는다. 원본은 `translations.csv`이고 `pnpm i18n:generate`가 `locales/*.json`을 만든다. json을 직접 고치면 다음 생성 때 사라진다

## 디자인 시스템

새 화면은 비슷한 기존 화면을 먼저 열어 같은 컴포넌트와 클래스로 조립한다. 별도 디자인 토큰 문서는 없고, 아래 기준 파일이 곧 디자인 시스템이다.

### Tailwind 단위

`tailwind.config.js`는 일부 유틸리티만 px 스케일로 바꿨다.

- px 스케일(숫자 = px): `p-*`, `m-*`, `w-*`, `h-*`, `min-*`, `max-*`, `rounded-*`, `text-*`, `leading-*`. 예: `p-20` = 20px
- 기본 rem 스케일(숫자 × 4px): `gap-*`, `space-x/y-*`, `top/left/inset-*`, `translate-*` 등 나머지. 예: `gap-4` = 16px, `gap-16` = 64px

`p-20` 옆에 `gap-20`을 쓰면 80px이 된다. gap을 px로 맞추려면 4로 나눈 값(`gap-3` = 12px)이나 `gap-[12px]`를 쓴다.

### 색·글자

- 색은 config의 토큰만 쓴다: `primary-100~700`(브랜드 주황, 기본 `primary-500`), `gray-100~700`, `black`, `red`. hex 직접 지정은 MUI `sx` 등 Tailwind가 닿지 않는 곳에서만 쓴다
- 본문 `text-gray-700`, 라벨·보조 `text-gray-600`, 비활성 `text-gray-500`, 강조 `text-primary-700`
- 크기는 `text-{px}` + `leading-{px}` 쌍으로 쓴다: 14/20, 15/22, 16/24, 24/36, 32/40

### 사용자 화면

기준: `src/pages/mypage/ui/` (`MypageRentCard.tsx`, `MypageRentSection.tsx`, `MypageInfoSection.tsx`), `src/features/rent-form/ui/FormButton.tsx`, `src/pages/campaign/CampaignPage.tsx`

- 페이지 제목: `text-black text-24 font-semibold leading-36` (데스크톱 전용 제목은 `text-32 leading-40`)
- 카드: `p-20`~`p-24 border border-solid border-gray-200 rounded-12 bg-white`. 강조 카드는 `bg-primary-100 border-primary-300`
- 주 버튼: `w-full h-48 bg-primary-500 rounded-8 text-white text-16 leading-24 font-semibold`, 비활성 `bg-primary-200`
- 입력: `w-full h-48 rounded-8 px-12 border border-solid border-gray-300 text-15 text-gray-700`
- 빈 상태: `shared/ui/EmptyArea`
- 바깥 좌우 여백은 `MainLayout`이 준다. 페이지 루트에는 세로 여백만 둔다
- 반응형: 모바일 1단이 기본이고 `xl:`(1025px 이상)에서 2단으로 바꾼다. 왼쪽 고정폭 요약·카메라, 오른쪽 `flex-1` 본문 (마이페이지, `CampaignPage`, `QrScanPage`). 루트 폭은 `max-w-[480px]~[600px] xl:max-w-[1040px]`. `lg:`는 1024px **이하** 미디어쿼리라 데스크톱 전용 스타일에 쓰지 않는다

### 관리자 화면

기준: `src/pages/admin/locker/ui/LockerAdminPage.tsx` + `LockerModal.tsx`, `src/pages/campaign/AdminBannerPage.tsx`

- 머리: `shared/ui/ContentsTitle` + MUI `Button variant="contained"`(추가·저장) / `"outlined"`(보조)
- 목록: `shared/ui/DataTable`의 `CssDataTable` + primereact `Column`. 행 클릭 → 수정 모달
- 생성·수정: `shared/ui/Modal`(`CustomModal`) 안에 `StoreFormWrapper` 행 + MUI `TextField`·`Switch`·`SelectBox`. 하단 버튼은 수정 / 삭제(`color="error"`) 또는 추가
- 로딩: MUI `CircularProgress`(`#E86F52`) + 문구, 실패: 가운데 문구
- 관리자 화면 색은 MUI 기본 파랑이다. 사용자 화면의 `primary-*` 주황과 섞지 않는다

### 확인

UI를 바꾸면 mock 모드로 띄워 바꾼 화면과 기준 화면을 같은 폭(모바일 430px, 관리자는 데스크톱 1280px도)으로 캡처해 나란히 비교한다. 간격·글자 크기·버튼 모양이 기준과 같아질 때까지 고친다.
