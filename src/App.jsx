import { useEffect, useRef, useState } from 'react';

import PromptOverlay from './components/PromptOverlay.jsx';
import CameraPreview from './components/CameraPreview.jsx';
import DebugPanel from './components/DebugPanel.jsx';

import { UniverseRenderer } from './engine/universeRenderer.js';
import { createHandTracker } from './gestures/handTracker.js';
import { createGestureDetector } from './gestures/gestureDetector.js';
import { detectGrab, detectRosePinch } from './gestures/grabDetector.js';

import {
  createGalaxySystem,
  isGalaxyInsideBlackHole,
  moveGalaxy,
  spawnGalaxy,
  updateGalaxy,
} from './engine/galaxySystem.js';
import { triggerExplosion, updateExplosion } from './engine/explosionSystem.js';
import {
  canGrabRose,
  initRoseFormation,
  isPointInsideRoseBud,
  triggerRoseBloom,
  updateRoseFormation,
} from './engine/roseSystem.js';

const HERO_MESSAGE_MS = 3000;

function createEmptyPreviewState() {
  return {
    landmarks: null,
    controlPoint: null,
    wavePulseUntil: 0,
    detected: false,
  };
}

export default function App() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const rendererRef = useRef(null);

  const galaxyRef = useRef(createGalaxySystem());
  const gestureDetectorRef = useRef(createGestureDetector());
  const handPreviewRef = useRef(createEmptyPreviewState());
  const phaseRef = useRef('waiting-wave');
  const introTimeoutRef = useRef(0);
  const lastPromptRef = useRef('Wave to say hi.');
  const debugInfoRef = useRef({
    phase: 'waiting-wave',
    trackerReady: false,
    handDetected: false,
    waveTriggered: false,
    grabbed: false,
    exploded: false,
    inHole: false,
    roseReady: false,
    roseBloom: '0%',
    rosePinch: false,
    intro: '0%',
    collapse: '0%',
    controlX: '--',
    controlY: '--',
  });

  const [prompt, setPrompt] = useState('Wave to say hi.');
  const [heroMessage, setHeroMessage] = useState('');

  const setGuide = (nextPrompt) => {
    if (lastPromptRef.current === nextPrompt) {
      return;
    }

    lastPromptRef.current = nextPrompt;
    setPrompt(nextPrompt);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return undefined;
    }

    const renderer = new UniverseRenderer(canvas);
    renderer.resize();
    rendererRef.current = renderer;

    let frame = 0;

    const handleResize = () => {
      renderer.resize();
    };

    const renderLoop = (time) => {
      const galaxy = galaxyRef.current;

      updateGalaxy(galaxy, renderer.width, renderer.height);

      const inHole = isGalaxyInsideBlackHole(galaxy);
      if (inHole) {
        const exploded = triggerExplosion(galaxy, galaxy.blackHole.x, galaxy.blackHole.y);

        if (exploded) {
          initRoseFormation(galaxy, renderer.width, renderer.height);
          phaseRef.current = 'rose';
          setGuide('');
        }
      }

      updateExplosion(galaxy);
      updateRoseFormation(galaxy);
      renderer.render(time, galaxy);

      debugInfoRef.current = {
        ...debugInfoRef.current,
        phase: phaseRef.current,
        grabbed: galaxy.grabbed,
        exploded: galaxy.exploded,
        inHole,
        roseReady: canGrabRose(galaxy),
        roseBloom: `${Math.round((galaxy.rose?.bloomProgress ?? 0) * 100)}%`,
        rosePinch: false,
        intro: `${Math.round((galaxy.introProgress ?? 0) * 100)}%`,
        collapse: `${Math.round(galaxy.collapseProgress * 100)}%`,
      };

      frame = requestAnimationFrame(renderLoop);
    };

    frame = requestAnimationFrame(renderLoop);
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  useEffect(() => {
    let tracker;
    let frame = 0;
    let videoFrame = 0;
    let disposed = false;
    let lastVideoTime = -1;
    let scheduledVideo = null;

    const clearIntroTimer = () => {
      if (!introTimeoutRef.current) {
        return;
      }

      window.clearTimeout(introTimeoutRef.current);
      introTimeoutRef.current = 0;
    };

    const setPreviewState = (hand, waveTriggered) => {
      const wavePulseUntil = waveTriggered
        ? performance.now() + 650
        : handPreviewRef.current.wavePulseUntil;

      handPreviewRef.current = {
        landmarks: hand?.landmarks ?? null,
        controlPoint: hand?.controlPoint ?? null,
        wavePulseUntil,
        detected: Boolean(hand),
      };
    };

    const beginWaveSequence = () => {
      if (phaseRef.current !== 'waiting-wave') {
        return;
      }

      const renderer = rendererRef.current;
      if (!renderer) {
        return;
      }

      phaseRef.current = 'hey-you';
      setHeroMessage('Hey You');
      setGuide('');

      clearIntroTimer();
      introTimeoutRef.current = window.setTimeout(() => {
        if (disposed) {
          return;
        }

        const activeRenderer = rendererRef.current;
        if (!activeRenderer) {
          return;
        }

        spawnGalaxy(galaxyRef.current, activeRenderer.width, activeRenderer.height);
        phaseRef.current = 'galaxy';
        setHeroMessage('');
        setGuide('Pinch the galaxy to move it.');
      }, HERO_MESSAGE_MS);
    };

    const updateDebug = (hand, waveTriggered) => {
      const control = hand?.controlPoint ?? hand?.center ?? null;
      const galaxy = galaxyRef.current;

      debugInfoRef.current = {
        ...debugInfoRef.current,
        phase: phaseRef.current,
        trackerReady: Boolean(tracker),
        handDetected: Boolean(hand),
        waveTriggered,
        grabbed: galaxy.grabbed,
        exploded: galaxy.exploded,
        inHole: isGalaxyInsideBlackHole(galaxy),
        roseReady: canGrabRose(galaxy),
        roseBloom: `${Math.round((galaxy.rose?.bloomProgress ?? 0) * 100)}%`,
        rosePinch: false,
        controlX: control ? control.x.toFixed(3) : '--',
        controlY: control ? control.y.toFixed(3) : '--',
      };
    };

    const processDetection = (time) => {
      const video = videoRef.current;
      const renderer = rendererRef.current;
      const galaxy = galaxyRef.current;

      if (!tracker || !video || !renderer || video.readyState < 2) {
        return;
      }

      const hand = tracker.detect(video, time);
      const wave = phaseRef.current === 'waiting-wave'
        ? gestureDetectorRef.current.detectWave(hand?.center ?? null, hand?.landmarks ?? null)
        : { triggered: false };

      setPreviewState(hand, wave.triggered);
      updateDebug(hand, wave.triggered);

      if (wave.triggered) {
        beginWaveSequence();
      }

      if (!galaxy.active || phaseRef.current !== 'galaxy') {
        galaxy.grabbed = false;

        if (phaseRef.current === 'waiting-wave') {
          setGuide('Wave to say hi.');
        } else if (phaseRef.current === 'rose') {
          if (galaxy.rose?.bloomTriggered) {
            setGuide('');
          } else if (canGrabRose(galaxy)) {
            setGuide('grab the rose');
          } else {
            setGuide('');
          }
        }

        if (phaseRef.current === 'rose' && hand) {
          const isGrab = detectRosePinch(hand?.rawLandmarks ?? hand?.landmarks ?? null);
          const control = hand.controlPoint ?? hand.center;

          debugInfoRef.current = {
            ...debugInfoRef.current,
            rosePinch: isGrab,
          };

          if (isGrab && control) {
            const x = (1 - control.x) * renderer.width;
            const y = control.y * renderer.height;

            if (isPointInsideRoseBud(galaxy, x, y)) {
              const bloomed = triggerRoseBloom(galaxy);
              if (bloomed) {
                setGuide('');
              }
            }
          }
        }

        return;
      }

      const isGrab = detectGrab(hand?.rawLandmarks ?? hand?.landmarks ?? null);

      if (hand && isGrab) {
        const control = hand.controlPoint ?? hand.center;
        const x = (1 - control.x) * renderer.width;
        const y = control.y * renderer.height;

        galaxy.grabbed = true;
        moveGalaxy(galaxy, x, y);

        if (galaxy.collapseProgress < 0.48) {
          setGuide('Pinch and hold the galaxy.');
        } else if (galaxy.collapseProgress < 0.84) {
          setGuide('Keep holding. Let it become a star-ball.');
        } else {
          setGuide('Guide the ball into the black hole.');
        }
      } else {
        galaxy.grabbed = false;

        if (galaxy.collapseProgress >= 0.84) {
          setGuide(hand ? 'Bring the ball into the black hole.' : 'Show your hand to guide the ball.');
        } else {
          setGuide(hand ? 'Pinch the galaxy to move it.' : 'Show your hand and pinch the galaxy.');
        }
      }
    };

    const scheduleDetection = () => {
      if (disposed) {
        return;
      }

      const video = videoRef.current;

      if (video && typeof video.requestVideoFrameCallback === 'function') {
        scheduledVideo = video;
        videoFrame = video.requestVideoFrameCallback((time, metadata) => {
          lastVideoTime = metadata.mediaTime ?? video.currentTime;
          processDetection(time);
          scheduleDetection();
        });
        return;
      }

      frame = requestAnimationFrame((time) => {
        const currentVideo = videoRef.current;

        if (
          currentVideo &&
          currentVideo.readyState >= 2 &&
          currentVideo.currentTime !== lastVideoTime
        ) {
          lastVideoTime = currentVideo.currentTime;
          processDetection(time);
        }

        scheduleDetection();
      });
    };

    const init = async () => {
      try {
        const createdTracker = await createHandTracker();

        if (disposed) {
          createdTracker.close();
          return;
        }

        tracker = createdTracker;
        scheduleDetection();
      } catch (error) {
        console.error(error);
        debugInfoRef.current = {
          ...debugInfoRef.current,
          trackerReady: false,
          trackerError: error.message,
        };
      }
    };

    init();

    return () => {
      disposed = true;
      clearIntroTimer();
      cancelAnimationFrame(frame);

      if (
        videoFrame &&
        scheduledVideo &&
        typeof scheduledVideo.cancelVideoFrameCallback === 'function'
      ) {
        scheduledVideo.cancelVideoFrameCallback(videoFrame);
      }

      handPreviewRef.current = createEmptyPreviewState();
      tracker?.close();
    };
  }, []);

  return (
    <div className="app-shell">
      <canvas ref={canvasRef} className="stage-canvas" />

      {heroMessage ? (
        <div className="hero-message" aria-hidden="true">
          <div className="hero-message__text">{heroMessage}</div>
        </div>
      ) : null}

      <PromptOverlay text={prompt} />
      <CameraPreview videoRef={videoRef} overlayRef={handPreviewRef} />
      {import.meta.env.DEV ? <DebugPanel infoRef={debugInfoRef} /> : null}
    </div>
  );
}
