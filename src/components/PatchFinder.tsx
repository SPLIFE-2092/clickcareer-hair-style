import React, { useState } from 'react';

// Quiz Questions
const QUESTIONS = [
  {
    id: 'pattern',
    title: 'Which picture looks closest to your current hair condition?',
    subtitle: 'Choose the picture that most closely matches your hair loss. Our specialist will help you find the right hair system.',
    imageCards: true,
    options: [
      {
        id: 'crown',
        label: 'Crown / Top Bald Spot',
        desc: 'Hair thinning mainly at the back or top of your head.',
        image: '/images/hair-loss-patterns/crown-bald-spot.jpg',
        imageAlt: 'Overhead view showing a circular bald patch at the crown/vertex of the head',
        baseScore: { size: '8x6', base: 'Monofilament' }
      },
      {
        id: 'receding',
        label: 'Receding Front Hairline',
        desc: 'Hairline moving backwards from the forehead and temples.',
        image: '/images/hair-loss-patterns/receding-hairline.jpg',
        imageAlt: 'Top-down view showing a receding hairline with an M-shaped pattern at the front',
        baseScore: { size: '7x5', base: 'Lace' }
      },
      {
        id: 'complete_top',
        label: 'Extensive Top Baldness',
        desc: 'Most of the top of your head has lost hair.',
        image: '/images/hair-loss-patterns/extensive-top-baldness.jpg',
        imageAlt: 'Rear view of a head showing extensive baldness covering the top of the scalp',
        baseScore: { size: '9x7', base: 'Skin' }
      },
      {
        id: 'diffuse',
        label: 'Overall Hair Thinning',
        desc: 'Hair is present, but the scalp is visible through thinning hair.',
        image: '/images/hair-loss-patterns/overall-thinning.jpg',
        imageAlt: 'Top view of a head showing diffuse hair thinning with scalp visible throughout',
        baseScore: { size: '8x6', base: 'Lace' }
      }
    ]
  },
  {
    id: 'sweat',
    title: '2. What is your daily climate and sweat / activity level?',
    subtitle: 'Base breathability vs durability priority.',
    options: [
      { id: 'high_sweat', label: 'High Sweat / Gym / Humid Outdoors', desc: 'Need maximum airflow and ventilation through the scalp', baseScore: { base: 'Lace' } },
      { id: 'ac_desk', label: 'Mostly AC Office / Moderate Activity', desc: 'Ultra-thin skin for invisible feel and easy cleaning', baseScore: { base: 'Skin' } },
      { id: 'long_durable', label: 'Durability Priority / Low Maintenance', desc: 'Monofilament base lasts 8–14 months with rugged strength', baseScore: { base: 'Monofilament' } }
    ]
  },
  {
    id: 'density',
    title: '3. What hair density and look do you want?',
    subtitle: 'Matches natural age and existing temple hair.',
    options: [
      { id: 'medium_light', label: 'Natural & Subtle (100% - 110%)', desc: 'Soft hairline, looks completely real for 30s-40s', density: 'Medium-Light (110%)' },
      { id: 'medium', label: 'Standard Barber Fullness (120%)', desc: 'Our most popular look: youthful, versatile for any cut', density: 'Medium (120%)' },
      { id: 'heavy', label: 'Heavy & Voluminous (130% - 140%)', desc: 'Thick dense hair for high-volume textured pompadours', density: 'Heavy (130%)' }
    ]
  },
  {
    id: 'budget',
    title: '4. What is your preferred budget range?',
    subtitle: 'All our patches use 100% genuine Remy human hair.',
    options: [
      { id: 'value', label: 'Essential / Value (₹5,999 – ₹9,999)', desc: 'Great reliable daily wear systems' },
      { id: 'premium', label: 'Premium Salon Grade (₹10,000 – ₹16,999)', desc: 'French Lace & Ultra-thin Skin hybrid' },
      { id: 'luxury', label: 'Bespoke Injected Luxury (₹17,000+)', desc: 'Knotless silk top with zero visible roots' }
    ]
  }
];

// Recommended Catalog Matches from real studio inventory
const CATALOG_MATCHES: Record<string, any[]> = {
  Lace: [
    {
      id: 13411,
      name: 'Lace Frontal Hair Piece for Natural Front Hairline',
      base: 'Lace',
      price: 9499,
      slug: 'lace-frontal-hair-piece-for-natural-front-hairline-receding-hairline',
      image: 'https://pub-cdc5eadba4b94456b09df7989db8f135.r2.dev/products/2026/01/1.png',
      why: 'Featherlight undetectable front hairline design ideal for receding temples and hot weather.'
    },
    {
      id: 4079,
      name: 'Full French Lace Hair Patch, Durable and Thicker',
      base: 'Lace',
      price: 14999,
      slug: 'full-french-lace-hair-patch-durable-and-thicker',
      image: 'https://pub-cdc5eadba4b94456b09df7989db8f135.r2.dev/products/2022/04/30946CE3-9B2A-40E6-B74D-3AAC33593DD8.jpg',
      why: 'Maximum breathability for Indian weather with reinforced honeycomb French lace mesh.'
    },
    {
      id: 3063,
      name: 'Swiss Lace Q6 Hair Patch, Finer Softer & Thinner',
      base: 'Lace',
      price: 14999,
      slug: 'swiss-lace-q6-hair-patch-finer-softer-and-thiner',
      image: 'https://pub-cdc5eadba4b94456b09df7989db8f135.r2.dev/products/2022/04/D81B5E3C-2E49-4990-BC8D-705EC4B5DE53.jpeg',
      why: 'Best of both worlds: ultra-fine Swiss lace top with easy tape cleaning PU perimeter.'
    }
  ],
  Skin: [
    {
      id: 3175,
      name: 'Australian PU Thin Front Line Hair Patch',
      base: 'Skin',
      price: 12999,
      slug: 'australian-pu-thin-front-line-hair-patch',
      image: 'https://pub-cdc5eadba4b94456b09df7989db8f135.r2.dev/products/2022/04/88173FF7-CAC7-4D87-8C4B-5EF95342767A.jpeg',
      why: 'Translucent skin membrane suctions securely to scalp with natural front hairline definition.'
    },
    {
      id: 4129,
      name: 'Skin or Polyurethane (PU) Base 0.08mm',
      base: 'Skin',
      price: 17999,
      slug: 'polyfuse-hair-patch-skin-hair-system-0-08mm',
      image: 'https://pub-cdc5eadba4b94456b09df7989db8f135.r2.dev/products/2022/04/61j2T0uVtYL._SL1000_.jpg',
      why: '0.08mm durable skin base for athletes, swimmers, and quick home tape cleaning.'
    },
    {
      id: 8579,
      name: 'Paper Thin Poly or Skin Base Unit 0.03 mm',
      base: 'Skin',
      price: 24999,
      slug: 'paper-thin-poly-or-skin-base-unit-0-03-mm',
      image: 'https://pub-cdc5eadba4b94456b09df7989db8f135.r2.dev/products/2024/06/unnamed-2.jpg',
      why: '0.03mm ultra-thin skin melts into your scalp with zero visible edges.'
    }
  ],
  Monofilament: [
    {
      id: 8450,
      name: 'Golden Hair Mono Hair Patch (Premium Series)',
      base: 'Monofilament',
      price: 7999,
      slug: 'golden-hair-mono-hair-patch',
      image: 'https://pub-cdc5eadba4b94456b09df7989db8f135.r2.dev/products/2024/05/09E3316D-FE88-4614-B90F-9D6E0230A152-scaled.jpeg',
      why: 'High-durability monofilament mesh engineered for active routines and daily wear longevity.'
    },
    {
      id: 7258,
      name: 'Black Rose Hair Patch for Men (Monofilament Series)',
      base: 'Monofilament',
      price: 8999,
      slug: 'black-rose-hair-patch',
      image: 'https://pub-cdc5eadba4b94456b09df7989db8f135.r2.dev/products/2023/09/unnamed-scaled.jpg',
      why: 'Toughest mesh construction. Withstands daily brushing, helmet friction, and 10–14 months wear.'
    },
    {
      id: 3142,
      name: 'B.M.W Hair Patch (Premium Monofilament)',
      base: 'Monofilament',
      price: 11999,
      slug: 'b-m-w-hair-patch',
      image: 'https://pub-cdc5eadba4b94456b09df7989db8f135.r2.dev/products/2022/04/2B4C7882-7765-4557-8AA4-AED58EBC6E0E-scaled.jpeg',
      why: 'Heavy-duty center mesh with polyurethane border for robust adhesive hold.'
    }
  ]
};

export default function PatchFinder() {
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [isCompleted, setIsCompleted] = useState(false);

  const handleSelectOption = (option: any) => {
    const q = QUESTIONS[currentStep];
    const newAnswers = { ...answers, [q.id]: option };
    setAnswers(newAnswers);

    if (currentStep < QUESTIONS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      setIsCompleted(true);
    }
  };

  const restart = () => {
    setCurrentStep(0);
    setAnswers({});
    setIsCompleted(false);
  };

  // Determine Recommendation with smart weighted scoring
  let recommendedBase: 'Lace' | 'Skin' | 'Monofilament' = 'Lace';
  if (answers.sweat?.baseScore?.base) {
    recommendedBase = answers.sweat.baseScore.base;
  } else if (answers.pattern?.baseScore?.base) {
    recommendedBase = answers.pattern.baseScore.base;
  }

  const recommendedSize = answers.pattern?.baseScore?.size || '8x6';
  const recommendedDensity = answers.density?.density || 'Medium (120%)';
  const matchingProducts = CATALOG_MATCHES[recommendedBase] || CATALOG_MATCHES['Lace'];

  // Map recommended base to official category slug
  const categorySlugMap: Record<string, string> = {
    Lace: 'lace-hair-patches',
    Skin: 'skin-base-hair-patches',
    Monofilament: 'monofilament-hair-patches'
  };
  const targetCategorySlug = categorySlugMap[recommendedBase] || 'lace-hair-patches';

  // Extract budget max price if selected
  let maxPriceParam = '';
  if (answers.budget?.id === 'value') {
    maxPriceParam = '&max_price=10000';
  } else if (answers.budget?.id === 'premium') {
    maxPriceParam = '&max_price=17000';
  }

  // Construct precise filtered URL to category page
  const filteredCategoryUrl = `/products?category=${targetCategorySlug}&size=${encodeURIComponent(recommendedSize)}${maxPriceParam}`;

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-stone-200 overflow-hidden max-w-4xl mx-auto">
      {/* Header bar - Compacted to ~18-20px vertical padding */}
      <div className="bg-ivory border-b border-stone-200 px-4 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-primary block leading-none">60-Second Consultation</span>
          <h2 className="font-serif text-base sm:text-lg font-bold text-charcoal leading-tight mt-0.5">Find Your Ideal Hair System</h2>
        </div>
        <div className="text-right">
          <div className="flex items-center justify-end gap-1.5">
            <span className="text-xs font-bold text-charcoal">Step {Math.min(currentStep + 1, 4)} of 4</span>
            <span className="text-[11px] font-bold text-primary">({Math.round(((currentStep + (isCompleted ? 1 : 0)) / 4) * 100)}%)</span>
          </div>
          <div className="w-24 sm:w-32 h-2 bg-stone-200 rounded-full mt-1 overflow-hidden p-0.5 border border-stone-300/50">
            <div
              className="h-full bg-primary rounded-full transition-all duration-300"
              style={{ width: `${((currentStep + (isCompleted ? 1 : 0)) / 4) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {!isCompleted ? (
        <div className="p-3 sm:p-5 lg:p-5 space-y-3">
          <div>
            <h3 className="text-sm sm:text-base font-serif font-bold text-charcoal leading-tight">
              {QUESTIONS[currentStep].title}
            </h3>
            <p className="text-[11px] sm:text-xs text-stone-500 mt-0.5 leading-tight">
              {QUESTIONS[currentStep].subtitle}
            </p>
          </div>

          {/* Image-card layout for question 1; text-only layout for other questions */}
          {QUESTIONS[currentStep].imageCards ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
              {QUESTIONS[currentStep].options.map((opt) => {
                const isSelected = answers[QUESTIONS[currentStep].id]?.id === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectOption(opt)}
                    aria-pressed={isSelected}
                    className={[
                      'relative text-left rounded-xl overflow-hidden border-2 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 group bg-white shadow-sm hover:shadow-md flex flex-row sm:flex-col min-h-[52px]',
                      isSelected
                        ? 'border-primary ring-2 ring-primary bg-primary/10 shadow-md'
                        : 'border-stone-200 hover:border-primary/60'
                    ].join(' ')}
                  >
                    {/* Photo: Compacted height for 1366x768 zero-scroll fit (135px on desktop, object-top preserves crown/scalp) */}
                    <div className="relative w-32 sm:w-full h-28 sm:h-32 md:h-36 lg:h-[145px] overflow-hidden bg-stone-100 flex-shrink-0">
                      <img
                        src={opt.image}
                        alt={opt.imageAlt}
                        className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
                        loading="eager"
                        decoding="async"
                      />
                      {/* Selected overlay checkmark */}
                      {isSelected && (
                        <div className="absolute inset-0 bg-primary/20 backdrop-blur-[1px] flex items-center justify-center">
                          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shadow-lg border-2 border-white">
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                              className="w-5 h-5 text-charcoal"
                              aria-hidden="true"
                            >
                              <path
                                fillRule="evenodd"
                                d="M16.707 5.293a1 1 0 010 1.414l-7 7a1 1 0 01-1.414 0l-3-3a1 1 0 011.414-1.414L9 11.586l6.293-6.293a1 1 0 011.414 0z"
                                clipRule="evenodd"
                              />
                            </svg>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Text content */}
                    <div className="p-3 sm:p-3.5 flex items-start justify-between gap-2 flex-1 min-w-0">
                      <div className="flex-1 min-w-0">
                        <div className={[
                          'font-bold text-xs sm:text-[13px] leading-tight transition',
                          isSelected ? 'text-charcoal' : 'text-charcoal group-hover:text-primary'
                        ].join(' ')}>
                          {opt.label}
                        </div>
                        <div className="text-[11px] text-stone-500 mt-1 leading-snug line-clamp-2">
                          {opt.desc}
                        </div>
                      </div>
                      {/* Small checkbox indicator */}
                      <div
                        className={[
                          'flex-shrink-0 mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center transition',
                          isSelected
                            ? 'bg-primary border-primary text-charcoal'
                            : 'border-stone-300 group-hover:border-primary/60'
                        ].join(' ')}
                        aria-hidden="true"
                      >
                        {isSelected && (
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-2.5 h-2.5">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-7 7a1 1 0 01-1.414 0l-3-3a1 1 0 011.414-1.414L9 11.586l6.293-6.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              {QUESTIONS[currentStep].options.map((opt) => {
                const isSelected = answers[QUESTIONS[currentStep].id]?.id === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectOption(opt)}
                    className={`min-h-[52px] p-3.5 sm:p-4 text-left rounded-xl border-2 transition duration-150 group flex flex-col justify-between space-y-2 bg-white ${
                      isSelected
                        ? 'border-primary ring-2 ring-primary bg-primary/10 shadow-sm'
                        : 'border-stone-200 hover:border-primary/60 hover:bg-stone-50/80 shadow-xs'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-sm text-charcoal group-hover:text-primary transition">
                        {opt.label}
                      </div>
                      <div className="text-xs text-stone-500 mt-1 leading-relaxed">
                        {opt.desc}
                      </div>
                    </div>
                    <div className="text-xs font-semibold text-primary flex items-center space-x-1 pt-1.5">
                      <span>{isSelected ? 'Selected' : 'Select'}</span>
                      <span>→</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {currentStep > 0 && (
            <button
              type="button"
              onClick={() => setCurrentStep(currentStep - 1)}
              className="text-xs text-stone-500 hover:text-charcoal font-semibold underline"
            >
              ← Back to previous question
            </button>
          )}
        </div>
      ) : (
        /* Recommendation Results Page */
        <div className="p-6 lg:p-10 space-y-10">
          {/* Top Recommendation Badge */}
          <div className="bg-primary/10 border-2 border-primary rounded-2xl p-6 lg:p-8 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="px-3 py-1 bg-primary text-charcoal text-xs font-bold rounded-full uppercase tracking-wider">
                  Recommended For Your Scalp
                </span>
                <h3 className="font-serif text-3xl font-bold text-charcoal mt-2">
                  {recommendedBase} Hair System
                </h3>
              </div>
              <div className="flex flex-wrap gap-3">
                <div className="bg-white px-4 py-2 rounded-xl shadow-sm border border-stone-200 text-center">
                  <div className="text-[10px] text-stone-500 uppercase font-semibold">Base Type</div>
                  <div className="text-sm font-bold text-charcoal">{recommendedBase}</div>
                </div>
                <div className="bg-white px-4 py-2 rounded-xl shadow-sm border border-stone-200 text-center">
                  <div className="text-[10px] text-stone-500 uppercase font-semibold">Suggested Size</div>
                  <div className="text-sm font-bold text-charcoal">{recommendedSize}</div>
                </div>
                <div className="bg-white px-4 py-2 rounded-xl shadow-sm border border-stone-200 text-center">
                  <div className="text-[10px] text-stone-500 uppercase font-semibold">Density</div>
                  <div className="text-sm font-bold text-charcoal">{recommendedDensity}</div>
                </div>
              </div>
            </div>

            <p className="text-sm text-stone-700 leading-relaxed">
              Based on your answers ({answers.pattern?.label} and {answers.sweat?.label}), a <strong>{recommendedBase}</strong> base will provide the optimal balance between featherlight natural breathability, sweat resistance, and seamless hairline blending.
            </p>

            {/* Direct Action Link to Product Category Page with Filters Pre-Applied */}
            <div className="pt-2 border-t border-primary/20 flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="text-xs text-charcoal font-medium">
                Want to see all systems matched to size <strong className="text-charcoal">{recommendedSize}</strong> and your preferences?
              </span>
              <a
                href={filteredCategoryUrl}
                className="w-full sm:w-auto px-5 py-2.5 bg-charcoal hover:bg-black text-white font-bold text-xs rounded-xl transition shadow-sm text-center flex items-center justify-center gap-1.5 shrink-0"
              >
                <span>View Filtered {recommendedBase} Collection</span>
                <span>→</span>
              </a>
            </div>
          </div>

          {/* Top 3 Matching Products */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-serif text-xl font-bold text-charcoal">Top 3 Matching Hair Systems</h4>
              <button onClick={restart} className="text-xs text-primary font-bold hover:underline">
                ↻ Retake Quiz
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {matchingProducts.map((p) => (
                <div key={p.id} className="border border-stone-200 rounded-xl overflow-hidden bg-white shadow-sm hover:shadow-md transition flex flex-col justify-between">
                  <img src={p.image} alt={p.name} className="w-full h-48 object-cover bg-stone-100" />
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-primary tracking-wider">{p.base}</span>
                      <h5 className="font-serif font-bold text-charcoal text-sm line-clamp-2 mt-0.5">{p.name}</h5>
                      <p className="text-xs text-stone-500 mt-1">{p.why}</p>
                    </div>

                    <div className="pt-2 border-t border-stone-100 flex items-center justify-between">
                      <div className="font-bold text-charcoal">₹{p.price.toLocaleString('en-IN')}</div>
                      <a
                        href={`/products/${p.slug}`}
                        className="px-3 py-1.5 bg-primary hover:bg-primary-hover text-charcoal text-xs font-bold rounded-lg transition"
                      >
                        View System
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom Category Link button */}
            <div className="mt-6 text-center">
              <a
                href={filteredCategoryUrl}
                className="inline-flex items-center gap-2 px-6 py-3 bg-stone-100 hover:bg-stone-200 text-charcoal font-bold text-xs rounded-xl border border-stone-300 transition"
              >
                <span>Explore All {recommendedBase} Systems with Your Filters ({recommendedSize})</span>
                <span>→</span>
              </a>
            </div>
          </div>

          {/* Monthly Maintenance Estimator */}
          <div className="bg-ivory rounded-2xl p-6 border border-stone-300 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h4 className="font-serif text-lg font-bold text-charcoal">Monthly Hair System Maintenance Cost</h4>
                <p className="text-xs text-stone-500">Zero salon dependency: easy DIY cleaning & re-taping at home</p>
              </div>
              <div className="text-right">
                <span className="text-xs text-stone-500">Estimated DIY Cost:</span>
                <div className="text-xl font-serif font-bold text-emerald-700">₹800 – ₹1,100 / month</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="bg-white p-3 rounded-lg border border-stone-200 text-xs">
                <div className="font-bold text-charcoal">Walker Ultra Hold Tape (36 pcs)</div>
                <div className="text-primary font-semibold mt-0.5">₹899 (Lasts 2.5 months)</div>
                <div className="text-stone-500 text-[11px] mt-1">≈ ₹360/mo</div>
              </div>
              <div className="bg-white p-3 rounded-lg border border-stone-200 text-xs">
                <div className="font-bold text-charcoal">C-22 Citrus Solvent Remover</div>
                <div className="text-primary font-semibold mt-0.5">₹799 (Lasts 3 months)</div>
                <div className="text-stone-500 text-[11px] mt-1">≈ ₹265/mo</div>
              </div>
              <div className="bg-white p-3 rounded-lg border border-stone-200 text-xs">
                <div className="font-bold text-charcoal">Walker Ultra Hold Glue / Max Hold</div>
                <div className="text-primary font-semibold mt-0.5">₹599 (Lasts 2 months)</div>
                <div className="text-stone-500 text-[11px] mt-1">≈ ₹300/mo</div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
              <p className="text-xs text-stone-600">
                Save ₹3,000–₹5,000 every month compared to recurring salon servicing fees.
              </p>
              <a
                href="/products?category=hair-patch-tapes-glues-removers"
                className="px-4 py-2 bg-charcoal hover:bg-charcoal-dark text-white rounded-lg text-xs font-semibold whitespace-nowrap transition"
              >
                Browse Maintenance Kits
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
