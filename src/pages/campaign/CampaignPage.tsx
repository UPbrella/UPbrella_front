import { FormEvent, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { $axios } from "@/shared/api";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import type { TApiResponse } from "@/shared/model/types";
export type Settings = { title: string; enabled: boolean; returnDeadlineDays: number };
export type Award = {
  id: number;
  mission: string;
  awardedAt: string;
  userId: number;
  amount: number;
};
type Dashboard = {
  settings: Settings;
  balance: number;
  stampLimit?: number;
  rewardThreshold?: number;
  rewardEligible?: boolean;
  missions: {
    code: string;
    title: string;
    description: string;
    completed: boolean;
    awardCount?: number;
  }[];
  ledger: Award[];
};
const SCORES = [1, 2, 3, 4, 5];
const FEEDBACK_MAX_LENGTH = 1000;
const FIELD_CLASS =
  "w-full h-48 rounded-8 px-12 border border-solid border-gray-300 text-15 text-gray-700 bg-white";
const TEXTAREA_CLASS =
  "w-full min-h-[120px] py-12 rounded-8 px-12 border border-solid border-gray-300 text-15 text-gray-700 bg-white";
const QR_LINK_CLASS =
  "w-full h-48 flex items-center justify-center rounded-8 border border-solid border-primary-500 text-primary-500 text-16 font-semibold";

export default function CampaignPage() {
  const client = useQueryClient();
  const [easeOfUse, setEase] = useState(5),
    [satisfaction, setSatisfaction] = useState(5),
    [feedback, setFeedback] = useState("");
  const { data, isLoading, isError } = useQuery({
    queryKey: ["campaign"],
    queryFn: async () => (await $axios.get<TApiResponse<Dashboard>>("/campaign")).data.data,
    staleTime: 0,
  });
  const submit = useMutation({
    mutationFn: () => $axios.post("/campaign/survey", { easeOfUse, satisfaction, feedback }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["campaign"] });
      toast.success("설문을 제출했습니다.");
    },
    onError: () => toast.error("설문을 제출하지 못했습니다. 다시 시도해 주세요."),
  });
  if (isLoading) {
    return <p className="p-20 text-gray-700 text-16 leading-24">스탬프를 불러오는 중...</p>;
  }

  if (isError || !data) {
    return (
      <p className="p-20 text-gray-700 text-16 leading-24" role="alert">
        스탬프를 불러오지 못했습니다.
      </p>
    );
  }

  return (
    <main className="mx-auto max-w-[600px] w-full py-20 flex flex-col gap-5 xl:max-w-[1040px] xl:py-40">
      <h1 className="text-black text-24 font-semibold leading-36 xl:text-32 xl:leading-40">
        {data.settings.title}
      </h1>

      {/* 데스크톱: 왼쪽 요약 카드 고정 + 오른쪽 미션·설문 (마이페이지와 같은 2단) */}
      <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:gap-8">
        <aside className="flex flex-col gap-5 xl:sticky xl:top-20 xl:w-[360px] xl:shrink-0">
          <div className="p-24 border border-solid rounded-12 bg-primary-100 border-primary-300 text-gray-700">
            <p className="text-gray-600 text-16 font-semibold leading-24">나의 스탬프</p>
            <strong className="text-primary-700 text-32 font-semibold leading-40">
              {data.balance}개
            </strong>
            {data.rewardThreshold != null && data.stampLimit != null && (
              <>
                <p className="text-15 leading-22">
                  스탬프 {data.rewardThreshold}개 달성 시 업브렐라 제휴 카페 쿠폰을 1인 1회
                  지급합니다.
                </p>
                <p className="text-15 leading-22">
                  전체 미션을 합쳐 1인 최대 {data.stampLimit}개까지 적립할 수 있습니다.
                </p>
                {data.rewardEligible && (
                  <p className="text-15 leading-22 text-primary-700 font-semibold">
                    쿠폰 지급 기준을 달성했어요.
                  </p>
                )}
              </>
            )}
          </div>

          <Link className={`${QR_LINK_CLASS} hidden xl:flex`} to="/qr-scan">
            우산 QR 스캔하기
          </Link>
        </aside>

        <div className="flex flex-col gap-5 xl:flex-1 xl:min-w-0">
          {!data.settings.enabled && (
            <p className="text-gray-700 text-16 leading-24">
              스탬프 투어가 아직 시작되지 않았습니다.
            </p>
          )}

          <div className="flex flex-col gap-5 xl:grid xl:grid-cols-3 xl:gap-4">
            {data.missions.map((m) => (
              <article
                key={m.code}
                className="p-20 border border-solid border-gray-200 rounded-12 bg-white flex flex-col gap-1"
              >
                <div className="flex justify-between items-center">
                  <h2 className="text-black text-16 font-semibold leading-24">{m.title}</h2>
                  {m.awardCount == null &&
                    (m.completed ? (
                      <span className="text-primary-700 text-14 font-semibold">완료</span>
                    ) : (
                      <span className="text-gray-500 text-14">미완료</span>
                    ))}
                </div>
                <p className="text-gray-600 text-15 leading-22">{m.description}</p>
                {m.awardCount != null && (
                  <p className="text-primary-700 text-14 font-semibold">
                    지금까지 {m.awardCount}회 적립
                  </p>
                )}
              </article>
            ))}
          </div>

          {data.settings.enabled && !data.missions.find((m) => m.code === "SURVEY")?.completed && (
            <form
              className="p-20 border border-solid border-gray-200 rounded-12 bg-white flex flex-col gap-4"
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                submit.mutate();
              }}
            >
              <h2 className="text-black text-16 font-semibold leading-24">1분 설문</h2>

              <label className="block">
                <span className="block text-gray-700 text-15 leading-22 mb-4">
                  대여·반납은 쉬웠나요?
                </span>
                <select
                  className={FIELD_CLASS}
                  value={easeOfUse}
                  onChange={(e) => setEase(Number(e.target.value))}
                >
                  {SCORES.map((n) => (
                    <option key={n} value={n}>
                      {n}점
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="block text-gray-700 text-15 leading-22 mb-4">
                  서비스에 얼마나 만족하셨나요?
                </span>
                <select
                  className={FIELD_CLASS}
                  value={satisfaction}
                  onChange={(e) => setSatisfaction(Number(e.target.value))}
                >
                  {SCORES.map((n) => (
                    <option key={n} value={n}>
                      {n}점
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="block text-gray-700 text-15 leading-22 mb-4">의견 (선택)</span>
                <textarea
                  className={TEXTAREA_CLASS}
                  maxLength={FEEDBACK_MAX_LENGTH}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                />
              </label>

              <button
                type="submit"
                disabled={submit.isPending}
                className={`w-full h-48 rounded-8 text-white text-16 leading-24 font-semibold ${
                  submit.isPending ? "bg-primary-200" : "bg-primary-500"
                }`}
              >
                {submit.isPending ? "제출 중..." : "설문 제출하기"}
              </button>
            </form>
          )}
        </div>
      </div>

      <Link className={`${QR_LINK_CLASS} xl:hidden`} to="/qr-scan">
        우산 QR 스캔하기
      </Link>
    </main>
  );
}
