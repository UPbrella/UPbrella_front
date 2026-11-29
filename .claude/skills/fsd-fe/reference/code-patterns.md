# 코드 패턴

실제 예시 파일을 먼저 연다. 아래는 요약이다.

- entity 전체: `src/entities/store/` (`api/store-api.ts`, `api/store.queries.ts`, `model/types.ts`, `index.ts`)
- 전역 상태: `src/features/auth/model/auth-store.ts` (zustand + persist)
- 관리자 목록 + 모달: `src/pages/admin/locker/ui/LockerAdminPage.tsx`, `LockerModal.tsx`

## API 함수 (`entities/{name}/api/{name}-api.ts`)

```ts
import { $axios } from "@/shared/api";
import type { TApiResponse } from "@/shared/model/types";
import type { TStoreAllRes } from "../model/types";

const API = {
  ADMIN_STORES: (id?: number) => (id ? `/admin/stores/${id}` : `/admin/stores`),
};

export const getStores = async () => {
  const { data } = await $axios.get<TApiResponse<TStoreAllRes>>(API.ADMIN_STORES());
  return data;
};
```

## Query hook (`entities/{name}/api/{name}.queries.ts`)

```ts
export const STORE_QUERY_KEYS = {
  stores: (storeId?: number) => ["stores", storeId],
} as const;

export const useGetStores = () => {
  return useQuery({
    queryKey: [...STORE_QUERY_KEYS.stores()],
    queryFn: () => getStores(),
    select: (res) => res.data.stores,
  });
};

export const usePatchStoreActive = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: patchStoreActive,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...STORE_QUERY_KEYS.stores()] }),
    onError: () => {
      toast.error(i18n.t("admin.store.toast.imageRequired"));
    },
  });
};
```

hook 밖(queries 파일)에서 문구가 필요하면 `i18n.t()`, 컴포넌트에서는 `useTranslation()`의 `t()`.

## 전역 상태 (zustand)

```ts
export const useAuthStore = create<TAuthState>()(
  persist(
    (set) => ({
      isLogin: false,
      setIsLogin: (isLogin) => set({ isLogin }),
    }),
    { name: "upbrella-auth" }
  )
);
```

서버 데이터는 TanStack Query에 두고, zustand에는 클라이언트 상태만 둔다.

## Public API (`index.ts`)

```ts
export { useGetStores, STORE_QUERY_KEYS } from "./api/store.queries";
export type { TStoreAllRes } from "./model/types";
```

## 네이밍

| 대상 | 규칙 | 예 |
|------|------|----|
| 컴포넌트 파일 | PascalCase | `LockerModal.tsx` |
| API 파일 | kebab + `-api` | `store-api.ts` |
| query 파일 | `{name}.queries.ts` | `store.queries.ts` |
| query key | `{NAME}_QUERY_KEYS` | `STORE_QUERY_KEYS` |
| query hook | `useGet*` / `usePost*` / `usePatch*` / `useDelete*` | `useGetStores` |
| 타입 | `T` 접두사 | `TStoreListDetail` |
| zustand store | `use*Store` | `useAuthStore` |
