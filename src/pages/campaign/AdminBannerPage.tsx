import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Column } from "primereact/column";
import { Button, CircularProgress } from "@mui/material";
import { $axios } from "@/shared/api";
import type { TApiResponse } from "@/shared/model/types";
import useModalStatus from "@/shared/hooks/useModalStatus";
import ContentsTitle from "@/shared/ui/ContentsTitle";
import { CssDataTable } from "@/shared/ui/DataTable";
import AdminBannerModal from "./AdminBannerModal";
import { Banner, imageUrl } from "./Banners";

const formatPeriod = (b: Banner) => {
  if (!b.startsAt && !b.endsAt) {
    return "-";
  }
  return `${(b.startsAt ?? "").replace("T", " ")} ~ ${(b.endsAt ?? "").replace("T", " ")}`;
};

export default function AdminBannerPage() {
  const { isOpen, handleClose, handleOpen } = useModalStatus();
  const [selectedBanner, setSelectedBanner] = useState<Banner>();

  const { data, refetch, isPending, isError } = useQuery({
    queryKey: ["admin-banners"],
    queryFn: async () => (await $axios.get<TApiResponse<Banner[]>>("/admin/banners")).data.data,
    staleTime: 0,
  });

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
      <ContentsTitle title="배너 관리">
        <Button
          variant="contained"
          onClick={() => {
            setSelectedBanner(undefined);
            handleOpen();
          }}
        >
          추가
        </Button>
      </ContentsTitle>

      <CssDataTable
        value={data}
        emptyMessage="등록된 배너가 없습니다."
        stripedRows
        paginator
        rows={10}
        scrollable
        showGridlines
        style={{ cursor: "pointer" }}
        onRowClick={(e) => {
          setSelectedBanner(e.data as Banner);
          handleOpen();
        }}
        rowHover
      >
        <Column header="No" style={{ minWidth: "80px" }} body={(_, { rowIndex }) => rowIndex + 1} />
        <Column
          header="이미지"
          style={{ minWidth: "150px" }}
          body={(b: Banner) => (
            <img className="max-h-[48px]" src={imageUrl(b.imageUrl)} alt={b.title} />
          )}
        />
        <Column header="제목" field="title" style={{ minWidth: "150px" }} />
        <Column
          header="게시"
          style={{ minWidth: "80px" }}
          body={(b: Banner) => (b.enabled ? "게시" : "숨김")}
        />
        <Column header="순서" field="displayOrder" style={{ minWidth: "80px" }} />
        <Column header="게시 기간" style={{ minWidth: "260px" }} body={formatPeriod} />
      </CssDataTable>

      {isOpen && (
        <AdminBannerModal
          isOpen={isOpen}
          handleClose={handleClose}
          refetch={refetch}
          selectedBanner={selectedBanner}
        />
      )}
    </div>
  );
}
