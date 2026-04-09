import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

function clonePoint(point) {
  return {
    x: point.x,
    y: point.y,
    z: point.z ?? 0,
  };
}

function smoothPoint(previous, next, slowBlend, fastBlend) {
  if (!previous) {
    return clonePoint(next);
  }

  const distance = Math.hypot(next.x - previous.x, next.y - previous.y);
  const blend = distance > 0.022 ? fastBlend : slowBlend;

  previous.x += (next.x - previous.x) * blend;
  previous.y += (next.y - previous.y) * blend;
  previous.z += ((next.z ?? 0) - (previous.z ?? 0)) * blend;

  return previous;
}

function getPalmCenter(landmarks) {
  const wrist = landmarks[0];
  const indexMcp = landmarks[5];
  const middleMcp = landmarks[9];
  const ringMcp = landmarks[13];
  const pinkyMcp = landmarks[17];

  return {
    x: (wrist.x + indexMcp.x + middleMcp.x + ringMcp.x + pinkyMcp.x) / 5,
    y: (wrist.y + indexMcp.y + middleMcp.y + ringMcp.y + pinkyMcp.y) / 5,
    z: (wrist.z + indexMcp.z + middleMcp.z + ringMcp.z + pinkyMcp.z) / 5,
  };
}

function getControlPoint(landmarks) {
  const thumbTip = landmarks[4];
  const indexTip = landmarks[8];

  return {
    x: (thumbTip.x + indexTip.x) * 0.5,
    y: (thumbTip.y + indexTip.y) * 0.5,
    z: ((thumbTip.z ?? 0) + (indexTip.z ?? 0)) * 0.5,
  };
}

export async function createHandTracker() {
  const vision = await FilesetResolver.forVisionTasks(
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
  );

  // Safari does not support WebGL GPU delegate — try GPU first, fall back to CPU
  const baseModelOptions = {
    runningMode: 'VIDEO',
    numHands: 1,
    minHandDetectionConfidence: 0.42,
    minHandPresenceConfidence: 0.42,
    minTrackingConfidence: 0.42,
  };

  let handLandmarker;
  try {
    handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath: '/models/hand_landmarker.task', delegate: 'GPU' },
      ...baseModelOptions,
    });
  } catch {
    // GPU delegate unavailable (Safari / older devices) — use CPU
    handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath: '/models/hand_landmarker.task', delegate: 'CPU' },
      ...baseModelOptions,
    });
  }

  let smoothCenter = null;
  let smoothControlPoint = null;
  let smoothLandmarks = null;

  return {
    detect(video, timestamp) {
      if (!video || video.readyState < 2) {
        smoothCenter = null;
        smoothControlPoint = null;
        smoothLandmarks = null;
        return null;
      }

      const result = handLandmarker.detectForVideo(video, timestamp);
      const rawLandmarks = result?.landmarks?.[0];

      if (!rawLandmarks) {
        smoothCenter = null;
        smoothControlPoint = null;
        smoothLandmarks = null;
        return null;
      }

      if (!smoothLandmarks) {
        smoothLandmarks = rawLandmarks.map(clonePoint);
      } else {
        // High blend = very snappy / near-instant tracking response
        smoothLandmarks = rawLandmarks.map((point, index) => (
          smoothPoint(smoothLandmarks[index], point, 0.55, 0.92)
        ));
      }

      const rawCenter = getPalmCenter(rawLandmarks);
      const rawControlPoint = getControlPoint(rawLandmarks);

      smoothCenter = smoothPoint(smoothCenter, rawCenter, 0.52, 0.95);
      smoothControlPoint = smoothPoint(smoothControlPoint, rawControlPoint, 0.58, 0.96);

      return {
        rawLandmarks,
        landmarks: smoothLandmarks.map(clonePoint),
        rawCenter,
        center: clonePoint(smoothCenter),
        rawControlPoint,
        controlPoint: clonePoint(smoothControlPoint),
      };
    },

    close() {
      handLandmarker.close();
    },
  };
}
