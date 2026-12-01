export interface ServiceItem {
  id: string;
  name: string;
  category: 'consultation' | 'maintenance' | 'addon';
  priceDisplay: string;
  minPrice: number;
  maxPrice: number;
  durationMinutes?: number;
  description: string;
  badge?: string;
  includedFeatures: string[];
}

export const CONSULTATIONS: ServiceItem[] = [
  {
    id: 'consult-online',
    name: 'Online Video Consultation',
    category: 'consultation',
    priceDisplay: 'Free',
    minPrice: 0,
    maxPrice: 0,
    durationMinutes: 30,
    description: 'Private 1-on-1 video consultation from home with expert measurement guidance.',
    badge: 'Popular',
    includedFeatures: [
      'Digital scalp & hair loss grade analysis',
      'Base selection recommendation (Lace, Silk, Skin, Monofilament)',
      'Accurate head measurement guidance',
      'Custom hairline & density advice'
    ]
  },
  {
    id: 'consult-studio',
    name: 'In-Studio Visit & New Patch Fitting',
    category: 'consultation',
    priceDisplay: 'Free',
    minPrice: 0,
    maxPrice: 0,
    durationMinutes: 45,
    description: 'In-person trial, physical scalp inspection, and real hair matching at our Kolkata branches.',
    badge: 'Ripon / Eliot / Park St',
    includedFeatures: [
      'Touch and try 10+ real hair patch samples',
      'Exact scalp contour mapping & template sizing',
      'Skin sensitivity patch test for tapes & adhesives',
      'Hair color, texture & wave matching'
    ]
  },
  {
    id: 'consult-doorstep',
    name: 'Doorstep / At-Home Measurement & Fitting',
    category: 'consultation',
    priceDisplay: 'Included',
    minPrice: 0,
    maxPrice: 0,
    durationMinutes: 60,
    description: 'Doorstep measurement and trial session across Kolkata (Included with custom systems).',
    badge: 'Doorstep VIP',
    includedFeatures: [
      'Personal master stylist visit at your home',
      'Full sample kit carried to your doorstep',
      'Discreet, confidential fitting environment',
      'No extra charge on custom system orders'
    ]
  }
];

export const MAINTENANCE_TIERS: ServiceItem[] = [
  {
    id: 'maint-tier-1',
    name: '1. Basic / Express Re-Fix',
    category: 'maintenance',
    priceDisplay: '₹800',
    minPrice: 800,
    maxPrice: 800,
    durationMinutes: 45,
    description: 'Routine 2–3 week re-bond, gentle removal, scalp wash, and fresh tape/glue.',
    badge: 'Quick Refresh',
    includedFeatures: [
      'Painless adhesive/tape release spray',
      'Gentle scalp wash & cleansing',
      'Base residue quick wipe-down',
      'Fresh medical-grade tape/adhesive application',
      'Accurate hairline alignment'
    ]
  },
  {
    id: 'maint-tier-2',
    name: '2. Regular Monthly Service',
    category: 'maintenance',
    priceDisplay: '₹1,000 – ₹1,200',
    minPrice: 1000,
    maxPrice: 1200,
    durationMinutes: 60,
    description: 'Full solvent soak, scalp exfoliation, patch shampoo & conditioning, natural hair blending, and re-fixing.',
    badge: 'Most Popular',
    includedFeatures: [
      'Complete solvent soak for base tape release',
      'Exfoliating scalp wash & pore unclogging',
      'Deep shampoo & intense conditioning spa for patch hair',
      'Side & back natural hair blending cut',
      'Full perimeter re-bonding with long-stay adhesive'
    ]
  },
  {
    id: 'maint-tier-3',
    name: '3. Deep Clean & Scalp Detox Service',
    category: 'maintenance',
    priceDisplay: '₹1,500 – ₹1,800',
    minPrice: 1500,
    maxPrice: 1800,
    durationMinutes: 75,
    description: 'Multi-stage glue melt removal, anti-fungal scalp treatment, protein spa & detangling, side haircut, and ultra-hold re-bonding.',
    badge: 'Deep Hygiene',
    includedFeatures: [
      'Multi-stage glue melt dissolver for micro-pores',
      'Anti-fungal, anti-dandruff herbal scalp detox',
      'Hair patch protein spa & knot detangling',
      'Precision side haircut & natural transition styling',
      'Sweat-proof ultra-hold re-bonding'
    ]
  },
  {
    id: 'maint-tier-4',
    name: '4. Re-Sewing & Base Reinforcement',
    category: 'maintenance',
    priceDisplay: '₹2,000 – ₹3,000',
    minPrice: 2000,
    maxPrice: 3000,
    durationMinutes: 90,
    description: 'Deep service + hand re-sewing torn borders, new PU/poly strips, clip replacement.',
    badge: 'Base Repair',
    includedFeatures: [
      'Full deep service and lace cleaning',
      'Mending torn lace borders with invisible monofilament thread',
      'Poly/PU perimeter reinforcement or replacement',
      'Clip replacement & tightening with soft silicone cushions',
      'Anti-shedding knot sealant application'
    ]
  },
  {
    id: 'maint-tier-5',
    name: '5. Hair Color & Restoration Makeover',
    category: 'maintenance',
    priceDisplay: '₹2,500 – ₹3,500',
    minPrice: 2500,
    maxPrice: 3500,
    durationMinutes: 90,
    description: 'Deep service + ammonia-free patch & natural hair coloring/toning, keratin smoothing, restyling.',
    badge: 'Makeover',
    includedFeatures: [
      'Deep maintenance & solvent cleanse',
      'Ammonia-free shade matching & color revival',
      'Keratin infusion to restore silky human hair bounce',
      'UV fade correction & brassiness neutralization',
      'Signature blow-dry, haircut & styling'
    ]
  },
  {
    id: 'maint-tier-6',
    name: '6. Hair Addition / Venting (Repair)',
    category: 'maintenance',
    priceDisplay: '₹3,500 – ₹5,000+',
    minPrice: 3500,
    maxPrice: 5000,
    durationMinutes: 120,
    description: 'Hand-knotting fresh human hair strands into sparse areas, base repair, complete re-fixing.',
    badge: 'Patch Revival',
    includedFeatures: [
      'Inspection of shedding zones and thin spots',
      'Single/double hand-knotting virgin human hair onto lace/monofilament',
      'Even density reconstruction matching your natural thickness',
      'Base micro-tear repair & knot sealing',
      'Complete fresh re-fixing & seamless cut-in'
    ]
  }
];

export const SERVICE_ADDONS: ServiceItem[] = [
  {
    id: 'addon-haircut',
    name: 'Natural Side & Back Haircut / Blending',
    category: 'addon',
    priceDisplay: '₹200 – ₹300',
    minPrice: 200,
    maxPrice: 300,
    description: 'Fade or taper cut of bio hair to seamlessly transition with hair system.',
    includedFeatures: ['Scissor & clipper blending', 'Natural taper/fade finish']
  },
  {
    id: 'addon-touchup',
    name: 'Front Hairline Touch-Up Between Visits',
    category: 'addon',
    priceDisplay: '₹300 – ₹400',
    minPrice: 300,
    maxPrice: 400,
    description: 'Quick re-gluing or fresh front contour tape without taking off the whole patch.',
    includedFeatures: ['Solvent clean front 1-inch lace', 'Fresh sweat-resistant front hairline adhesive']
  },
  {
    id: 'addon-grey-blend',
    name: 'Grey Hair Blending / Side Dye',
    category: 'addon',
    priceDisplay: '₹400 – ₹600',
    minPrice: 400,
    maxPrice: 600,
    description: 'Ammonia-free touch up of natural sideburns or temples to match hair patch tone.',
    includedFeatures: ['Non-staining ammonia-free dye', 'Even grey percentage blending']
  },
  {
    id: 'addon-kit',
    name: 'At-Home Emergency Maintenance Kit',
    category: 'addon',
    priceDisplay: '₹500 – ₹1,200',
    minPrice: 500,
    maxPrice: 1200,
    description: 'Roll of ultra-hold contour tape, C-22 solvent spray & scalp cleansing wipes.',
    includedFeatures: ['C-22 citrus release mini-bottle', 'Medical-grade no-shine tape roll', 'Scalp protector wipe']
  }
];

export const COMMON_USER_PROBLEMS = [
  {
    title: 'Sweat, Itching & Scalp Odour',
    solution: 'Tier 3 Scalp Detox unclogs pores with anti-fungal botanical treatments and replaces damp adhesive with breathable medical-grade bonding.'
  },
  {
    title: 'Lifting Front Hairline Between Studio Visits',
    solution: 'Our Front Hairline Touch-Up (₹300) or At-Home Kit allows quick 5-minute fixes without disturbing your main perimeter bond.'
  },
  {
    title: 'Dry, Frizzy or Sun-Faded Hair',
    solution: 'Tier 5 Hair Color & Keratin Makeover restores natural black/brown tones and infuses lost protein so the patch hair shines just like your own.'
  },
  {
    title: 'Patch Shedding & Visible Bald Spots',
    solution: 'Tier 6 Hand-Venting reconstructs thinning crowns or hairlines by hand-knotting authentic human hair, extending patch life by 6–12 months.'
  }
];
