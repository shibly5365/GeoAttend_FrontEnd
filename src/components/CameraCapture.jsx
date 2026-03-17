import { useEffect, useRef, useState } from "react";

const isLocalhost = () => {
  if (typeof window === "undefined") {
    return false;
  }

  return ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
};

const getCameraErrorMessage = (error) => {
  switch (error?.name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      return "Camera permission was denied. Please allow access and try again.";
    case "NotFoundError":
    case "DevicesNotFoundError":
      return "No camera was found on this device.";
    case "NotReadableError":
    case "TrackStartError":
      return "The camera is busy in another app or browser tab. Close it there and retry.";
    case "OverconstrainedError":
    case "ConstraintNotSatisfiedError":
      return "The requested camera mode is not available on this device.";
    case "SecurityError":
      return "Camera access is blocked by browser security. Use HTTPS or localhost.";
    default:
      return "Camera permission is required to capture a selfie.";
  }
};

export default function CameraCapture({
  isOpen,
  title,
  loading,
  onClose,
  onCapture
}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const previewUrlRef = useRef("");

  const [cameraError, setCameraError] = useState("");
  const [capturedBlob, setCapturedBlob] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [startingCamera, setStartingCamera] = useState(false);

  const stopCamera = () => {
    if (!streamRef.current) {
      return;
    }

    streamRef.current.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const resetCapturedPreview = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }

    setPreviewUrl("");
    setCapturedBlob(null);
  };

  const startCamera = async () => {
    if (typeof window !== "undefined" && !window.isSecureContext && !isLocalhost()) {
      setCameraError(
        "Camera access is blocked on this page because it is not secure. Open the app on HTTPS or localhost."
      );
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera access is not supported by this browser.");
      return;
    }

    setStartingCamera(true);
    setCameraError("");
    stopCamera();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (error) {
      setCameraError(getCameraErrorMessage(error));
    } finally {
      setStartingCamera(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      resetCapturedPreview();
      setCameraError("");
      return undefined;
    }

    startCamera();

    return () => {
      stopCamera();
      resetCapturedPreview();
    };
  }, [isOpen]);

  const handleTakePhoto = () => {
    const videoElement = videoRef.current;
    const canvasElement = canvasRef.current;

    if (!videoElement || !canvasElement || !videoElement.videoWidth || !videoElement.videoHeight) {
      setCameraError("The camera is still getting ready. Please try again in a moment.");
      return;
    }

    const context = canvasElement.getContext("2d");

    canvasElement.width = videoElement.videoWidth;
    canvasElement.height = videoElement.videoHeight;
    context.drawImage(videoElement, 0, 0, canvasElement.width, canvasElement.height);

    canvasElement.toBlob(
      (blob) => {
        if (!blob) {
          setCameraError("The selfie could not be captured. Please try again.");
          return;
        }

        stopCamera();
        resetCapturedPreview();

        const nextPreviewUrl = URL.createObjectURL(blob);
        previewUrlRef.current = nextPreviewUrl;
        setPreviewUrl(nextPreviewUrl);
        setCapturedBlob(blob);
      },
      "image/jpeg",
      0.92
    );
  };

  const handleRetake = async () => {
    resetCapturedPreview();
    await startCamera();
  };

  const handleConfirm = async () => {
    if (!capturedBlob) {
      setCameraError("Please capture a selfie before continuing.");
      return;
    }

    await onCapture(capturedBlob);
  };

  const handleClose = () => {
    if (loading) {
      return;
    }

    onClose();
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 p-4 backdrop-blur-sm sm:items-center">
      <div className="panel-surface w-full max-w-2xl overflow-hidden border-white/15 bg-slate-950/95 text-white shadow-soft animate-fade-in-up">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-white/55">Selfie Verification</p>
            <h3 className="mt-1 font-display text-2xl">{title}</h3>
          </div>

          <button className="button-ghost" onClick={handleClose} type="button">
            Close
          </button>
        </div>

        <div className="grid gap-6 p-6 md:grid-cols-[1.2fr_0.8fr]">
          <div className="overflow-hidden rounded-[26px] border border-white/10 bg-black/40">
            {previewUrl ? (
              <img
                alt="Captured selfie preview"
                className="h-full min-h-[320px] w-full object-cover"
                src={previewUrl}
              />
            ) : (
              <div className="relative">
                <video
                  autoPlay
                  className="h-[320px] w-full bg-slate-950 object-cover"
                  muted
                  playsInline
                  ref={videoRef}
                />
                <div className="pointer-events-none absolute inset-x-6 bottom-6 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-white/80">
                  Frame your face clearly and keep the device steady for best results.
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="rounded-[24px] border border-white/10 bg-white/5 p-5">
              <p className="text-sm text-white/70">
                A live selfie is required every time attendance is submitted. The image is stored
                with the attendance record for audit and verification.
              </p>
            </div>

            {cameraError ? (
              <div className="rounded-2xl border border-rose-300/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
                <p>{cameraError}</p>
                <p className="mt-2 text-xs text-rose-100/80">
                  Tip: allow camera permission in the browser, close other apps using the camera,
                  and open the app on HTTPS or localhost if you are testing on mobile.
                </p>
              </div>
            ) : null}

            <div className="space-y-3">
              {cameraError && !previewUrl ? (
                <button
                  className="button-secondary w-full border-white/15 bg-white/5 text-white hover:border-white/40 hover:bg-white/10 hover:text-white"
                  disabled={loading || startingCamera}
                  onClick={startCamera}
                  type="button"
                >
                  Retry camera
                </button>
              ) : null}

              <button
                className="button-primary w-full bg-white text-ink hover:bg-slate-100"
                disabled={loading || startingCamera}
                onClick={previewUrl ? handleRetake : handleTakePhoto}
                type="button"
              >
                {startingCamera ? "Starting camera..." : previewUrl ? "Retake selfie" : "Capture selfie"}
              </button>

              <button
                className="button-secondary w-full border-white/15 bg-white/5 text-white hover:border-white/40 hover:bg-white/10 hover:text-white"
                disabled={loading || !capturedBlob}
                onClick={handleConfirm}
                type="button"
              >
                {loading ? "Submitting attendance..." : "Use this selfie"}
              </button>
            </div>
          </div>
        </div>

        <canvas className="hidden" ref={canvasRef} />
      </div>
    </div>
  );
}
