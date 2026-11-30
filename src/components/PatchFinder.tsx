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

// Recommended Catalog Matches
const CATALOG_MATCHES: Record<string, any[]> = {
  Lace: [
    {
      id: 3142,
      name: 'French Lace Hair Patch for Men',
      base: 'Lace',
      price: 11999,
      slug: 'french-lace-hair-patch-for-men',
      image: 'https://www.skyhairindia.com/wp-content/uploads/2024/04/1-1.png',
      why: 'Maximum breathability for Indian weather with bleached invisible knots.'
    },
    {
      id: 3175,
      name: 'Q6 Swiss Lace Hair Patch with PU Perimeter',
      base: 'Lace',
      price: 13999,
      slug: 'q6-swiss-lace-hair-patch',
      image: 'https://www.skyhairindia.com/wp-content/uploads/2026/04/2.png',
      why: 'Best of both worlds: breathable lace top with easy tape cleaning poly border.'
    },
    {
      id: 5956,
      name: 'Full French Lace High Breathability Patch',
      base: 'Lace',
      price: 14999,
      slug: 'full-french-lace-patch',
      image: 'https://www.skyhairindia.com/wp-content/uploads/2024/04/2.png',
      why: 'Featherlight 40g construction for athletes and humid climates.'
    }
  ],
  Skin: [
    {
      id: 3180,
      name: 'Miracle 0.04mm Thin Skin Hair Patch',
      base: 'Skin',
      price: 12999,
      slug: 'miracle-pu-thin-skin-patch',
      image: 'https://www.skyhairindia.com/wp-content/uploads/2024/04/3.png',
      why: 'Skin appears as if hair is growing directly out of your scalp.'
    },
    {
      id: 4775,
      name: 'Poly Skin Natural Scalp Hair System',
      base: 'Skin',
      price: 10999,
      slug: 'poly-skin-natural-scalp-patch',
      image: 'https://www.skyhairindia.com/wp-content/uploads/2024/04/4.png',
      why: 'Easiest to clean and re-tape at home with Walker glue.'
    },
    {
      id: 5937,
      name: 'Ultra Thin Injected Skin Toupee',
      base: 'Skin',
      price: 15499,
      slug: 'ultra-thin-injected-skin-toupee',
      image: 'https://www.skyhairindia.com/wp-content/uploads/2026/04/1.png',
      why: 'Zero knots visible under direct sunlight.'
    }
  ],
  Monofilament: [
    {
      id: 13944,
      name: 'Monofilament Durable Comfort Human Hair Patch',
      base: 'Monofilament',
      price: 12499,
      slug: 'monofilament-durable-comfort-hair-patch',
      image: 'https://www.skyhairindia.com/wp-content/uploads/2026/04/1.png',
      why: 'Toughest mesh construction. Withstands daily brushing, helmet friction, and 12+ months wear.'
    },
    {
      id: 3168,
      name: 'Fine Mono with Scalloped Lace Front',
      base: 'Monofilament',
      price: 13499,
      slug: 'fine-mono-lace-front-patch',
      image: 'https://www.skyhairindia.com/wp-content/uploads/2024/04/1-1.png',
      why: 'Heavy-duty center with undetectable natural hairline.'
    },
    {
      id: 8450,
      name: 'German Mono Classic Hair System',
      base: 'Monofilament',
      price: 9999,
      slug: 'german-mono-classic-system',
      image: 'https://www.skyhairindia.com/wp-content/uploads/2024/04/2.png',
      why: 'Cost-effective high durability system with 130% density.'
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

  // Determine Recommendation
  let recommendedBase: 'Lace' | 'Skin' | 'Monofilament' = 'Lace';
  if (answers.sweat?.baseScore?.base) {
    recommendedBase = answers.sweat.baseScore.base;
  } else if (answers.pattern?.baseScore?.base) {
    recommendedBase = answers.pattern.baseScore.base;
  }

  const recommendedSize = answers.pattern?.baseScore?.size || '8x6 inches';
  const recommendedDensity = answers.density?.density || 'Medium (120%)';
  const matchingProducts = CATALOG_MATCHES[recommendedBase] || CATALOG_MATCHES['Lace'];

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
                href="/products?category=Accessory"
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
