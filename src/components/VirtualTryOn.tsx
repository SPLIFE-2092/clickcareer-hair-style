import React, { useState, useRef, useEffect } from 'react';

// Top Hair Patch Styles curated locally for zero CORS errors and instant loading
const PATCH_STYLES = [
  {
    id: 'french-lace-natural',
    name: 'French Lace Natural Hairline',
    type: 'Lace Base',
    density: '120% Medium',
    image: '/images/tryon/french-lace.png'
  },
  {
    id: 'miracle-pu-skin',
    name: 'Miracle Skin Invisible Scalp',
    type: '0.04mm Thin Skin',
    density: '115% Natural',
    image: '/images/tryon/pu-skin.png'
  },
  {
    id: 'mono-durable-comfort',
    name: 'Monofilament Long-Term Comfort',
    type: 'Fine Mono with PU Perimeter',
    density: '130% Full Volume',
    image: '/images/tryon/blonde-patch.png'
  },
  {
    id: 'silk-top-inject',
    name: 'Silk Top Injected Knotless',
    type: 'Silk Base',
    density: '125% High Density',
    image: '/images/tryon/miracle-patch.png'
  },
  {
    id: 'swiss-lace-active',
    name: 'Swiss Lace Breathable Active',
    type: 'Swiss Lace',
    density: '120% Sport Density',
    image: '/images/tryon/active-sport.png'
  },
  {
    id: 'q6-lace-poly-hybrid',
    name: 'Q6 French Lace & Poly Perimeter',
    type: 'Hybrid Lace/Skin',
    density: '120% Versatile',
    image: '/images/tryon/lace-frontal.png'
  }
];

export default function VirtualTryOn() {
  const [selectedStyle, setSelectedStyle] = useState(PATCH_STYLES[0]);
  const [userImage, setUserImage] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // 4 Controls
  const [scale, setScale] = useState(100);       // Size (60% to 160%)
  const [posX, setPosX] = useState(0);          // Horizontal Position (-100 to +100px)
  const [posY, setPosY] = useState(0);          // Vertical Position (-120 to +120px)
  const [brightness, setBrightness] = useState(100); // Brightness / Shade (70% to 130%)

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  // Start Camera
  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera access is not supported by your browser or is blocked. Please ensure you are on HTTPS or use Upload Photo.');
      return;
    }

    try {
      // 1. Try preferred front camera with ideal dimensions
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 960 } },
          audio: false
        });
      } catch (firstErr) {
        // Fallback to basic video constraint without strict dimensions
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false
        });
      }

      mediaStreamRef.current = stream;
      setIsCameraActive(true);

      // Give React a tick to mount video element if needed
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play().catch(e => console.error('Video play error:', e));
          };
        }
      }, 50);
    } catch (err: any) {
      console.error('Camera error:', err);
      let msg = 'Camera access was denied or is in use by another application. Please check your browser permissions or upload a photo instead.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        msg = 'Camera permission was denied. Please allow camera access in your browser settings (look for the camera icon in your address bar).';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        msg = 'No camera device found on this system. Please upload a selfie photo instead.';
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        msg = 'Camera is currently in use by another app (like Zoom or Teams). Please close other apps using the camera.';
      }
      setCameraError(msg);
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (video) {
      const canvas = document.createElement('canvas');
      const w = video.videoWidth || 720;
      const h = video.videoHeight || 960;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Draw video directly onto canvas
        ctx.drawImage(video, 0, 0, w, h);
        setUserImage(canvas.toDataURL('image/jpeg', 0.92));
        stopCamera();
      }
    }
  };

  const stopCamera = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(t => t.stop());
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setUserImage(event.target?.result as string);
        stopCamera();
      };
      reader.readAsDataURL(file);
    }
  };

  // Render combined view on canvas
  useEffect(() => {
    if (!canvasRef.current || !userImage) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const baseImg = new Image();
    baseImg.crossOrigin = 'anonymous';
    baseImg.src = userImage;

    baseImg.onload = () => {
      canvas.width = baseImg.naturalWidth;
      canvas.height = baseImg.naturalHeight;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(baseImg, 0, 0);

      // If "Show Original" is toggled, stop here
      if (showOriginal) return;

      // Draw Patch Overlay
      const patchImg = new Image();
      patchImg.crossOrigin = 'anonymous';
      patchImg.src = selectedStyle.image;

      patchImg.onload = () => {
        ctx.save();
        // Hair patch width proportional to face/head: 60% of canvas width adjusted by scale
        const patchBaseWidth = canvas.width * 0.62 * (scale / 100);
        const patchBaseHeight = patchBaseWidth * (patchImg.naturalHeight / patchImg.naturalWidth);
        const centerX = (canvas.width / 2) + (posX * (canvas.width / 600));
        const targetY = (canvas.height * 0.12) + (posY * (canvas.height / 600));

        // Apply shade / brightness filter
        ctx.filter = `brightness(${brightness}%)`;

        // Render transparent feathered hair patch on top of face/forehead
        ctx.drawImage(
          patchImg,
          centerX - patchBaseWidth / 2,
          targetY,
          patchBaseWidth,
          patchBaseHeight
        );
        ctx.restore();
      };
    };
  }, [userImage, selectedStyle, scale, posX, posY, brightness, showOriginal]);

  const downloadOrShare = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `shamim-hair-tryon-${selectedStyle.id}.jpg`;
    link.href = canvasRef.current.toDataURL('image/jpeg', 0.95);
    link.click();
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-stone-200 overflow-hidden">
      {/* Privacy Notice Banner */}
      <div className="bg-charcoal text-ivory px-6 py-3 flex items-center justify-between text-xs border-b border-primary/30">
        <div className="flex items-center space-x-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-medium">100% Private: Your photo stays on your device and is never uploaded or saved to any server.</span>
        </div>
        <span className="hidden sm:inline-block text-primary font-semibold">Instant Preview</span>
      </div>

      <div className="p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Interactive Canvas / Camera Area */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center bg-stone-50 rounded-xl border border-stone-200 p-4 min-h-[460px] relative">
          {!userImage && !isCameraActive && (
            <div className="text-center py-12 px-6 max-w-sm space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <h3 className="font-serif text-xl font-bold text-charcoal">See Yourself with Hair</h3>
              <p className="text-sm text-stone-600">
                Take a quick selfie or upload a front-facing photo to test our top hair patches instantly.
              </p>
              {cameraError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-left text-xs text-red-700 space-y-1">
                  <div className="font-bold flex items-center space-x-1">
                    <span>⚠️ Camera Issue:</span>
                  </div>
                  <div>{cameraError}</div>
                </div>
              )}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={startCamera}
                  className="px-5 py-3 bg-primary hover:bg-primary-hover text-charcoal font-bold text-sm rounded-lg shadow transition flex items-center justify-center space-x-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  <span>Use Live Camera</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-5 py-3 bg-white border border-stone-300 hover:border-charcoal text-charcoal font-semibold text-sm rounded-lg shadow-sm transition flex items-center justify-center space-x-2"
                >
                  <svg className="w-5 h-5 text-stone-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  </svg>
                  <span>Upload Photo</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>
            </div>
          )}

          {/* Live Camera View */}
          {isCameraActive && (
            <div className="w-full h-full flex flex-col items-center">
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full max-h-[480px] object-cover rounded-lg shadow"
              />
              <div className="flex gap-4 mt-4">
                <button
                  type="button"
                  onClick={capturePhoto}
                  className="px-6 py-2.5 bg-primary hover:bg-primary-hover text-charcoal font-bold rounded-lg shadow"
                >
                  📸 Capture Photo
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-4 py-2.5 bg-stone-200 hover:bg-stone-300 text-charcoal font-semibold rounded-lg"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Canvas Rendered Result */}
          {userImage && (
            <div className="w-full flex flex-col items-center">
              <div className="relative rounded-lg overflow-hidden border border-stone-300 shadow-md max-w-full">
                <canvas
                  ref={canvasRef}
                  className="max-h-[500px] w-auto object-contain mx-auto"
                />
              </div>

              {/* Action Toolbar */}
              <div className="flex flex-wrap items-center justify-center gap-3 mt-4">
                <button
                  type="button"
                  onMouseDown={() => setShowOriginal(true)}
                  onMouseUp={() => setShowOriginal(false)}
                  onTouchStart={() => setShowOriginal(true)}
                  onTouchEnd={() => setShowOriginal(false)}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-stone-200 hover:bg-stone-300 text-charcoal transition select-none"
                >
                  Hold for Before (Original)
                </button>

                <button
                  type="button"
                  onClick={downloadOrShare}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-charcoal text-white hover:bg-black transition flex items-center space-x-1.5"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  <span>Download Look</span>
                </button>

                <a
                  href={`https://wa.me/917903817049?text=${encodeURIComponent(`Hi Shamim Hair Wig Expert, I tried the ${selectedStyle.name} on your Virtual Try-On tool! I'd like to book an appointment / place an order.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition flex items-center space-x-1.5"
                >
                  <span>Send Look to Shamim on WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={() => { setUserImage(null); }}
                  className="px-3 py-2 text-xs text-stone-500 hover:text-stone-800 underline"
                >
                  New Photo
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Patch Styles Selector & Micro Adjustment Sliders */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <h3 className="font-serif text-lg font-bold text-charcoal">Select Hair System Style</h3>
            <p className="text-xs text-stone-500 mt-0.5">Click any patch style to apply to your forehead:</p>
            <div className="grid grid-cols-2 gap-2.5 mt-3 max-h-52 overflow-y-auto pr-1">
              {PATCH_STYLES.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => setSelectedStyle(style)}
                  className={`p-2.5 text-left rounded-xl border text-xs transition flex flex-col justify-between ${
                    selectedStyle.id === style.id
                      ? 'border-primary bg-primary/10 ring-1 ring-primary'
                      : 'border-stone-200 hover:border-stone-300 bg-white'
                  }`}
                >
                  <div className="font-semibold text-charcoal truncate">{style.name}</div>
                  <div className="text-[11px] text-stone-500 mt-1">{style.type}</div>
                  <div className="text-[10px] text-primary font-bold mt-1">{style.density}</div>
                </button>
              ))}
            </div>
          </div>

          {/* 4 Adjustment Sliders */}
          <div className="p-4 bg-ivory rounded-xl border border-stone-200 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-charcoal">Fine-Tune Patch Fit</h4>
              <button
                type="button"
                onClick={() => { setScale(100); setPosX(0); setPosY(0); setBrightness(100); }}
                className="text-[11px] text-stone-500 hover:text-charcoal underline"
              >
                Reset Position
              </button>
            </div>
            
            {/* 1. Size Slider */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-stone-600">
                <span>Patch Width / Scale</span>
                <span className="font-semibold text-charcoal">{scale}%</span>
              </div>
              <input
                type="range"
                min="60"
                max="150"
                value={scale}
                onChange={(e) => setScale(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer"
              />
            </div>

            {/* 2. Horizontal Position Slider */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-stone-600">
                <span>Horizontal Alignment (Left / Right)</span>
                <span className="font-semibold text-charcoal">{posX > 0 ? `+${posX}px` : `${posX}px`}</span>
              </div>
              <input
                type="range"
                min="-100"
                max="100"
                value={posX}
                onChange={(e) => setPosX(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer"
              />
            </div>

            {/* 3. Vertical Position Slider */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-stone-600">
                <span>Hairline Height (Up / Down)</span>
                <span className="font-semibold text-charcoal">{posY > 0 ? `+${posY}px` : `${posY}px`}</span>
              </div>
              <input
                type="range"
                min="-120"
                max="120"
                value={posY}
                onChange={(e) => setPosY(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer"
              />
            </div>

            {/* 4. Brightness / Shade Slider */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-stone-600">
                <span>Shade / Brightness Tone</span>
                <span className="font-semibold text-charcoal">{brightness}%</span>
              </div>
              <input
                type="range"
                min="70"
                max="130"
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer"
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-primary/10 border border-primary/20 text-xs text-charcoal space-y-1">
            <div className="font-bold flex items-center space-x-1">
              <span>💡 Expert Hair Stylist Tip:</span>
            </div>
            <p className="text-stone-600">
              In actual salon fitting, Shamim customizes and cuts the base to match your exact scalp template. The hairline is feathered for a 100% undetectable transition.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
