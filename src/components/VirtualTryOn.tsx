import React, { useState, useRef, useEffect } from 'react';

/**
 * 10 Men's Hairstyle Collection with Transparent PNGs
 */
interface HairstyleItem {
  id: string;
  name: string;
  category: string;
  density: string;
  image: string;
}

const HAIRSTYLE_LIBRARY: HairstyleItem[] = [
  {
    id: 'hero-style',
    name: '★ Hero Style (Signature)',
    category: 'Layered Flow / Medium',
    density: '130% Volume',
    image: '/hairstyles/hero-style.png'
  },
  {
    id: 'classic-short',
    name: '1. Classic Short',
    category: 'Short / Natural',
    density: '115% Density',
    image: '/hairstyles/01_classic_short.png'
  },
  {
    id: 'highlighted-quiff',
    name: '2. Highlighted Quiff',
    category: 'Medium / Textured Lift',
    density: '125% Density',
    image: '/hairstyles/02_highlighted_quiff.png'
  },
  {
    id: 'wavy-volume',
    name: '3. Wavy Volume',
    category: 'Wavy / Full Texture',
    density: '130% Density',
    image: '/hairstyles/03_wavy_volume.png'
  },
  {
    id: 'side-swept',
    name: '4. Side Fringe / Swept',
    category: 'Fringe / Korean Swept',
    density: '120% Density',
    image: '/hairstyles/04_side_swept.png'
  },
  {
    id: 'high-fade',
    name: '5. High Fade',
    category: 'Fade / Modern Crop',
    density: '120% Density',
    image: '/hairstyles/05_high_fade.png'
  },
  {
    id: 'silver-swept',
    name: '6. Silver Swept',
    category: 'Silver / Grey Natural',
    density: '125% Density',
    image: '/hairstyles/06_silver_swept.png'
  },
  {
    id: 'textured-pompadour',
    name: '7. Textured Pompadour',
    category: 'Volume / Gentleman Lift',
    density: '130% Full Lift',
    image: '/hairstyles/07_textured_pompadour.png'
  },
  {
    id: 'layered-fringe',
    name: '8. Layered Fringe',
    category: 'Fringe / Youth Layered',
    density: '120% Density',
    image: '/hairstyles/08_layered_fringe.png'
  },
  {
    id: 'medium-feathered',
    name: '9. Medium Feathered',
    category: 'Feathered / Flow',
    density: '120% Density',
    image: '/hairstyles/09_medium_feathered.png'
  },
  {
    id: 'messy-volume',
    name: '10. Messy Volume',
    category: 'Casual / Dense Volume',
    density: '135% Full Volume',
    image: '/hairstyles/10_messy_volume.png'
  }
];

/**
 * Clean front-facing sample portrait with thinning crown
 */
const SAMPLE_PORTRAIT_URI = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 750" width="600" height="750">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#f3efe8"/>
        <stop offset="100%" stop-color="#e5ddd0"/>
      </linearGradient>
      <linearGradient id="skin" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#e8b896"/>
        <stop offset="100%" stop-color="#d49c76"/>
      </linearGradient>
    </defs>
    <rect width="600" height="750" fill="url(#bg)"/>
    <!-- Shoulders & Collar -->
    <path d="M90,750 C100,605 185,555 300,555 C415,555 500,605 510,750 Z" fill="#2F2F2F"/>
    <path d="M235,558 L300,635 L365,558 Z" fill="#FAF8F5"/>
    <!-- Neck -->
    <rect x="248" y="465" width="104" height="115" rx="30" fill="#c98e67"/>
    <!-- Ears -->
    <ellipse cx="166" cy="345" rx="22" ry="42" fill="#d9a17b"/>
    <ellipse cx="434" cy="345" rx="22" ry="42" fill="#d9a17b"/>
    <!-- Side hair -->
    <path d="M168,255 C160,295 164,340 176,375 C182,340 184,290 186,250 Z" fill="#2c2623"/>
    <path d="M432,255 C440,295 436,340 424,375 C418,340 416,290 414,250 Z" fill="#2c2623"/>
    <!-- Head Shape -->
    <path d="M174,315 C174,175 225,132 300,132 C375,132 426,175 426,315 C426,435 375,515 300,515 C225,515 174,435 174,315 Z" fill="url(#skin)"/>
    <!-- Eyebrows -->
    <path d="M214,300 Q246,288 276,298" fill="none" stroke="#2c2623" stroke-width="8" stroke-linecap="round"/>
    <path d="M324,298 Q354,288 386,300" fill="none" stroke="#2c2623" stroke-width="8" stroke-linecap="round"/>
    <!-- Eyes -->
    <ellipse cx="246" cy="332" rx="18" ry="11" fill="#ffffff"/>
    <circle cx="248" cy="332" r="7" fill="#241c18"/>
    <circle cx="251" cy="329" r="2.5" fill="#ffffff"/>
    <ellipse cx="354" cy="332" rx="18" ry="11" fill="#ffffff"/>
    <circle cx="352" cy="332" r="7" fill="#241c18"/>
    <circle cx="355" cy="329" r="2.5" fill="#ffffff"/>
    <!-- Nose -->
    <path d="M300,322 L292,390 Q300,398 310,390" fill="none" stroke="#b97d58" stroke-width="4" stroke-linecap="round"/>
    <!-- Light Beard / Jawline Shadow -->
    <path d="M188,395 C198,472 244,515 300,515 C356,515 402,472 412,395 C395,442 355,478 300,478 C245,478 205,442 188,395 Z" fill="#2c2623" opacity="0.16"/>
    <!-- Smile -->
    <path d="M262,434 Q300,456 338,434" fill="none" stroke="#9d5d43" stroke-width="5" stroke-linecap="round"/>
  </svg>
`.trim())}`;

export default function VirtualTryOn() {
  const [selectedStyle, setSelectedStyle] = useState<HairstyleItem>(HAIRSTYLE_LIBRARY[0]);
  const [userImage, setUserImage] = useState<string | null>(null);
  const [customHairPng, setCustomHairPng] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  // Studio Interactive Controls
  const [scale, setScale] = useState(100);              // Size (50% to 160%)
  const [widthRatio, setWidthRatio] = useState(100);    // Width Stretch (70% to 140%)
  const [rotation, setRotation] = useState(0);          // Tilt (-45deg to +45deg)
  const [isFlipped, setIsFlipped] = useState(false);    // Horizontal Flip
  const [opacity, setOpacity] = useState(100);          // Opacity (50% to 100%)
  const [brightness, setBrightness] = useState(100);    // Shade Tone (70% to 130%)
  const [posX, setPosX] = useState(0);                  // X Position
  const [posY, setPosY] = useState(0);                  // Y Position

  // Dragging state on canvas
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [imageTick, setImageTick] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const customHairInputRef = useRef<HTMLInputElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  const baseImgRef = useRef<HTMLImageElement | null>(null);
  const patchImgRef = useRef<HTMLImageElement | null>(null);

  const [busyMessage, setBusyMessage] = useState<string | null>(null);

  // Active hair image source (preset or user-uploaded PNG)
  const activeHairSrc = customHairPng || selectedStyle.image;

  const showBusyNotification = () => {
    setBusyMessage('Shamim Sir Is Busy');
    setTimeout(() => {
      setBusyMessage(null);
    }, 3500);
  };

  // Start Camera
  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera access is not supported by your browser. Use "Upload Photo" or "Load Sample Face".');
      return;
    }

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 960 } },
          audio: false
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }

      mediaStreamRef.current = stream;
      setIsCameraActive(true);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play().catch((e) => console.error('Video play error:', e));
          };
        }
      }, 50);
    } catch (err: any) {
      console.error('Camera error:', err);
      let msg = 'Camera access was denied or is unavailable. Use "Load Sample Face" or "Upload Photo" to test.';
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        msg = 'Camera permission was denied. Allow camera access in your browser or upload a photo.';
      } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
        msg = 'No camera device found on this system.';
      }
      setCameraError(msg);
    }
  };

  const stopCamera = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement('canvas');
    const w = video.videoWidth || 720;
    const h = video.videoHeight || 960;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, w, h);
      setUserImage(canvas.toDataURL('image/jpeg', 0.92));
      stopCamera();
    }
  };

  useEffect(() => {
    return () => {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setUserImage(event.target?.result as string);
      stopCamera();
    };
    reader.readAsDataURL(file);
  };

  const handleCustomHairUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setCustomHairPng(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const loadSamplePortrait = () => {
    setCameraError(null);
    stopCamera();
    setScale(100);
    setWidthRatio(100);
    setRotation(0);
    setIsFlipped(false);
    setPosX(0);
    setPosY(15);
    setBrightness(100);
    setUserImage(SAMPLE_PORTRAIT_URI);
  };

  // 1. Cache base photo
  useEffect(() => {
    if (!userImage) {
      baseImgRef.current = null;
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) {
        baseImgRef.current = img;
        setImageTick((t) => t + 1);
      }
    };
    img.src = userImage;
    return () => {
      cancelled = true;
    };
  }, [userImage]);

  // 2. Cache active hair overlay
  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) {
        patchImgRef.current = img;
        setImageTick((t) => t + 1);
      }
    };
    img.src = activeHairSrc;
    return () => {
      cancelled = true;
    };
  }, [activeHairSrc]);

  // 3. Render Canvas with drag, rotate, flip, and scale
  useEffect(() => {
    const canvas = canvasRef.current;
    const baseImg = baseImgRef.current;
    if (!canvas || !baseImg) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = baseImg.naturalWidth || 600;
    const height = baseImg.naturalHeight || 750;

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(baseImg, 0, 0, canvas.width, canvas.height);

    if (showOriginal) return;

    const patchImg = patchImgRef.current;
    if (!patchImg) return;

    ctx.save();

    const patchNaturalW = patchImg.naturalWidth || 400;
    const patchNaturalH = patchImg.naturalHeight || 300;
    const baseW = canvas.width * 0.55 * (scale / 100) * (widthRatio / 100);
    const baseH = baseW * (patchNaturalH / patchNaturalW);

    const centerX = canvas.width / 2 + posX * (canvas.width / 600);
    const centerY = canvas.height * 0.22 + posY * (canvas.height / 600);

    ctx.translate(centerX, centerY);
    ctx.rotate((rotation * Math.PI) / 180);
    if (isFlipped) {
      ctx.scale(-1, 1);
    }

    ctx.globalAlpha = opacity / 100;
    ctx.filter = `brightness(${brightness}%)`;

    ctx.drawImage(patchImg, -baseW / 2, -baseH / 2, baseW, baseH);

    ctx.restore();
  }, [imageTick, scale, widthRatio, rotation, isFlipped, opacity, posX, posY, brightness, showOriginal]);

  // Canvas Mouse Dragging
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    setPosX((prev) => prev + dx * 0.8);
    setPosY((prev) => prev + dy * 0.8);
  };

  const handleMouseUp = () => setIsDragging(false);

  // Canvas Touch Dragging
  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      dragStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDragging || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - dragStartRef.current.x;
    const dy = e.touches[0].clientY - dragStartRef.current.y;
    dragStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    setPosX((prev) => prev + dx * 0.8);
    setPosY((prev) => prev + dy * 0.8);
  };

  const downloadOrShare = () => {
    if (!canvasRef.current) return;
    try {
      const link = document.createElement('a');
      link.download = `shamim-hair-studio-${selectedStyle.id}.jpg`;
      link.href = canvasRef.current.toDataURL('image/jpeg', 0.95);
      link.click();
      setDownloadNotice('Look downloaded successfully!');
      setTimeout(() => setDownloadNotice(null), 2500);
    } catch (err) {
      console.error('Download failed:', err);
      setDownloadNotice('Could not export image in this browser context.');
      setTimeout(() => setDownloadNotice(null), 3000);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-stone-200 overflow-hidden">
      {/* Header Studio Banner */}
      <div className="bg-charcoal text-ivory px-4 sm:px-6 py-3 flex items-center justify-between text-xs border-b border-primary/30">
        <div className="flex items-center space-x-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          <span className="font-medium">
            Hair Studio v1 • 10 Men's Hairstyle PNGs • Direct Drag-to-Position Enabled
          </span>
        </div>
        <span className="hidden sm:inline-block text-primary font-semibold shrink-0 ml-3">
          100% Private Client Mirror
        </span>
      </div>

      <div className="p-4 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* Left: Canvas / Camera Display Area */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center bg-stone-50 rounded-xl border border-stone-200 p-4 min-h-[460px] relative">
          {!userImage && !isCameraActive && (
            <div className="text-center py-8 px-4 max-w-md space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-primary/15 flex items-center justify-center text-primary-dark">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                  />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <h3 className="font-serif text-2xl font-bold text-charcoal">
                Interactive Hair Studio
              </h3>
              <p className="text-sm text-stone-600">
                Load our sample portrait or upload your own selfie to position, drag, flip, and resize 10 professional men's hairstyles.
              </p>

              {cameraError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-left text-xs text-red-700 space-y-1">
                  <div className="font-bold">⚠️ Camera Note:</div>
                  <div>{cameraError}</div>
                </div>
              )}

              {busyMessage && (
                <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg text-center text-sm font-bold text-amber-900 shadow-sm animate-bounce">
                  ⏳ {busyMessage}
                </div>
              )}

              <div className="flex flex-col sm:flex-row flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={loadSamplePortrait}
                  className="px-5 py-3 bg-primary hover:bg-primary-hover text-charcoal font-bold text-sm rounded-lg shadow transition flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <span>✨ Load Sample Face</span>
                </button>
                <button
                  type="button"
                  onClick={showBusyNotification}
                  className="px-5 py-3 bg-stone-300 hover:bg-stone-400 text-stone-700 font-medium text-sm rounded-lg shadow-sm transition flex items-center justify-center space-x-2 cursor-not-allowed opacity-80"
                  title="Shamim Sir Is Busy"
                >
                  <svg className="w-4 h-4 text-stone-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                    />
                  </svg>
                  <span>Use Live Camera</span>
                </button>
                <button
                  type="button"
                  onClick={showBusyNotification}
                  className="px-5 py-3 bg-stone-100 border border-stone-300 hover:bg-stone-200 text-stone-600 font-medium text-sm rounded-lg shadow-sm transition flex items-center justify-center space-x-2 cursor-not-allowed opacity-80"
                  title="Shamim Sir Is Busy"
                >
                  <svg className="w-4 h-4 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                    />
                  </svg>
                  <span>Upload Photo</span>
                </button>
              </div>
            </div>
          )}

          {/* Live Webcam Stream */}
          {isCameraActive && (
            <div className="w-full h-full flex flex-col items-center">
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full max-h-[440px] object-cover rounded-lg shadow bg-black"
              />
              <div className="flex gap-4 mt-4">
                <button
                  type="button"
                  onClick={capturePhoto}
                  className="px-6 py-2.5 bg-primary hover:bg-primary-hover text-charcoal font-bold rounded-lg shadow cursor-pointer"
                >
                  📸 Capture Photo
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-4 py-2.5 bg-stone-200 hover:bg-stone-300 text-charcoal font-semibold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Interactive Canvas */}
          {userImage && (
            <div className="w-full flex flex-col items-center select-none">
              <div className="relative rounded-lg overflow-hidden border border-stone-300 shadow-md max-w-full bg-white">
                <canvas
                  ref={canvasRef}
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onTouchStart={handleTouchStart}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleMouseUp}
                  className="max-h-[460px] w-auto max-w-full object-contain mx-auto block cursor-move"
                  title="Click & Drag directly to move hairstyle"
                />
                {showOriginal && (
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-black/75 text-white text-[11px] font-semibold">
                    Original (Before)
                  </span>
                )}
                <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-sm text-white text-[10px] px-2 py-0.5 rounded pointer-events-none">
                  💡 Drag on face to reposition
                </div>
              </div>

              {downloadNotice && (
                <div className="mt-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                  {downloadNotice}
                </div>
              )}

              {/* Action Toolbar */}
              <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
                <button
                  type="button"
                  onMouseDown={() => setShowOriginal(true)}
                  onMouseUp={() => setShowOriginal(false)}
                  onMouseLeave={() => setShowOriginal(false)}
                  onTouchStart={() => setShowOriginal(true)}
                  onTouchEnd={() => setShowOriginal(false)}
                  className="px-3.5 py-2 text-xs font-bold rounded-lg bg-stone-200 hover:bg-stone-300 text-charcoal transition cursor-pointer"
                >
                  Hold for Before
                </button>

                <button
                  type="button"
                  onClick={() => setIsFlipped(!isFlipped)}
                  className={`px-3.5 py-2 text-xs font-bold rounded-lg border transition cursor-pointer ${
                    isFlipped ? 'bg-primary text-charcoal border-primary' : 'bg-white text-charcoal border-stone-300'
                  }`}
                >
                  ⇄ Flip Horizontally
                </button>

                <button
                  type="button"
                  onClick={downloadOrShare}
                  className="px-3.5 py-2 text-xs font-bold rounded-lg bg-charcoal text-white hover:bg-black transition flex items-center space-x-1.5 cursor-pointer"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  <span>Download Look</span>
                </button>

                <a
                  href={`https://wa.me/917903817049?text=${encodeURIComponent(
                    `Hi Shamim Hair Wig Expert, I tried the ${selectedStyle.name} on your Hair Studio tool! I'd like a consultation.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition flex items-center space-x-1.5"
                >
                  <span>WhatsApp Shamim</span>
                </a>

                <button
                  type="button"
                  onClick={() => setUserImage(null)}
                  className="px-2.5 py-2 text-xs text-stone-500 hover:text-stone-800 underline cursor-pointer"
                >
                  New Photo
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: 10 Hairstyles Library & Studio Precision Sliders */}
        <div className="lg:col-span-5 space-y-4">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-charcoal">
                Men's Hairstyle Library (10)
              </h3>
              <button
                type="button"
                onClick={() => customHairInputRef.current?.click()}
                className="text-xs text-primary font-bold hover:underline cursor-pointer flex items-center space-x-1"
              >
                <span>+ Upload Custom PNG</span>
              </button>
              <input
                ref={customHairInputRef}
                type="file"
                accept="image/png"
                onChange={handleCustomHairUpload}
                className="hidden"
              />
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              Select any of the 10 transparent cutouts:
            </p>

            {customHairPng && (
              <div className="mt-2 p-2 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between text-xs text-emerald-800">
                <span>✓ Using Custom Hairstyle PNG</span>
                <button
                  type="button"
                  onClick={() => setCustomHairPng(null)}
                  className="text-stone-500 underline text-[11px]"
                >
                  Remove
                </button>
              </div>
            )}

            {/* 10 Hairstyle Grid */}
            <div className="grid grid-cols-2 gap-2 mt-3 max-h-56 overflow-y-auto pr-1">
              {HAIRSTYLE_LIBRARY.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => {
                    setCustomHairPng(null);
                    setSelectedStyle(style);
                  }}
                  className={`p-2 text-left rounded-xl border text-xs transition flex flex-col justify-between cursor-pointer ${
                    selectedStyle.id === style.id && !customHairPng
                      ? 'border-primary bg-primary/15 ring-1 ring-primary'
                      : 'border-stone-200 hover:border-stone-300 bg-white'
                  }`}
                >
                  <div className="font-semibold text-charcoal truncate">{style.name}</div>
                  <div className="text-[11px] text-stone-500 mt-0.5">{style.category}</div>
                  <div className="text-[10px] text-primary-dark font-bold mt-0.5">{style.density}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Styling Sliders */}
          <div className="p-4 bg-ivory rounded-xl border border-stone-200 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-charcoal">
                Studio Precision Controls
              </h4>
              <button
                type="button"
                onClick={() => {
                  setScale(100);
                  setWidthRatio(100);
                  setRotation(0);
                  setIsFlipped(false);
                  setOpacity(100);
                  setBrightness(100);
                  setPosX(0);
                  setPosY(0);
                }}
                className="text-[11px] text-stone-500 hover:text-charcoal underline cursor-pointer"
              >
                Reset All
              </button>
            </div>

            {/* 1. Size / Scale */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-stone-600">
                <span>Hair Scale / Overall Size</span>
                <span className="font-semibold text-charcoal">{scale}%</span>
              </div>
              <input
                type="range"
                min="50"
                max="160"
                value={scale}
                onChange={(e) => setScale(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer"
              />
            </div>

            {/* 2. Width Aspect Stretch */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-stone-600">
                <span>Head Width Stretch</span>
                <span className="font-semibold text-charcoal">{widthRatio}%</span>
              </div>
              <input
                type="range"
                min="70"
                max="140"
                value={widthRatio}
                onChange={(e) => setWidthRatio(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer"
              />
            </div>

            {/* 3. Rotation / Tilt */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-stone-600">
                <span>Head Tilt / Rotation</span>
                <span className="font-semibold text-charcoal">{rotation}°</span>
              </div>
              <input
                type="range"
                min="-45"
                max="45"
                value={rotation}
                onChange={(e) => setRotation(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer"
              />
            </div>

            {/* 4. Opacity Blending */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-stone-600">
                <span>Hairline Blend / Opacity</span>
                <span className="font-semibold text-charcoal">{opacity}%</span>
              </div>
              <input
                type="range"
                min="50"
                max="100"
                value={opacity}
                onChange={(e) => setOpacity(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer"
              />
            </div>

            {/* 5. Brightness / Shade */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-stone-600">
                <span>Shade Tone / Brightness</span>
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

          <div className="p-3.5 rounded-xl bg-primary/15 border border-primary/30 text-xs text-charcoal space-y-1">
            <div className="font-bold">✂️ Shamim Studio Pro-Tip:</div>
            <p className="text-stone-700 leading-relaxed">
              Use your mouse or finger to drag the hairstyle into place on the forehead. Adjust width and rotation to match head turn.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
