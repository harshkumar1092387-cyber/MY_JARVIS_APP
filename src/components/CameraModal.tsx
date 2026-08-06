import React, { useRef, useState, useEffect } from 'react';
import { X, Camera as CameraIcon, RefreshCw, Sparkles, AlertCircle } from 'lucide-react';

interface CameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAnalyzeImage: (imageBase64: string, prompt?: string) => void;
}

export const CameraModal: React.FC<CameraModalProps> = ({
  isOpen,
  onClose,
  onAnalyzeImage,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [visionPrompt, setVisionPrompt] = useState('');

  useEffect(() => {
    if (isOpen) {
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [isOpen]);

  const startCamera = async () => {
    setCameraError(null);
    setCapturedPhoto(null);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err: any) {
      setCameraError(err?.message || 'Could not access device camera');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
  };

  const handleTakeSnapshot = () => {
    if (!videoRef.current) return;
    const canvas = canvasRef.current || document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      setCapturedPhoto(dataUrl);
    }
  };

  const handleSendToJarvis = async () => {
    if (!capturedPhoto) return;
    setIsAnalyzing(true);
    await onAnalyzeImage(
      capturedPhoto,
      visionPrompt || 'Analyze this snapshot with your neural vision sensor and describe key findings, sir.'
    );
    setIsAnalyzing(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 font-mono animate-fade-in">
      <div className="w-full max-w-xl bg-slate-900 border border-cyan-500/40 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-cyan-500/20 bg-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-2 text-cyan-400 font-bold uppercase text-xs tracking-wider">
            <CameraIcon className="w-4 h-4 text-cyan-400" />
            <span>JARVIS Vision Sensor Subsystem</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded bg-slate-800 text-cyan-400 hover:text-cyan-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewfinder Area */}
        <div className="relative bg-slate-950 aspect-video flex items-center justify-center overflow-hidden border-b border-cyan-500/20">
          <canvas ref={canvasRef} className="hidden" />

          {capturedPhoto ? (
            <img src={capturedPhoto} alt="Snapshot" className="w-full h-full object-contain" />
          ) : cameraError ? (
            <div className="flex flex-col items-center gap-2 text-red-400 p-6 text-center text-xs">
              <AlertCircle className="w-8 h-8" />
              <span>{cameraError}</span>
              <button
                onClick={startCamera}
                className="mt-2 px-3 py-1.5 rounded bg-slate-800 border border-cyan-500/30 text-cyan-400 hover:bg-slate-700"
              >
                Retry Sensor
              </button>
            </div>
          ) : (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
          )}

          {/* Sci-fi Overlay Target Grid */}
          {!capturedPhoto && !cameraError && (
            <div className="absolute inset-0 pointer-events-none border-2 border-cyan-500/20 m-6 rounded-lg flex items-center justify-center">
              <div className="w-12 h-12 border border-cyan-400/50 rounded-full flex items-center justify-center animate-ping">
                <div className="w-2 h-2 bg-cyan-400 rounded-full" />
              </div>
              {/* Corner marks */}
              <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-cyan-400" />
              <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-cyan-400" />
              <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-cyan-400" />
              <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-cyan-400" />
            </div>
          )}
        </div>

        {/* Action Bar */}
        <div className="p-4 bg-slate-900 space-y-3">
          {capturedPhoto ? (
            <div className="space-y-3">
              <input
                type="text"
                value={visionPrompt}
                onChange={(e) => setVisionPrompt(e.target.value)}
                placeholder="Specific instructions for JARVIS vision scan (optional)..."
                className="w-full bg-slate-950 border border-cyan-500/30 rounded-lg p-2.5 text-xs text-cyan-200 placeholder-cyan-500/50 focus:outline-none focus:border-cyan-400"
              />

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setCapturedPhoto(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-cyan-300 border border-cyan-500/20 hover:bg-slate-700 flex items-center gap-1.5 text-xs"
                >
                  <RefreshCw className="w-4 h-4" /> Retake
                </button>
                <button
                  onClick={handleSendToJarvis}
                  disabled={isAnalyzing}
                  className="flex-1 py-2.5 rounded-xl bg-cyan-500 text-slate-950 font-bold hover:bg-cyan-400 flex items-center justify-center gap-2 text-xs shadow-[0_0_15px_rgba(6,182,212,0.4)]"
                >
                  <Sparkles className="w-4 h-4" /> {isAnalyzing ? 'Analyzing Image...' : 'Send to JARVIS'}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center">
              <button
                onClick={handleTakeSnapshot}
                disabled={!!cameraError}
                className="p-4 rounded-full bg-cyan-500 text-slate-950 font-bold hover:bg-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.6)] active:scale-95 transition-all"
                title="Capture Optical Frame"
              >
                <CameraIcon className="w-6 h-6" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
