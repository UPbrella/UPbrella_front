import { useState } from "react";
import toast from "react-hot-toast";
import { Button, Switch, TextField } from "@mui/material";
import { $axios } from "@/shared/api";
import type { TApiResponse } from "@/shared/model/types";
import CustomModal from "@/shared/ui/Modal";
import StoreFormWrapper from "@/pages/admin/store/ui/StoreFormWrapper";
import { Banner, imageUrl } from "./Banners";

export type BannerDraft = Omit<Banner, "id"> & { id?: number };

export const EMPTY_BANNER: BannerDraft = {
  title: "",
  imageUrl: "",
  targetUrl: "/stamp",
  displayOrder: 0,
  enabled: false,
  startsAt: null,
  endsAt: null,
};

const TITLE_MAX_LENGTH = 100;

type TProps = {
  isOpen: boolean;
  handleClose: () => void;
  refetch: () => unknown;
  selectedBanner?: Banner;
};

const AdminBannerModal = ({ isOpen, handleClose, refetch, selectedBanner }: TProps) => {
  const [draft, setDraft] = useState<BannerDraft>(selectedBanner ?? EMPTY_BANNER);
  const [isDirty, setIsDirty] = useState(false);
  const [busy, setBusy] = useState(false);

  const update = (patch: Partial<BannerDraft>) => {
    setIsDirty(true);
    setDraft((d) => ({ ...d, ...patch }));
  };

  const upload = async (file?: File) => {
    if (!file) {
      return;
    }

    setBusy(true);
    try {
      const form = new FormData();
      form.append("image", file);
      const res = await $axios.post<TApiResponse<{ imageUrl: string }>>(
        "/admin/banners/image",
        form
      );
      update({ imageUrl: res.data.data.imageUrl });
    } catch {
      toast.error("PNG·JPG 파일을 사용해 주세요. 최대 5MB까지 가능합니다.");
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!draft.title || !draft.imageUrl) {
      toast.error("제목과 이미지를 입력해 주세요.");
      return;
    }

    setBusy(true);
    try {
      if (draft.id) {
        await $axios.patch(`/admin/banners/${draft.id}`, draft);
      } else {
        await $axios.post("/admin/banners", draft);
      }
      await refetch();
      toast.success("배너 저장 완료");
      handleClose();
    } catch {
      toast.error("배너 정보와 게시 기간을 확인해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!selectedBanner) {
      return;
    }
    if (!window.confirm("이 배너를 삭제할까요?")) {
      return;
    }

    setBusy(true);
    try {
      await $axios.delete(`/admin/banners/${selectedBanner.id}`);
      await refetch();
      handleClose();
    } catch {
      toast.error("삭제하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <CustomModal
      isOpen={isOpen}
      handleClose={() => {
        if (isDirty) {
          if (window.confirm("작성 중인 내용이 사라집니다. 닫을까요?")) {
            handleClose();
          }
          return;
        }
        handleClose();
      }}
      titleText={selectedBanner ? "배너 수정" : "배너 추가"}
      isLoading={busy}
      footerContents={
        selectedBanner ? (
          <>
            <Button size="large" autoFocus onClick={save}>
              수정
            </Button>
            <Button color="error" size="large" autoFocus onClick={remove}>
              삭제
            </Button>
          </>
        ) : (
          <Button size="large" autoFocus onClick={save}>
            추가
          </Button>
        )
      }
    >
      <div className="flex flex-col gap-4">
        <StoreFormWrapper label="제목" isRequired>
          <TextField
            value={draft.title}
            inputProps={{ maxLength: TITLE_MAX_LENGTH }}
            onChange={(e) => update({ title: e.target.value })}
          />
        </StoreFormWrapper>

        <StoreFormWrapper label="이미지" isRequired>
          <div className="flex flex-col gap-2 items-end">
            <Button variant="outlined" component="label" disabled={busy}>
              파일 선택
              <input
                hidden
                type="file"
                accept="image/png,image/jpeg"
                onChange={(e) => upload(e.target.files?.[0])}
              />
            </Button>
            {draft.imageUrl && (
              <img
                className="max-h-160 max-w-400 object-contain"
                src={imageUrl(draft.imageUrl)}
                alt="배너 미리보기"
              />
            )}
          </div>
        </StoreFormWrapper>

        <StoreFormWrapper label="연결 주소">
          <TextField
            value={draft.targetUrl}
            placeholder="/stamp 또는 https://..."
            onChange={(e) => update({ targetUrl: e.target.value })}
          />
        </StoreFormWrapper>

        <StoreFormWrapper label="순서">
          <TextField
            type="number"
            value={draft.displayOrder}
            onChange={(e) => update({ displayOrder: Number(e.target.value) })}
          />
        </StoreFormWrapper>

        <StoreFormWrapper label="게시 시작 (한국 시간)">
          <TextField
            type="datetime-local"
            value={draft.startsAt || ""}
            onChange={(e) => update({ startsAt: e.target.value || null })}
          />
        </StoreFormWrapper>

        <StoreFormWrapper label="게시 종료 (한국 시간)">
          <TextField
            type="datetime-local"
            value={draft.endsAt || ""}
            onChange={(e) => update({ endsAt: e.target.value || null })}
          />
        </StoreFormWrapper>

        <StoreFormWrapper label="게시 활성화">
          <Switch checked={draft.enabled} onChange={(e) => update({ enabled: e.target.checked })} />
        </StoreFormWrapper>
      </div>
    </CustomModal>
  );
};

export default AdminBannerModal;
