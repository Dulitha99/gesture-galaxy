import { useEffect, useRef } from 'react';

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

function syncCanvasSize(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;

  if (canvas.width === width * dpr && canvas.height === height * dpr) {
    return { width, height, dpr };
  }

  canvas.width = width * dpr;
  canvas.height = height * dpr;

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  return { width, height, dpr };
}

export default function CameraPreview({ videoRef, overlayRef }) {
  const overlayCanvasRef = useRef(null);

  useEffect(() => {
    let stream = null;
    let stopped = false;

    async function startCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 1280 },
            height: { ideal: 720 },
            frameRate: { ideal: 60, min: 24 },
          },
          audio: false,
        });

        if (!stopped && videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.setAttribute('playsinline', '');
          videoRef.current.setAttribute('webkit-playsinline', '');
          try {
            await videoRef.current.play();
          } catch (playError) {
            // Safari / iOS may throw NotAllowedError if autoplay is restricted
            console.warn('Video autoplay blocked:', playError);
          }
        }
      } catch (error) {
        console.error('Camera start failed:', error);
      }
    }

    startCamera();

    return () => {
      stopped = true;
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [videoRef]);

  useEffect(() => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) {
      return undefined;
    }

    const ctx = canvas.getContext('2d');
    let frame = 0;

    const draw = () => {
      const { width, height } = syncCanvasSize(canvas);
      const overlay = overlayRef?.current;

      ctx.clearRect(0, 0, width, height);

      if (overlay?.landmarks?.length) {
        const isWaving = performance.now() < (overlay.wavePulseUntil ?? 0);
        const strokeColor = isWaving ? 'rgba(118,255,178,0.7)' : 'rgba(118,255,178,0.35)';
        const dotColor = isWaving ? 'rgba(148,255,190,0.98)' : 'rgba(98,255,168,0.95)';

        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.6;
        ctx.beginPath();

        for (const [startIndex, endIndex] of HAND_CONNECTIONS) {
          const start = overlay.landmarks[startIndex];
          const end = overlay.landmarks[endIndex];

          if (!start || !end) {
            continue;
          }

          ctx.moveTo(start.x * width, start.y * height);
          ctx.lineTo(end.x * width, end.y * height);
        }

        ctx.stroke();

        for (let i = 0; i < overlay.landmarks.length; i += 1) {
          const landmark = overlay.landmarks[i];
          const isControlPoint = i === 4 || i === 8;
          const radius = isControlPoint ? 4.4 : 3.1;

          ctx.beginPath();
          ctx.fillStyle = dotColor;
          ctx.arc(landmark.x * width, landmark.y * height, radius, 0, Math.PI * 2);
          ctx.fill();
        }

        if (overlay.controlPoint) {
          const x = overlay.controlPoint.x * width;
          const y = overlay.controlPoint.y * height;

          ctx.beginPath();
          ctx.lineWidth = 2;
          ctx.strokeStyle = isWaving ? 'rgba(210,255,225,0.95)' : 'rgba(210,255,225,0.75)';
          ctx.arc(x, y, isWaving ? 10 : 8, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      frame = requestAnimationFrame(draw);
    };

    frame = requestAnimationFrame(draw);

    return () => cancelAnimationFrame(frame);
  }, [overlayRef]);

  return (
    <div className="camera-preview">
      {/* playsInline + muted: required for autoplay on iOS/Safari */}
      <video ref={videoRef} autoPlay playsInline webkit-playsinline="true" muted />
      <canvas ref={overlayCanvasRef} className="camera-overlay" />
      <div className="camera-label">Live Hand Input</div>
    </div>
  );
}
