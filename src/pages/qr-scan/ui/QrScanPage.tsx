import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import QrScanner from "qr-scanner";
import { parseQr, type TScanned } from "@/pages/qr-scan/model/parseQr";
import { track, trackOnce } from "@/shared/lib/analytics";
import { getPlatform } from "@/shared/lib/platform";
import { reportError } from "@/shared/lib/sentry";

// 권한 허용 위치가 기기마다 달라 안내 문구를 나눔
const cameraGuideKey = () => {
  const ua = navigator.userAgent;

  if (getPlatform() === "ios_app") {
    return "qrScan.guide.iosApp";
  }
  if (/iPhone|iPad|iPod/.test(ua)) {
    return "qrScan.guide.ios";
  }
  if (ua.includes("Android")) {
    return "qrScan.guide.android";
  }
  return "qrScan.guide.desktop";
};

// 인식 순간 프레임을 이미지로 남김. stop()이 스트림을 끊으면 video가 검게 변해서 정지 화면으로 대신 보여줌
const captureFrame = (video: HTMLVideoElement) => {
  if (!video.videoWidth) {
    return "";
  }

  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d")?.drawImage(video, 0, 0);

  return canvas.toDataURL("image/jpeg", 0.8);
};

// qr-scanner가 원인 없이 "Camera not found."만 던져서, 권한 상태로 거부/카메라 없음을 추정
// 예: denied → 권한 거부, granted → 카메라 없음·사용 중, unsupported → Permissions API 미지원
const cameraPermission = async () => {
  try {
    const { state } = await navigator.permissions.query({ name: "camera" as PermissionName });
    return state;
  } catch {
    return "unsupported";
  }
};

const QrScanPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const scannerRef = useRef<QrScanner | null>(null);
  const photoState = useRef({ mounted: true, url: "" });
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState(false);

  const [scanned, setScanned] = useState<TScanned | null>(null);
  const [isInvalid, setIsInvalid] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [frozenFrame, setFrozenFrame] = useState("");

  const start = useCallback(async () => {
    setScanned(null);
    setFrozenFrame("");
    setIsInvalid(false);
    setHasError(false);

    // qr-scanner는 권한 거부·카메라 없음을 구분하지 않고 "Camera not found."만 던짐 → 원인 대신 허용 방법 안내
    try {
      await scannerRef.current?.start();
      return true;
    } catch (error) {
      setHasError(true);

      const permission = await cameraPermission();
      track("qr_camera_error", { permission });
      reportError(
        new Error(`QR camera: ${error instanceof Error ? error.message : String(error)}`),
        {
          feature: "qr_scan",
          camera_permission: permission,
          secure_context: String(window.isSecureContext),
        }
      );
      return false;
    }
  }, []);

  // 화면 진입 시 바로 카메라 시작. 업브렐라 QR이 아니면 안내만 띄우고 계속 스캔
  useEffect(() => {
    if (!videoRef.current) {
      return;
    }

    scannerRef.current = new QrScanner(
      videoRef.current,
      ({ data }) => {
        const result = parseQr(data, window.location.hostname, import.meta.env.BASE_URL);

        if (!result) {
          setIsInvalid(true);
          trackOnce("qr_scan_invalid", "qr_scan_invalid");
          return;
        }

        track("qr_scan_success", {
          kind: result.kind,
          ...(result.kind === "rent" ? { umbrella_id: Number(result.umbrellaId) } : {}),
        });

        if (videoRef.current) {
          setFrozenFrame(captureFrame(videoRef.current));
        }
        scannerRef.current?.stop();
        setScanned(result);
      },
      { preferredCamera: "environment", highlightScanRegion: true, returnDetailedScanResult: true }
    );

    // 카메라가 켜지기 전에 떠나면 qr-scanner가 start()를 성공으로 끝내서, 화면을 떠난 뒤엔 집계하지 않음
    let isMounted = true;
    photoState.current.mounted = true;

    track("view_qr_scan");
    start().then((isReady) => {
      if (isMounted && isReady) {
        track("qr_camera_ready");
      }
    });

    return () => {
      isMounted = false;
      photoState.current.mounted = false;
      if (photoState.current.url) URL.revokeObjectURL(photoState.current.url);
      scannerRef.current?.destroy();
      scannerRef.current = null;
    };
  }, [start]);

  const scanPhoto = async (file?: File) => {
    if (!file) return;
    setScanned(null);
    setPhotoBusy(true);
    setPhotoError(false);
    setIsInvalid(false);
    try {
      const { data } = await QrScanner.scanImage(file, { returnDetailedScanResult: true });
      if (!photoState.current.mounted) return;
      const result = parseQr(data, window.location.hostname, import.meta.env.BASE_URL);
      if (!result) {
        setIsInvalid(true);
        return;
      }
      scannerRef.current?.stop();
      if (photoState.current.url) URL.revokeObjectURL(photoState.current.url);
      photoState.current.url = URL.createObjectURL(file);
      setFrozenFrame(photoState.current.url);
      setHasError(false);
      setScanned(result);
      track("qr_scan_success", { kind: result.kind, source: "photo" });
    } catch {
      if (photoState.current.mounted) setPhotoError(true);
    } finally {
      if (photoState.current.mounted) setPhotoBusy(false);
    }
  };

  return (
    // 모바일: 제목 → 카메라 → 사진·결과 한 줄 / 데스크톱: 왼쪽 카메라, 오른쪽 제목·사진·결과
    <div className="flex flex-col gap-5 mx-auto py-20 w-full max-w-[480px] xl:grid xl:grid-cols-[480px_1fr] xl:grid-rows-[auto_1fr] xl:gap-x-10 xl:gap-y-6 xl:items-start xl:max-w-[1040px] xl:py-40">
      <div className="xl:col-start-2 xl:row-start-1">
        <h1 className="font-semibold text-black text-24 leading-36 xl:text-32 xl:leading-40">
          {t("qrScan.title")}
        </h1>
        <p className="mt-4 text-gray-600 text-15 leading-22">{t("qrScan.desc")}</p>
      </div>

      <div className="overflow-hidden relative bg-black rounded-12 aspect-square xl:col-start-1 xl:row-start-1 xl:row-span-2">
        <video ref={videoRef} className="object-cover w-full h-full" muted playsInline />

        {frozenFrame && (
          <img src={frozenFrame} alt="" className="object-cover absolute inset-0 w-full h-full" />
        )}

        {hasError && (
          <div className="flex absolute inset-0 flex-col gap-3 justify-center items-center p-24 text-center text-white bg-black">
            <p className="font-semibold text-15 leading-22">{t("qrScan.error")}</p>
            <p className="text-gray-400 text-14 leading-20">{t(cameraGuideKey())}</p>
            {/* iOS 앱은 거부 후 같은 페이지에서 재요청이 막혀 새로고침해야 다시 물어봄 */}
            <button
              type="button"
              className="px-16 h-40 font-semibold rounded-8 bg-primary-500 text-14"
              onClick={() => window.location.reload()}
            >
              {t("qrScan.retry")}
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-4 xl:col-start-2 xl:row-start-2">
        <div className="flex flex-col gap-3 p-20 bg-white rounded-12 border border-gray-200 border-solid">
          <p className="font-semibold text-black text-16 leading-24">{t("qrScan.photo")}</p>
          {/* 기본 파일 input은 숨기고 버튼 모양 label로 연다 */}
          <label
            className={`flex justify-center items-center w-full h-48 font-semibold rounded-8 border border-solid text-16 leading-24 ${
              photoBusy
                ? "border-gray-300 text-gray-500 cursor-default"
                : "border-primary-500 text-primary-500 cursor-pointer"
            }`}
          >
            {t("qrScan.photoSelect")}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={photoBusy}
              onChange={(event) => {
                scanPhoto(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </label>
          {photoError && (
            <p role="alert" className="text-primary-700 text-14 leading-20">
              {t("qrScan.photoError")}
            </p>
          )}
        </div>

        {isInvalid && !scanned && (
          <p className="text-center text-primary-700 text-14 leading-20">{t("qrScan.invalid")}</p>
        )}

        {scanned && (
          <div className="flex flex-col gap-3 p-20 rounded-12 border border-solid bg-primary-100 border-primary-300">
            <p className="font-semibold text-center text-gray-700 text-16 leading-24">
              {scanned.kind === "rent"
                ? t("qrScan.confirm", { id: scanned.umbrellaId })
                : t("qrScan.returnConfirm")}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                className="flex-1 h-48 font-semibold text-gray-700 bg-white rounded-8 border border-gray-300 border-solid text-16"
                onClick={start}
              >
                {t("qrScan.rescan")}
              </button>
              <button
                type="button"
                className="flex-1 h-48 font-semibold text-white rounded-8 bg-primary-500 text-16"
                onClick={() => {
                  track("qr_confirm", { kind: scanned.kind });
                  navigate(scanned.path);
                }}
              >
                {scanned.kind === "rent" ? t("qrScan.rent") : t("qrScan.return")}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default QrScanPage;
