---
name: fsd-fe
description: Upbrella frontend Feature Sliced Design 가이드. 새 page·widget·feature·entity를 만들거나, API 호출·query·mutation을 추가하거나, 코드가 어느 레이어에 들어갈지 정하거나, import 경계를 정리할 때 사용한다.
---

# Upbrella FSD

레이어 위계와 디자인 규칙의 요약은 `AGENTS.md`에 있다. 이 스킬은 슬라이스를 실제로 만들 때 필요한 세부를 담는다.

## 구조

```
src/
├── app/       # 진입점, provider, router(routes.ts·guards), layouts
├── pages/     # 라우트 단위 조합. 한 페이지 전용 로직도 여기
├── widgets/   # 여러 페이지가 쓰는 큰 UI 블록 (header, naver-map, footer)
├── features/  # 2곳 이상에서 쓰는 사용자 행동 (auth, rent-form, admin-*)
├── entities/  # 도메인 데이터 + 조회/변경 hook (store, umbrella, user, rent, feedback, locker)
└── shared/    # 비즈니스 무관 (api, ui, lib, hooks, model, constants, mocks)
```

## 레이어 결정

| 상황 | 위치 |
|------|------|
| `$axios`, `TApiResponse` | `shared/api`, `shared/model/types` |
| 도메인 무관 재사용 UI (Modal, EmptyArea, DataTable) | `shared/ui` |
| 도메인 타입, API 함수, `useGet*`/`usePatch*` hook | `entities/{name}` |
| 2페이지 이상에서 쓰는 행동·폼 | `features/{action}` |
| 한 페이지에서만 쓰는 로직·컴포넌트 | `pages/{page}/ui` |
| 라우트 등록, 가드, 레이아웃 | `app/` |

feature는 2곳 이상에서 재사용될 때만 만든다. 아니면 page 슬라이스에 둔다.

## 새 entity 체크리스트

- [ ] `model/types.ts`: 도메인 타입 (`T` 접두사)
- [ ] `api/{name}-api.ts`: `API` 경로 상수 + `$axios` 함수
- [ ] `api/{name}.queries.ts`: `{NAME}_QUERY_KEYS` + `useGet*`/`usePatch*` hook (TanStack Query v5)
- [ ] mutation 성공 시 `invalidateQueries`, 결과는 `react-hot-toast`
- [ ] `index.ts`: 외부에 공개할 것만 export
- [ ] mock 모드에서도 보이게 `shared/mocks`에 응답 추가

## 새 페이지 체크리스트

- [ ] `app/router/routes.ts`의 알맞은 그룹에 등록 (헤더 필요 여부, 로그인 필요 여부로 결정)
- [ ] 관리자 페이지면 `ADMIN_ROUTES_URL` + `AdminMenu` 탭
- [ ] 비슷한 기존 페이지를 골라 같은 컴포넌트·클래스로 조립 (`AGENTS.md` 디자인 시스템)
- [ ] 문구는 `t()`로 넣고 키는 `translations.csv`에 추가 → `pnpm i18n:generate`

## 참고 (필요할 때만)

- 코드 예시 (API, query hook, zustand store, index.ts, 네이밍) → [code-patterns.md](./reference/code-patterns.md)
- import 위반 예시, 슬라이스 간 조합(slot·props) → [import-rules.md](./reference/import-rules.md)
