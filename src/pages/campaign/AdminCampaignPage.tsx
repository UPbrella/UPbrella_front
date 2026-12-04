import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Column } from "primereact/column";
import { Button, CircularProgress, Switch, TextField } from "@mui/material";
import { $axios } from "@/shared/api";
import { toast } from "react-hot-toast";
import type { TApiResponse } from "@/shared/model/types";
import ContentsTitle from "@/shared/ui/ContentsTitle";
import { CssDataTable } from "@/shared/ui/DataTable";
import StoreFormWrapper from "@/pages/admin/store/ui/StoreFormWrapper";
import type { Settings, Award } from "./CampaignPage";

const TITLE_MAX_LENGTH = 100;
const MIN_DEADLINE_DAYS = 1;
const MAX_DEADLINE_DAYS = 90;

const MISSION_LABELS: Record<string, string> = {
  FIRST_RENT: "첫 대여",
  ON_TIME_RETURN: "기한 내 반납",
  SURVEY: "설문",
};

export default function AdminCampaignPage() {
  const { data, refetch, isPending, isError } = useQuery({
    queryKey: ["campaign-settings"],
    queryFn: async () =>
      (await $axios.get<TApiResponse<Settings>>("/admin/campaign/settings")).data.data,
    staleTime: 0,
  });
  const awards = useQuery({
    queryKey: ["campaign-awards"],
    queryFn: async () =>
      (await $axios.get<TApiResponse<Award[]>>("/admin/campaign/awards")).data.data,
    staleTime: 0,
  });
  const [settings, setSettings] = useState<Settings>({
    title: "스탬프 투어",
    enabled: false,
    returnDeadlineDays: 14,
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (data) {
      setSettings(data);
    }
  }, [data]);

  const save = async () => {
    setBusy(true);
    try {
      await $axios.patch("/admin/campaign/settings", settings);
      await refetch();
      toast.success("설정 저장 완료");
    } catch {
      toast.error("설정을 저장하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  };

  const download = async () => {
    try {
      const res = await $axios.get("/admin/campaign/awards.csv", { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = "stamp-awards.csv";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      toast.error("내역을 내려받지 못했습니다.");
    }
  };

  if (isPending) {
    return (
      <div className="flex flex-col items-center gap-4 mt-56">
        <div>불러오는 중...</div>
        <CircularProgress size={70} sx={{ color: "#E86F52" }} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center mt-56">
        <div>불러오지 못했습니다.</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <ContentsTitle title="스탬프 투어 관리">
          <Button variant="contained" disabled={busy || !data} onClick={save}>
            설정 저장
          </Button>
        </ContentsTitle>

        <StoreFormWrapper label="투어 이름">
          <TextField
            value={settings.title}
            inputProps={{ maxLength: TITLE_MAX_LENGTH }}
            onChange={(e) => setSettings({ ...settings, title: e.target.value })}
          />
        </StoreFormWrapper>

        <StoreFormWrapper label="투어 활성화">
          <Switch
            checked={settings.enabled}
            onChange={(e) => setSettings({ ...settings, enabled: e.target.checked })}
          />
        </StoreFormWrapper>

        <StoreFormWrapper label="기한 내 반납 기준 (일)">
          <TextField
            type="number"
            inputProps={{ min: MIN_DEADLINE_DAYS, max: MAX_DEADLINE_DAYS }}
            value={settings.returnDeadlineDays}
            onChange={(e) =>
              setSettings({ ...settings, returnDeadlineDays: Number(e.target.value) })
            }
          />
        </StoreFormWrapper>
      </div>

      <div className="flex flex-col gap-4">
        <ContentsTitle title="스탬프 지급 내역">
          <Button variant="outlined" onClick={download}>
            CSV 내려받기
          </Button>
        </ContentsTitle>

        {awards.isError && <p role="alert">내역 조회 실패</p>}

        <CssDataTable
          value={awards.data}
          emptyMessage="지급 내역이 없습니다."
          stripedRows
          paginator
          rows={10}
          scrollable
          showGridlines
        >
          <Column header="회원 번호" field="userId" style={{ minWidth: "120px" }} />
          <Column
            header="미션"
            style={{ minWidth: "150px" }}
            body={(a: Award) => MISSION_LABELS[a.mission] ?? a.mission}
          />
          <Column header="수량" field="amount" style={{ minWidth: "80px" }} />
          <Column
            header="지급일"
            style={{ minWidth: "180px" }}
            body={(a: Award) => a.awardedAt.replace("T", " ")}
          />
        </CssDataTable>
      </div>
    </div>
  );
}
