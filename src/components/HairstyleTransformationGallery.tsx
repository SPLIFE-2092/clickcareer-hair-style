import React, { useState } from 'react';

// 3 Major Categories & 17 Structured Styles
export interface StyleVariation {
  id: string;
  variationNumber: number;
  label: string;
  image: string;
  density: string;
  description: string;
}

export interface HairstyleCategory {
  id: string;
  name: string;
  styles: {
    id: string;
    name: string;
    tagline: string;
    variations: StyleVariation[];
  }[];
}

// Fixed Bald Reference Starting Portrait (1 Consistent Indian Male Model)
const BASE_BALD_MODEL_IMAGE = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?fit=crop&w=700&h=850&q=80';

// 17 Styles Organized Across 3 Categories with Curated Photographic Transformation References
const TRANSFORMATION_CATALOG: HairstyleCategory[] = [
  {
    id: 'classic-short',
    name: 'Classic & Short Cuts (6 Styles)',
    styles: [
      {
        id: 'quiff',
        name: 'Quiff',
        tagline: 'Lifted volume at hairline with tapered sides',
        variations: [
          {
            id: 'quiff-v1',
            variationNumber: 1,
            label: 'Clean Executive Quiff',
            image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?fit=crop&w=700&h=850&q=80',
            density: '120% Medium Natural',
            description: 'Feathered French lace frontal base, natural brushed-up hairline.'
          },
          {
            id: 'quiff-v2',
            variationNumber: 2,
            label: 'High Volume Textured Quiff',
            image: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?fit=crop&w=700&h=850&q=80',
            density: '130% Full Volume',
            description: 'Slightly messy matte pomade finish with undetectable scalp mesh.'
          },
          {
            id: 'quiff-v3',
            variationNumber: 3,
            label: 'Taper Fade Modern Quiff',
            image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?fit=crop&w=700&h=850&q=80',
            density: '125% Sport Density',
            description: 'Low-maintenance side taper blended with crown density.'
          }
        ]
      },
      {
        id: 'pompadour',
        name: 'Pompadour',
        tagline: 'High crown sweep with sophisticated classic finish',
        variations: [
          {
            id: 'pomp-v1',
            variationNumber: 1,
            label: 'Signature Gentleman Pompadour',
            image: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?fit=crop&w=700&h=850&q=80',
            density: '130% Full Lift',
            description: 'Super thin 0.04mm skin base with backward combed lift.'
          },
          {
            id: 'pomp-v2',
            variationNumber: 2,
            label: 'Casual Matte Pompadour',
            image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?fit=crop&w=700&h=850&q=80',
            density: '120% Natural',
            description: 'Natural sweep without excessive sheen.'
          }
        ]
      },
      {
        id: 'side-part',
        name: 'Side Part',
        tagline: 'Timeless business executive parting',
        variations: [
          {
            id: 'sidepart-v1',
            variationNumber: 1,
            label: 'Razor Sharp Side Part',
            image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?fit=crop&w=700&h=850&q=80',
            density: '120% Medium',
            description: 'Silk top injected knotless scalp with razor-defined parting.'
          }
        ]
      },
      {
        id: 'slick-back',
        name: 'Slick Back',
        tagline: 'Smooth all-back flow for sharp profile',
        variations: [
          {
            id: 'slick-v1',
            variationNumber: 1,
            label: 'Undercut Slick Back',
            image: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?fit=crop&w=700&h=850&q=80',
            density: '125% Density',
            description: 'All hair directionally ventilated backward with invisible French lace.'
          }
        ]
      },
      {
        id: 'buzz-cut',
        name: 'Buzz Cut',
        tagline: 'Clean, athletic military buzz with crisp hairline',
        variations: [
          {
            id: 'buzz-v1',
            variationNumber: 1,
            label: 'Precision Scalp Buzz',
            image: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?fit=crop&w=700&h=850&q=80',
            density: '110% Ultra-Fine',
            description: 'Micro-thin skin with 0.5-inch trimmed virgin Indian hair.'
          }
        ]
      },
      {
        id: 'crew-cut',
        name: 'Crew Cut',
        tagline: 'Short neat crown with subtle front pompadour graduation',
        variations: [
          {
            id: 'crew-v1',
            variationNumber: 1,
            label: 'Ivy League Crew Cut',
            image: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?fit=crop&w=700&h=850&q=80',
            density: '115% Natural',
            description: 'Graduated front hairline blending seamlessly into short top.'
          }
        ]
      }
    ]
  },
  {
    id: 'textured-modern',
    name: 'Textured & Modern Styles (6 Styles)',
    styles: [
      {
        id: 'undercut',
        name: 'Undercut',
        tagline: 'High contrast disconnected sides with full top density',
        variations: [
          {
            id: 'undercut-v1',
            variationNumber: 1,
            label: 'Modern Disconnected Undercut',
            image: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?fit=crop&w=700&h=850&q=80',
            density: '130% Full Top',
            description: 'Crown hair flows naturally over clean faded perimeter.'
          }
        ]
      },
      {
        id: 'fade',
        name: 'Fade',
        tagline: 'Smooth gradient skin fade into textured hair system',
        variations: [
          {
            id: 'fade-v1',
            variationNumber: 1,
            label: 'Mid Drop Fade with Textured Top',
            image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?fit=crop&w=700&h=850&q=80',
            density: '120% Medium',
            description: 'Perimeter lace hand-stitched to blend directly with natural fade.'
          }
        ]
      },
      {
        id: 'mullet',
        name: 'Modern Mullet',
        tagline: 'Edgy front taper with flowing neck length',
        variations: [
          {
            id: 'mullet-v1',
            variationNumber: 1,
            label: 'Subtle Modern Taper Mullet',
            image: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?fit=crop&w=700&h=850&q=80',
            density: '125% Density',
            description: 'Full head natural Remy human hair with customized nape flow.'
          }
        ]
      },
      {
        id: 'faux-hawk',
        name: 'Faux Hawk',
        tagline: 'Central ridge styling with clean tapered edges',
        variations: [
          {
            id: 'faux-v1',
            variationNumber: 1,
            label: 'Soft Casual Faux Hawk',
            image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?fit=crop&w=700&h=850&q=80',
            density: '125% High Lift',
            description: 'Central spine ventilation creating effortless upwards lift.'
          }
        ]
      },
      {
        id: 'spiky',
        name: 'Spiky',
        tagline: 'Textured pieces with active youthful definition',
        variations: [
          {
            id: 'spiky-v1',
            variationNumber: 1,
            label: 'Matte Textured Spikes',
            image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?fit=crop&w=700&h=850&q=80',
            density: '120% Density',
            description: 'Easy morning styling with lightweight wax or pomade.'
          }
        ]
      },
      {
        id: 'layered-cuts',
        name: 'Layered Cuts',
        tagline: 'Multi-length feathering for maximum movement',
        variations: [
          {
            id: 'layered-v1',
            variationNumber: 1,
            label: 'Korean Feathered Layering',
            image: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?fit=crop&w=700&h=850&q=80',
            density: '120% Medium Flow',
            description: 'Soft curtain flow framing cheekbones and forehead.'
          }
        ]
      }
    ]
  },
  {
    id: 'curls-waves',
    name: 'Curls, Waves & Length (5 Styles)',
    styles: [
      {
        id: 'curly',
        name: 'Curly',
        tagline: 'Defined natural curls with breathable lace',
        variations: [
          {
            id: 'curly-v1',
            variationNumber: 1,
            label: 'Medium Tight Spiral Curls',
            image: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?fit=crop&w=700&h=850&q=80',
            density: '135% Full Density',
            description: '100% Remy human hair perm-set with bounce and movement.'
          }
        ]
      },
      {
        id: 'wavy',
        name: 'Wavy',
        tagline: 'Effortless beach waves with soft crown lift',
        variations: [
          {
            id: 'wavy-v1',
            variationNumber: 1,
            label: 'Subtle Wavy Flow',
            image: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?fit=crop&w=700&h=850&q=80',
            density: '125% Density',
            description: 'Fine monofilament center with PU edge for long-term comfort.'
          }
        ]
      },
      {
        id: 'afro',
        name: 'Afro Crown',
        tagline: 'High volume coily texture with durable skin base',
        variations: [
          {
            id: 'afro-v1',
            variationNumber: 1,
            label: 'Kinky Coily Crown',
            image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?fit=crop&w=700&h=850&q=80',
            density: '140% Maximum Volume',
            description: 'Dense coily texture hand-knotted for maximum scalp durability.'
          }
        ]
      },
      {
        id: 'dreadlocks',
        name: 'Dreadlocks',
        tagline: 'Loc extensions integrated on breathable base',
        variations: [
          {
            id: 'dreads-v1',
            variationNumber: 1,
            label: 'Short Tapered Locs',
            image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?fit=crop&w=700&h=850&q=80',
            density: '130% Volume',
            description: 'Custom loc system providing instant length and natural feel.'
          }
        ]
      },
      {
        id: 'long-hair',
        name: "Long Men's Hair",
        tagline: 'Shoulder-grazing natural human hair system',
        variations: [
          {
            id: 'long-v1',
            variationNumber: 1,
            label: 'Flowing Mid-Length Locks',
            image: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?fit=crop&w=700&h=850&q=80',
            density: '125% Natural Flow',
            description: 'Full lace system designed for man buns, ponytails, or open flow.'
          }
        ]
      }
    ]
  }
];

export default function HairstyleTransformationGallery() {
  const [activeCategory, setActiveCategory] = useState(TRANSFORMATION_CATALOG[0]);
  const [activeStyle, setActiveStyle] = useState(TRANSFORMATION_CATALOG[0].styles[0]);
  const [activeVariation, setActiveVariation] = useState<StyleVariation>(
    TRANSFORMATION_CATALOG[0].styles[0].variations[0]
  );

  // Switch category and auto-select first style
  const handleCategorySelect = (category: HairstyleCategory) => {
    setActiveCategory(category);
    const firstStyle = category.styles[0];
    setActiveStyle(firstStyle);
    setActiveVariation(firstStyle.variations[0]);
  };

  // Switch style and auto-select first variation
  const handleStyleSelect = (style: typeof activeCategory.styles[0]) => {
    setActiveStyle(style);
    setActiveVariation(style.variations[0]);
  };

  const whatsappMessage = encodeURIComponent(
    `Hi Shamim Sir, I was viewing your Hairstyle Transformation Gallery on clickcareer.in.\n\nI really like the *${activeStyle.name}* (Variation ${activeVariation.variationNumber}: ${activeVariation.label}, Density: ${activeVariation.density}).\n\nCan you guide me on fitting and pricing for this system?`
  );

  return (
    <div className="bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden">
      {/* Top Banner */}
      <div className="bg-charcoal text-ivory px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-primary/30">
        <div className="flex items-center space-x-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          <span className="text-xs sm:text-sm font-semibold tracking-wide">
            Hairstyle Transformation Gallery • Scientific Apples-to-Apples Comparison
          </span>
        </div>
        <div className="flex items-center space-x-2 text-xs">
          <span className="text-stone-400">Fixed Base Model:</span>
          <span className="px-2.5 py-1 rounded bg-stone-800 text-primary font-bold">Same Angle & Light</span>
        </div>
      </div>

      {/* Main Dual-View Comparison Arena */}
      <div className="p-6 lg:p-10 bg-[#FAF8F5]">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center max-w-5xl mx-auto">
          {/* LEFT: Fixed Bald Starting Model */}
          <div className="flex flex-col items-center">
            <div className="w-full relative rounded-2xl overflow-hidden shadow-lg border-2 border-stone-300 bg-white">
              <span className="absolute top-4 left-4 z-10 px-3.5 py-1.5 rounded-full bg-black/80 backdrop-blur-md text-white text-xs font-bold uppercase tracking-wider">
                1. Starting Baseline (Bald)
              </span>
              <img
                src={BASE_BALD_MODEL_IMAGE}
                alt="Starting Baseline Model"
                className="w-full h-[420px] sm:h-[480px] object-cover filter contrast-105"
              />
              <div className="p-4 bg-white border-t border-stone-200 text-center">
                <p className="text-xs text-stone-500 font-medium">Standard Indian Male Scalp Template</p>
                <p className="text-[11px] text-stone-400 mt-0.5">Identical lighting, neutral angle, pre-fitting baseline</p>
              </div>
            </div>
          </div>

          {/* RIGHT: Selected Hairstyle Transformation */}
          <div className="flex flex-col items-center">
            <div className="w-full relative rounded-2xl overflow-hidden shadow-2xl border-2 border-primary bg-white ring-4 ring-primary/10">
              <span className="absolute top-4 left-4 z-10 px-3.5 py-1.5 rounded-full bg-primary text-charcoal text-xs font-bold uppercase tracking-wider shadow">
                2. Transformation Result
              </span>
              <span className="absolute top-4 right-4 z-10 px-3 py-1 rounded-full bg-charcoal/80 backdrop-blur-md text-white text-xs font-semibold">
                {activeVariation.density}
              </span>
              <img
                src={activeVariation.image}
                alt={activeVariation.label}
                className="w-full h-[420px] sm:h-[480px] object-cover transition-all duration-300"
              />
              <div className="p-4 bg-white border-t border-stone-200">
                <div className="flex items-center justify-between">
                  <h4 className="font-serif text-lg font-bold text-charcoal">{activeStyle.name}</h4>
                  <span className="text-xs font-semibold text-primary-dark">
                    Variation #{activeVariation.variationNumber}
                  </span>
                </div>
                <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                  {activeVariation.description}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Floating WhatsApp Action Bar */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-stone-200 shadow-md max-w-5xl mx-auto">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-primary-dark">Selected System</div>
            <div className="font-serif text-base sm:text-lg font-bold text-charcoal">
              {activeStyle.name} — {activeVariation.label}
            </div>
          </div>
          <a
            href={`https://wa.me/917903817049?text=${whatsappMessage}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-lg transition flex items-center justify-center space-x-2 shrink-0"
          >
            <span>Ask Shamim Sir for this Exact Style on WhatsApp</span>
            <span>→</span>
          </a>
        </div>
      </div>

      {/* 2-Tier Selector Architecture */}
      <div className="p-6 lg:p-10 border-t border-stone-200 space-y-8 bg-white">
        {/* Tier 1: 3 Category Tabs */}
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-primary-dark">Step 1</span>
          <h3 className="font-serif text-xl sm:text-2xl font-bold text-charcoal mt-1">
            Choose Category
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
            {TRANSFORMATION_CATALOG.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategorySelect(cat)}
                className={`px-5 py-3.5 rounded-2xl text-left border text-sm font-bold transition flex items-center justify-between cursor-pointer ${
                  activeCategory.id === cat.id
                    ? 'border-primary bg-primary/10 text-charcoal ring-2 ring-primary shadow-sm'
                    : 'border-stone-200 hover:border-stone-300 text-stone-600 bg-stone-50'
                }`}
              >
                <span>{cat.name}</span>
                <span className="text-xs font-normal opacity-70">
                  {cat.id === activeCategory.id ? '● Active' : 'Select'}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Tier 2: Styles Selector Carousel/Grid */}
        <div>
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-primary-dark">Step 2</span>
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-charcoal mt-1">
                Select Hairstyle in {activeCategory.name.split('(')[0]}
              </h3>
            </div>
            <span className="text-xs text-stone-500 font-medium hidden sm:inline">
              17 Professional Styles Available
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 mt-4">
            {activeCategory.styles.map((style) => (
              <button
                key={style.id}
                type="button"
                onClick={() => handleStyleSelect(style)}
                className={`p-3.5 rounded-xl border text-left transition flex flex-col justify-between cursor-pointer ${
                  activeStyle.id === style.id
                    ? 'border-primary bg-primary text-charcoal ring-2 ring-primary font-bold shadow'
                    : 'border-stone-200 hover:border-stone-300 text-stone-700 bg-white'
                }`}
              >
                <div className="font-bold text-sm truncate">{style.name}</div>
                <div className="text-[11px] mt-1.5 opacity-80 leading-snug line-clamp-2">
                  {style.tagline}
                </div>
                <div className="text-[10px] uppercase font-bold mt-2 pt-2 border-t border-black/10">
                  {style.variations.length} {style.variations.length === 1 ? 'Shot' : 'Variations'}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Tier 3: Variations Thumbnails */}
        <div className="p-6 bg-stone-50 rounded-2xl border border-stone-200">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-primary-dark">Step 3</span>
              <h4 className="font-serif text-lg font-bold text-charcoal">
                Browse Variations & Angles for {activeStyle.name}
              </h4>
            </div>
            <span className="text-xs text-stone-500">Click any variation to load instantly</span>
          </div>

          <div className="flex flex-wrap gap-3">
            {activeStyle.variations.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setActiveVariation(v)}
                className={`flex items-center space-x-3 p-2.5 pr-4 rounded-xl border transition cursor-pointer ${
                  activeVariation.id === v.id
                    ? 'border-primary bg-white shadow-md ring-2 ring-primary'
                    : 'border-stone-200 hover:border-stone-300 bg-white/70'
                }`}
              >
                <img
                  src={v.image}
                  alt={v.label}
                  className="w-12 h-12 rounded-lg object-cover border border-stone-200"
                />
                <div className="text-left">
                  <div className="text-xs font-bold text-charcoal">Var #{v.variationNumber}</div>
                  <div className="text-[11px] text-stone-500 truncate max-w-[130px]">{v.label}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
