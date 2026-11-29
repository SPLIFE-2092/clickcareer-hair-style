import React, { useState, useRef, useEffect } from 'react';

/**
 * Helper to convert an inline SVG string into a safe Data URI.
 * Using Data URIs avoids CORS canvas tainting and loads instantly.
 */
const svgToDataUri = (svg: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;

/**
 * Generates realistic, feathered hair-patch SVG overlays for each style
 * with scalp gradient shading, organic curve cutouts, and hair strand highlights.
 */
interface HairPatchSvgConfig {
  baseColor: string;
  highlightColor: string;
  shadowColor: string;
  styleVariant: 'natural' | 'skin' | 'blonde' | 'silk' | 'sport' | 'hybrid';
}

const createHairPatchSvg = ({ baseColor, highlightColor, shadowColor, styleVariant }: HairPatchSvgConfig) => {
  const shapes: Record<string, string> = {
    natural: `
      <path d="M55,195 C45,120 75,45 200,32 C325,45 355,120 345,195 C330,170 310,145 285,132 C255,122 230,136 200,134 C170,136 145,122 115,132 C90,145 70,170 55,195 Z" fill="url(#hairGrad)" />
      <path d="M75,165 C95,95 145,58 200,52 C255,58 305,95 325,165" fill="none" stroke="${highlightColor}" stroke-width="5" stroke-linecap="round" opacity="0.35"/>
      <path d="M95,148 C135,98 180,84 225,88 C265,92 295,112 312,145" fill="none" stroke="${shadowColor}" stroke-width="4" stroke-linecap="round" opacity="0.45"/>
      <path d="M120,135 C155,112 195,108 240,114 C270,118 290,128 302,138" fill="none" stroke="${highlightColor}" stroke-width="3" stroke-linecap="round" opacity="0.4"/>
    `,
    skin: `
      <path d="M58,185 C50,105 90,38 200,30 C310,38 350,105 342,185 C322,155 295,134 255,128 C225,124 205,134 190,132 C155,126 112,135 80,158 Z" fill="url(#hairGrad)" />
      <path d="M148,54 C145,86 150,110 156,128" fill="none" stroke="#f5d5b8" stroke-width="2.5" stroke-linecap="round" opacity="0.45"/>
      <path d="M158,62 C205,58 265,78 318,136" fill="none" stroke="${highlightColor}" stroke-width="4" stroke-linecap="round" opacity="0.35"/>
      <path d="M142,68 C115,82 88,108 72,148" fill="none" stroke="${highlightColor}" stroke-width="3.5" stroke-linecap="round" opacity="0.3"/>
    `,
    blonde: `
      <path d="M50,200 C38,118 78,34 200,24 C322,34 362,118 350,200 C332,168 302,142 265,134 C232,126 198,142 162,134 C118,125 82,154 50,200 Z" fill="url(#hairGrad)" />
      <path d="M72,158 C105,84 165,48 232,56 C278,62 314,96 332,152" fill="none" stroke="${highlightColor}" stroke-width="6" stroke-linecap="round" opacity="0.45"/>
      <path d="M98,142 C142,90 198,74 260,86 C290,92 310,114 322,138" fill="none" stroke="${shadowColor}" stroke-width="3.5" stroke-linecap="round" opacity="0.35"/>
    `,
    silk: `
      <path d="M46,204 C36,112 72,26 200,18 C328,26 364,112 354,204 C334,174 308,148 272,138 C236,128 200,144 164,138 C122,130 82,158 46,204 Z" fill="url(#hairGrad)" />
      <path d="M68,162 C98,76 155,40 200,36 C245,40 302,76 332,162" fill="none" stroke="${highlightColor}" stroke-width="7" stroke-linecap="round" opacity="0.3"/>
      <path d="M92,146 C135,88 188,68 252,78 C288,84 312,110 326,144" fill="none" stroke="${highlightColor}" stroke-width="4" stroke-linecap="round" opacity="0.35"/>
    `,
    sport: `
      <path d="M60,182 C54,112 86,44 200,36 C314,44 346,112 340,182 C320,152 296,136 266,130 L248,118 L232,132 L212,116 L194,132 L174,118 L156,132 L134,122 C106,134 80,152 60,182 Z" fill="url(#hairGrad)" />
      <path d="M88,136 C125,78 182,58 250,66 C284,70 308,94 324,130" fill="none" stroke="${highlightColor}" stroke-width="4.5" stroke-linecap="round" opacity="0.35"/>
    `,
    hybrid: `
      <path d="M52,192 C44,110 82,36 200,28 C318,36 356,110 348,192 C326,162 298,138 258,132 C222,126 196,138 158,130 C116,122 80,148 52,192 Z" fill="url(#hairGrad)" />
      <path d="M248,50 C252,84 246,112 240,130" fill="none" stroke="#f5d5b8" stroke-width="2" stroke-linecap="round" opacity="0.35"/>
      <path d="M82,150 C118,86 172,58 242,60" fill="none" stroke="${highlightColor}" stroke-width="5" stroke-linecap="round" opacity="0.35"/>
      <path d="M254,68 C288,80 314,108 328,148" fill="none" stroke="${highlightColor}" stroke-width="4" stroke-linecap="round" opacity="0.3"/>
    `
  };

  return svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 230" width="400" height="230">
      <defs>
        <linearGradient id="hairGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="${highlightColor}" />
          <stop offset="35%" stop-color="${baseColor}" />
          <stop offset="100%" stop-color="${shadowColor}" />
        </linearGradient>
        <filter id="softFeather" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="1.4" />
        </filter>
      </defs>
      <g filter="url(#softFeather)">
        ${shapes[styleVariant] || shapes.natural}
      </g>
    </svg>
  `);
};

/**
 * Clean front-facing sample portrait with thinning crown
 * so users can test Virtual Try-On immediately without waiting for webcam.
 */
const SAMPLE_PORTRAIT_URI = svgToDataUri(`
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
    <!-- Side hair (natural sides with thinning top so patch looks great) -->
    <path d="M168,255 C160,295 164,340 176,375 C182,340 184,290 186,250 Z" fill="#2c2623"/>
    <path d="M432,255 C440,295 436,340 424,375 C418,340 416,290 414,250 Z" fill="#2c2623"/>
    <!-- Head Shape -->
    <path d="M174,315 C174,175 225,132 300,132 C375,132 426,175 426,315 C426,435 375,515 300,515 C225,515 174,435 174,315 Z" fill="url(#skin)"/>
    <!-- Subtle Forehead Highlight -->
    <ellipse cx="300" cy="205" rx="68" ry="26" fill="#f5cfb2" opacity="0.45"/>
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
`);

// Top Hair Patch Styles curated with transparent SVG overlays for zero CORS issues
const PATCH_STYLES = [
  {
    id: 'french-lace-natural',
    name: 'French Lace Natural Hairline',
    type: 'Lace Base',
    density: '120% Medium',
    image: createHairPatchSvg({
      baseColor: '#1f1b18',
      highlightColor: '#3d3530',
      shadowColor: '#0e0c0a',
      styleVariant: 'natural'
    })
  },
  {
    id: 'miracle-pu-skin',
    name: 'Miracle Skin Invisible Scalp',
    type: '0.04mm Thin Skin',
    density: '115% Natural',
    image: createHairPatchSvg({
      baseColor: '#2c221c',
      highlightColor: '#503d31',
      shadowColor: '#140f0c',
      styleVariant: 'skin'
    })
  },
  {
    id: 'mono-durable-comfort',
    name: 'Monofilament Long-Term Comfort',
    type: 'Fine Mono with PU Perimeter',
    density: '130% Full Volume',
    image: createHairPatchSvg({
      baseColor: '#6d5133',
      highlightColor: '#9c784d',
      shadowColor: '#3f2e1b',
      styleVariant: 'blonde'
    })
  },
  {
    id: 'silk-top-inject',
    name: 'Silk Top Injected Knotless',
    type: 'Silk Base',
    density: '125% High Density',
    image: createHairPatchSvg({
      baseColor: '#181616',
      highlightColor: '#353131',
      shadowColor: '#080707',
      styleVariant: 'silk'
    })
  },
  {
    id: 'swiss-lace-active',
    name: 'Swiss Lace Breathable Active',
    type: 'Swiss Lace',
    density: '120% Sport Density',
    image: createHairPatchSvg({
      baseColor: '#25211e',
      highlightColor: '#48403a',
      shadowColor: '#110f0d',
      styleVariant: 'sport'
    })
  },
  {
    id: 'q6-lace-poly-hybrid',
    name: 'Q6 French Lace & Poly Perimeter',
    type: 'Hybrid Lace/Skin',
    density: '120% Versatile',
    image: createHairPatchSvg({
      baseColor: '#2e241f',
      highlightColor: '#56433a',
      shadowColor: '#15100e',
      styleVariant: 'hybrid'
    })
  }
];

export default function VirtualTryOn() {
  const [selectedStyle, setSelectedStyle] = useState(PATCH_STYLES[0]);
  const [userImage, setUserImage] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  // 4 Adjustment Controls
  const [scale, setScale] = useState(100);           // Size (60% to 150%)
  const [posX, setPosX] = useState(0);               // Horizontal (-100 to +100px)
  const [posY, setPosY] = useState(0);               // Vertical (-120 to +120px)
  const [brightness, setBrightness] = useState(100); // Shade / Brightness (70% to 130%)

  // Trigger redraws whenever cached images finish loading
  const [imageTick, setImageTick] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  // Cached HTMLImageElements so slider drags redraw smoothly at 60fps without image re-parsing
  const baseImgRef = useRef<HTMLImageElement | null>(null);
  const patchImgRef = useRef<HTMLImageElement | null>(null);

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Camera access is not supported by this browser. Try "Load Sample Face" or "Upload Photo".'
      );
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
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false
        });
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
      let msg =
        'Camera access was denied or is unavailable. Use "Load Sample Face" or "Upload Photo" to test.';
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        msg =
          'Camera permission was denied. Allow camera access in your browser settings (look for camera icon in address bar) or use "Load Sample Face".';
      } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
        msg = 'No camera device found. Please upload a photo or load the sample portrait.';
      } else if (err?.name === 'NotReadableError' || err?.name === 'TrackStartError') {
        msg = 'Camera is currently in use by another application.';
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

  // Cleanup camera stream on unmount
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

  const loadSamplePortrait = () => {
    setCameraError(null);
    stopCamera();
    setScale(92);
    setPosX(0);
    setPosY(10);
    setBrightness(100);
    setUserImage(SAMPLE_PORTRAIT_URI);
  };

  // 1. Load & cache the user's base photo only when userImage changes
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

  // 2. Load & cache the selected hair patch overlay only when selectedStyle changes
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
    img.src = selectedStyle.image;
    return () => {
      cancelled = true;
    };
  }, [selectedStyle.image]);

  // 3. Fast, flicker-free canvas redraw using cached image refs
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
    const patchNaturalH = patchImg.naturalHeight || 230;
    const patchBaseWidth = canvas.width * 0.62 * (scale / 100);
    const patchBaseHeight = patchBaseWidth * (patchNaturalH / patchNaturalW);
    const centerX = canvas.width / 2 + posX * (canvas.width / 600);
    const targetY = canvas.height * 0.12 + posY * (canvas.height / 600);

    ctx.filter = `brightness(${brightness}%)`;
    ctx.drawImage(
      patchImg,
      centerX - patchBaseWidth / 2,
      targetY,
      patchBaseWidth,
      patchBaseHeight
    );
    ctx.restore();
  }, [imageTick, scale, posX, posY, brightness, showOriginal]);

  const downloadOrShare = () => {
    if (!canvasRef.current) return;
    try {
      const link = document.createElement('a');
      link.download = `shamim-hair-tryon-${selectedStyle.id}.jpg`;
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
      {/* Privacy Notice Banner */}
      <div className="bg-charcoal text-ivory px-4 sm:px-6 py-3 flex items-center justify-between text-xs border-b border-primary/30">
        <div className="flex items-center space-x-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          <span className="font-medium">
            100% Private: Your photo stays on your device and is never uploaded to any server.
          </span>
        </div>
        <span className="hidden sm:inline-block text-primary font-semibold shrink-0 ml-3">
          Instant Preview
        </span>
      </div>

      <div className="p-4 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* Left: Interactive Canvas / Camera Area */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center bg-stone-50 rounded-xl border border-stone-200 p-4 min-h-[440px] relative">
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
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
              </div>
              <h3 className="font-serif text-2xl font-bold text-charcoal">
                See Yourself with Hair
              </h3>
              <p className="text-sm text-stone-600">
                Take a selfie, upload a front-facing photo, or load our sample portrait to test all
                6 hair patch styles and sliders instantly.
              </p>

              {cameraError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-left text-xs text-red-700 space-y-1">
                  <div className="font-bold">⚠️ Camera Issue:</div>
                  <div>{cameraError}</div>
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
                  onClick={startCamera}
                  className="px-5 py-3 bg-charcoal hover:bg-black text-white font-semibold text-sm rounded-lg shadow transition flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                  onClick={() => fileInputRef.current?.click()}
                  className="px-5 py-3 bg-white border border-stone-300 hover:border-charcoal text-charcoal font-semibold text-sm rounded-lg shadow-sm transition flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <svg className="w-4 h-4 text-stone-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                    />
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

          {/* Canvas Rendered Result */}
          {userImage && (
            <div className="w-full flex flex-col items-center">
              <div className="relative rounded-lg overflow-hidden border border-stone-300 shadow-md max-w-full bg-white">
                <canvas
                  ref={canvasRef}
                  className="max-h-[460px] w-auto max-w-full object-contain mx-auto block"
                />
                {showOriginal && (
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-black/75 text-white text-[11px] font-semibold">
                    Original (Before)
                  </span>
                )}
              </div>

              {downloadNotice && (
                <div className="mt-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                  {downloadNotice}
                </div>
              )}

              {/* Action Toolbar */}
              <div className="flex flex-wrap items-center justify-center gap-2.5 mt-4">
                <button
                  type="button"
                  onMouseDown={() => setShowOriginal(true)}
                  onMouseUp={() => setShowOriginal(false)}
                  onMouseLeave={() => setShowOriginal(false)}
                  onTouchStart={() => setShowOriginal(true)}
                  onTouchEnd={() => setShowOriginal(false)}
                  onTouchCancel={() => setShowOriginal(false)}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-stone-200 hover:bg-stone-300 text-charcoal transition select-none cursor-pointer"
                >
                  Hold for Before
                </button>

                <button
                  type="button"
                  onClick={downloadOrShare}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-charcoal text-white hover:bg-black transition flex items-center space-x-1.5 cursor-pointer"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                    />
                  </svg>
                  <span>Download Look</span>
                </button>

                <a
                  href={`https://wa.me/917903817049?text=${encodeURIComponent(
                    `Hi Shamim Hair Wig Expert, I tried the ${selectedStyle.name} on your Virtual Try-On tool! I'd like to book an appointment / place an order.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition flex items-center space-x-1.5"
                >
                  <span>WhatsApp Shamim</span>
                </a>

                <button
                  type="button"
                  onClick={() => setUserImage(null)}
                  className="px-3 py-2 text-xs text-stone-500 hover:text-stone-800 underline cursor-pointer"
                >
                  New Photo
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Patch Styles Selector & Micro Adjustment Sliders */}
        <div className="lg:col-span-5 space-y-5">
          <div>
            <h3 className="font-serif text-lg font-bold text-charcoal">
              Select Hair System Style
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Click any patch style to apply to your photo:
            </p>
            <div className="grid grid-cols-2 gap-2.5 mt-3 max-h-56 overflow-y-auto pr-1">
              {PATCH_STYLES.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => setSelectedStyle(style)}
                  className={`p-2.5 text-left rounded-xl border text-xs transition flex flex-col justify-between cursor-pointer ${
                    selectedStyle.id === style.id
                      ? 'border-primary bg-primary/15 ring-1 ring-primary'
                      : 'border-stone-200 hover:border-stone-300 bg-white'
                  }`}
                >
                  <div className="font-semibold text-charcoal leading-snug">{style.name}</div>
                  <div className="text-[11px] text-stone-500 mt-1">{style.type}</div>
                  <div className="text-[10px] text-primary-dark font-bold mt-1">{style.density}</div>
                </button>
              ))}
            </div>
          </div>

          {/* 4 Adjustment Sliders */}
          <div className="p-4 bg-ivory rounded-xl border border-stone-200 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-charcoal">
                Fine-Tune Patch Fit
              </h4>
              <button
                type="button"
                onClick={() => {
                  setScale(100);
                  setPosX(0);
                  setPosY(0);
                  setBrightness(100);
                }}
                className="text-[11px] text-stone-500 hover:text-charcoal underline cursor-pointer"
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
                <span className="font-semibold text-charcoal">
                  {posX > 0 ? `+${posX}px` : `${posX}px`}
                </span>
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
                <span className="font-semibold text-charcoal">
                  {posY > 0 ? `+${posY}px` : `${posY}px`}
                </span>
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

          <div className="p-4 rounded-xl bg-primary/15 border border-primary/30 text-xs text-charcoal space-y-1">
            <div className="font-bold">💡 Expert Hair Stylist Tip:</div>
            <p className="text-stone-700 leading-relaxed">
              In actual salon fitting, Shamim customizes and cuts the base to match your exact scalp
              template. The hairline is feathered for a 100% undetectable transition.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
