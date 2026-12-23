import { useEffect, useRef, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { useFrames } from '../context/FramesContext';
import { FrameImage } from '../components/FrameImage';

export function TryOn() {
  const [params] = useSearchParams();
  const { frames } = useFrames();
  const [selectedId, setSelectedId] = useState<string | null>(params.get('frame'));
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const frameImgRef = useRef<HTMLImageElement | null>(null);

  const [status, setStatus] = useState<'idle' | 'starting' | 'running' | 'error' | 'denied'>('idle');
  const [message, setMessage] = useState<string>('');
  const [faceDetected, setFaceDetected] = useState(false);
  const [loadingModel, setLoadingModel] = useState(false);

  // Smoothing state for landmark positions
  const smoothRef = useRef<{ midX: number; midY: number; eyeDist: number; angle: number } | null>(null);
  // Alignment offset (for reset)
  const [alignment, setAlignment] = useState({ offsetX: 0, offsetY: 0, scale: 1, rotation: 0 });

  // Preload selected frame image into an Image element
  useEffect(() => {
    if (!selectedId) {
      frameImgRef.current = null;
      return;
    }
    const frame = frames.find(f => f.id === selectedId);
    if (!frame) return;
    (async () => {
      const { getImageUrl } = await import('../lib/db');
      const url = await getImageUrl(frame.imageId);
      if (!url) return;
      const img = new Image();
      img.onload = () => { frameImgRef.current = img; };
      img.src = url;
    })();
  }, [selectedId, frames]);

  const resetAlignment = useCallback(() => {
    setAlignment({ offsetX: 0, offsetY: 0, scale: 1, rotation: 0 });
    smoothRef.current = null;
  }, []);

  const stopCamera = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setStatus('idle');
    setFaceDetected(false);
    smoothRef.current = null;
  }, []);

  const startCamera = useCallback(async () => {
    setStatus('starting');
    setMessage('');
    setLoadingModel(true);
    try {
      // init landmarker lazily
      if (!landmarkerRef.current) {
        const vision = await FilesetResolver.forVisionTasks();
        landmarkerRef.current = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          },
          runningMode: 'VIDEO',
          numFaces: 1,
        });
      }
      setLoadingModel(false);

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();

      setStatus('running');

      const loop = () => {
        const v = videoRef.current;
        const c = canvasRef.current;
        const lm = landmarkerRef.current;
        if (!v || !c || !lm) {
          rafRef.current = requestAnimationFrame(loop);
          return;
        }
        if (v.readyState < 2) {
          rafRef.current = requestAnimationFrame(loop);
          return;
        }
        // sync canvas size
        if (c.width !== v.videoWidth || c.height !== v.videoHeight) {
          c.width = v.videoWidth || 640;
          c.height = v.videoHeight || 480;
        }
        const ctx = c.getContext('2d');
        if (!ctx) {
          rafRef.current = requestAnimationFrame(loop);
          return;
        }
        ctx.clearRect(0, 0, c.width, c.height);

        let detected = false;
        try {
          const now = performance.now();
          const result = lm.detectForVideo(v, now);
          if (result.faceLandmarks && result.faceLandmarks.length > 0) {
            detected = true;
            const lms = result.faceLandmarks[0];

            // eye landmarks (MediaPipe indices)
            const leftOuter = lms[33];
            const leftInner = lms[133];
            const rightInner = lms[362];
            const rightOuter = lms[263];

            const leftEye = averagePoints([leftOuter, leftInner]);
            const rightEye = averagePoints([rightInner, rightOuter]);

            // raw measurements
            const rawMidX = ((leftEye.x + rightEye.x) / 2) * c.width;
            const rawMidY = ((leftEye.y + rightEye.y) / 2) * c.height;
            const dx = (rightEye.x - leftEye.x) * c.width;
            const dy = (rightEye.y - leftEye.y) * c.height;
            const rawEyeDist = Math.hypot(dx, dy);
            const rawAngle = Math.atan2(dy, dx);

            // smoothing (exponential moving average)
            const alpha = 0.35;
            if (!smoothRef.current) {
              smoothRef.current = { midX: rawMidX, midY: rawMidY, eyeDist: rawEyeDist, angle: rawAngle };
            } else {
              const s = smoothRef.current;
              s.midX = s.midX + alpha * (rawMidX - s.midX);
              s.midY = s.midY + alpha * (rawMidY - s.midY);
              s.eyeDist = s.eyeDist + alpha * (rawEyeDist - s.eyeDist);
              // angle smoothing with wraparound
              let diff = rawAngle - s.angle;
              while (diff > Math.PI) diff -= 2 * Math.PI;
              while (diff < -Math.PI) diff += 2 * Math.PI;
              s.angle = s.angle + alpha * diff;
            }
            const s = smoothRef.current!;

            const img = frameImgRef.current;
            if (img && img.complete && img.naturalWidth > 0) {
              // Scale frame width relative to eye distance
              const baseScale = 2.4;
              const frameWidth = s.eyeDist * baseScale * alignment.scale;
              const aspect = img.naturalHeight / img.naturalWidth;
              const frameHeight = frameWidth * aspect;

              // Position: midpoint between eyes, shifted slightly up toward nose bridge
              const drawX = s.midX + alignment.offsetX;
              const drawY = s.midY + alignment.offsetY - s.eyeDist * 0.15;

              ctx.save();
              ctx.translate(drawX, drawY);
              ctx.rotate(s.angle + alignment.rotation);
              // draw only the transparent frame image
              ctx.drawImage(img, -frameWidth / 2, -frameHeight / 2, frameWidth, frameHeight);
              ctx.restore();
            }
          }
        } catch {
          // ignore per-frame errors
        }
        setFaceDetected(detected);
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    } catch (err: any) {
      console.error(err);
      setLoadingModel(false);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
      if (videoRef.current) videoRef.current.srcObject = null;
      if (err && err.name === 'NotAllowedError') {
        setStatus('denied');
        setMessage('Camera permission was denied. Please allow camera access in your browser settings.');
      } else {
        setStatus('error');
        setMessage(err?.message || 'Failed to start camera.');
      }
    }
  }, [alignment]);

  useEffect(() => {
    return () => {
      stopCamera();
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
        landmarkerRef.current = null;
      }
    };
  }, [stopCamera]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <h1 className="text-3xl font-bold text-gray-900 mb-4">Virtual Try-On</h1>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2">
          <div className="relative bg-black rounded-xl overflow-hidden aspect-video">
            <video
              ref={videoRef}
              className="w-full h-full object-cover"
              playsInline
              muted
              style={{ transform: 'scaleX(-1)' }}
            />
            <canvas
              ref={canvasRef}
              className="absolute top-0 left-0 w-full h-full pointer-events-none"
              style={{ transform: 'scaleX(-1)' }}
            />
            {status !== 'running' && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-white p-4 text-center">
                {status === 'idle' && 'Camera is off. Click "Start Camera" to begin.'}
                {status === 'starting' && (loadingModel ? 'Loading face detector...' : 'Starting camera...')}
                {status === 'denied' && message}
                {status === 'error' && message}
              </div>
            )}
            {status === 'running' && !faceDetected && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/60 text-white text-sm px-3 py-1.5 rounded-full">
                No face detected. Look at the camera.
              </div>
            )}
          </div>

          <div className="flex gap-3 mt-4 flex-wrap">
            {status !== 'running' ? (
              <button onClick={startCamera} className="px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                Start Camera
              </button>
            ) : (
              <button onClick={stopCamera} className="px-5 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700">
                Stop Camera
              </button>
            )}
            <button
              onClick={resetAlignment}
              className="px-5 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50"
              disabled={status !== 'running'}
            >
              Reset Alignment
            </button>
          </div>
          {message && status !== 'running' && (
            <p className="text-sm text-red-600 mt-2">{message}</p>
          )}
        </div>

        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Choose a Frame</h2>
          <div className="space-y-3 max-h-[60vh] overflow-y-auto">
            {frames.map(f => (
              <button
                key={f.id}
                onClick={() => setSelectedId(f.id)}
                className={`w-full flex items-center gap-3 p-2 rounded-lg border transition ${
                  selectedId === f.id ? 'border-blue-600 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'
                }`}
              >
                <div className="w-16 h-12 bg-gray-100 rounded flex items-center justify-center">
                  <FrameImage imageId={f.imageId} alt={f.name} className="max-h-full max-w-full object-contain" />
                </div>
                <div className="text-left">
                  <div className="text-sm font-medium text-gray-900">{f.name}</div>
                  <div className="text-xs text-gray-500">{f.brand} · ₹{f.price}</div>
                </div>
              </button>
            ))}
          </div>
          {selectedId && (
            <p className="text-xs text-gray-500 mt-3">Switching frames is instant — no need to restart the camera.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function averagePoints(pts: any[]) {
  const s = pts.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: s.x / pts.length, y: s.y / pts.length };
}