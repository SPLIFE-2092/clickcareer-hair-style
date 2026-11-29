export interface CategoryMeta {
  slug: string;
  name: string;
  parent: 'men-hair-patches' | 'women-hair' | 'accessories';
  parentName: string;
  title: string;
  heading: string;
  shortDescription: string;
  seoDescription: string;
  expectedCount: number;
  availableFilters: ('color' | 'size' | 'density' | 'base_type' | 'price' | 'rating')[];
  educationalGuide?: {
    title: string;
    description: string;
    points: { title: string; desc: string }[];
  };
}

export const CATEGORY_DEFINITIONS: Record<string, CategoryMeta> = {
  // Men's Hair Patches
  'lace-hair-patches': {
    slug: 'lace-hair-patches',
    name: 'Lace Hair Patches',
    parent: 'men-hair-patches',
    parentName: 'Men Hair',
    title: 'Lace Hair Patches for Men | Undetectable Hairline Systems',
    heading: 'Lace Hair Patches for Men',
    shortDescription: 'Discover premium Swiss and French lace hair systems engineered for an invisible natural hairline, maximum breathability, and featherweight daily wear comfort in Indian climates.',
    seoDescription: 'Shop 100% human hair lace hair patches for men in India. Ultra-thin French & Swiss lace bases, natural hairline transition, customizable sizes and densities with direct expert consultation.',
    expectedCount: 8,
    availableFilters: ['color', 'size', 'density', 'base_type', 'price', 'rating'],
    educationalGuide: {
      title: 'Lace Hair Systems: Buyer’s Decision Guide',
      description: 'Lace systems provide the highest degree of hairline realism among all hair replacement options. Here is how to pick between Swiss and French lace:',
      points: [
        {
          title: 'Swiss Lace (0.03mm Ultra-Fine)',
          desc: 'Virtually undetectable even under close inspection or bright sunlight. Best for swept-back or pompadour hairstyles where the hairline is exposed.'
        },
        {
          title: 'French Lace (Durable & Breathable)',
          desc: 'Slightly thicker than Swiss lace with reinforced honeycomb mesh. Balances an undetectable front with 6–9 months of structural longevity.'
        },
        {
          title: 'Silk Top Hybrid Systems',
          desc: 'Combines a lace front hairline with a silk injected crown to conceal knotting completely, creating the illusion of hair sprouting directly from real skin.'
        }
      ]
    }
  },
  'skin-base-hair-patches': {
    slug: 'skin-base-hair-patches',
    name: 'Skin Base Men Patches',
    parent: 'men-hair-patches',
    parentName: 'Men Hair',
    title: 'Skin Base Men Hair Patches | Seamless Scalp Blending',
    heading: 'Skin Base Men Hair Patches',
    shortDescription: 'Ultra-thin translucent polyurethane (PU) membrane hair systems that fuse seamlessly with your scalp for a second-skin feel, effortless maintenance, and waterproof bonding.',
    seoDescription: 'Buy ultra-thin Polyurethane (PU) skin base hair patches for men. 0.03mm to 0.08mm micro-skin units providing secure liquid glue bonding and easy cleaning.',
    expectedCount: 10,
    availableFilters: ['color', 'size', 'density', 'price', 'rating'],
    educationalGuide: {
      title: 'Why Choose a Skin Base Hair Patch?',
      description: 'Polyurethane skin bases are renowned for effortless cleaning and strong adhesive grip:',
      points: [
        {
          title: '0.03mm Miracle Thin Skin',
          desc: 'Melts directly into your forehead tone with zero edges. V-looped hair knots prevent visible dots.'
        },
        {
          title: '0.08mm Classic PU',
          desc: 'Heavier durability designed for active sports, swimming, and heavy perspiration with simple tape/glue removal.'
        }
      ]
    }
  },
  'monofilament-hair-patches': {
    slug: 'monofilament-hair-patches',
    name: 'Monofilament Men Patches',
    parent: 'men-hair-patches',
    parentName: 'Men Hair',
    title: 'Monofilament Men Hair Patches | Durable High-Comfort Mesh',
    heading: 'Monofilament Men Hair Patches',
    shortDescription: 'High-tensile woven mesh hair systems built for active daily routines, maximum durability (8–14 months), and soft skin-friendly border perimeters.',
    seoDescription: 'Explore premium monofilament mesh hair systems for men in India. Heavy-duty construction, breathable crown, and long-lasting hair density at direct studio prices.',
    expectedCount: 20,
    availableFilters: ['color', 'size', 'density', 'price', 'rating'],
    educationalGuide: {
      title: 'Monofilament Mesh: Maximum Lifespan & Daily Wear',
      description: 'Monofilament is the proven workhorse of hair replacement systems in India:',
      points: [
        {
          title: 'Rugged Fine Mono Mesh',
          desc: 'Individual hairs are hand-tied to a rigid, breathable mesh that withstands aggressive washing and styling.'
        },
        {
          title: 'PU Perimeter Edging',
          desc: 'Surrounding polyurethane band enables strong double-sided tape adhesion and prevents mesh fraying over months of use.'
        }
      ]
    }
  },
  'men-hair-patches': {
    slug: 'men-hair-patches',
    name: 'Best Men Hair Patches',
    parent: 'men-hair-patches',
    parentName: 'Men Hair',
    title: 'Men’s Hair Replacement Systems & Patches | Complete Collection',
    heading: 'Men’s Hair Replacement Systems',
    shortDescription: 'Explore our complete artisan range of men’s non-surgical hair replacement systems, including undetectable lace, skin base, and monofilament units.',
    seoDescription: 'Premium men’s hair systems, toupees, and hair patches crafted with 100% genuine human hair. Custom sizing, breathable bases, and professional WhatsApp video support.',
    expectedCount: 37,
    availableFilters: ['color', 'size', 'density', 'base_type', 'price', 'rating']
  },

  // Women's Hair
  'women-hair-extensions': {
    slug: 'women-hair-extensions',
    name: 'Women Hair Extensions',
    parent: 'women-hair',
    parentName: 'Women Hair',
    title: 'Women Real Hair Extensions | Clip-in & Strand Sets',
    heading: 'Women Real Hair Extensions',
    shortDescription: '100% Remy human hair clip-in sets, multi-piece volume enhancers, and seamless strand extensions for instant length, thickness, and salon highlights.',
    seoDescription: 'Buy luxury clip-in and strand-based human hair extensions for women. 16 to 34 inches, multiple shades and textures for instant transformation.',
    expectedCount: 27,
    availableFilters: ['color', 'price', 'rating']
  },
  'women-hair-wigs': {
    slug: 'women-hair-wigs',
    name: 'Women Hair Wigs',
    parent: 'women-hair',
    parentName: 'Women Hair',
    title: 'Women Hair Wigs | Full Head Natural Wigs & Frontals',
    heading: 'Women Hair Wigs',
    shortDescription: 'Full head human hair and premium heat-resistant synthetic wigs featuring front bangs, natural parting lines, and breathable caps for all-day comfort.',
    seoDescription: 'Explore complete full-head wigs for women. Bob cuts, long layers, front lace caps, and realistic hair textures for styling freedom.',
    expectedCount: 7,
    availableFilters: ['color', 'price', 'rating']
  },
  'women-hair-toppers': {
    slug: 'women-hair-toppers',
    name: 'Women Hair Toppers',
    parent: 'women-hair',
    parentName: 'Women Hair',
    title: 'Women Hair Toppers | Crown Volume & Thinning Hair Solutions',
    heading: 'Women Hair Toppers',
    shortDescription: 'Targeted scalp toppers designed with silk and lace bases to conceal crown thinning, widening hair parts, and provide effortless natural crown volume.',
    seoDescription: 'Human hair toppers for women experiencing crown thinning. Discreet clip-in attachment, breathable mesh, and natural multidirectional parting.',
    expectedCount: 2,
    availableFilters: ['color', 'size', 'price', 'rating']
  },
  'women-hair': {
    slug: 'women-hair',
    name: 'Women Hair Systems',
    parent: 'women-hair',
    parentName: 'Women Hair',
    title: 'Women Hair Collection | Extensions, Wigs & Toppers',
    heading: 'Women Hair Collection',
    shortDescription: 'Complete collection of premium human hair extensions, natural toppers, and full-head wigs tailored for women seeking volume, length, and hair recovery.',
    seoDescription: 'Shop women’s human hair extensions, clip-in sets, lace front wigs, and silk crown toppers with pan-India delivery.',
    expectedCount: 36,
    availableFilters: ['color', 'price', 'rating']
  },

  // Accessories
  'hair-patch-tapes-glues-removers': {
    slug: 'hair-patch-tapes-glues-removers',
    name: 'Tapes, Glues & Removers',
    parent: 'accessories',
    parentName: 'Accessories',
    title: 'Hair Patch Tapes, Glues & Removers | Medical-Grade Adhesives',
    heading: 'Hair Patch Tapes, Glues & Removers',
    shortDescription: 'Genuine Walker Tape, C-22 solvent, Ultra Hold adhesive, and skin-safe waterproof tapes engineered for secure bonding and gentle residue removal.',
    seoDescription: 'Buy original Walker tapes, ultra hold liquid glues, C22 solvent, scalp protectors, and hair patch maintenance supplies at authentic studio prices.',
    expectedCount: 22,
    availableFilters: ['price', 'rating']
  },
  'hair-beauty-accessories': {
    slug: 'hair-beauty-accessories',
    name: 'Hair & Beauty Accessories',
    parent: 'accessories',
    parentName: 'Accessories',
    title: 'Hair & Beauty Accessories | Clips, Frills & Clutchers',
    heading: 'Hair & Beauty Accessories',
    shortDescription: 'Everyday hair styling essentials including messy bun frills, rose clips, hair clutchers, and micro rings for hair extension maintenance.',
    seoDescription: 'Shop stylish messy bun frills, hair clutchers, extension micro rings, and beauty hair clips for effortless daily hairstyling.',
    expectedCount: 5,
    availableFilters: ['price']
  },
  'dummy-stands': {
    slug: 'dummy-stands',
    name: 'Dummy & Stands',
    parent: 'accessories',
    parentName: 'Accessories',
    title: 'Hair Dummy Heads & Practice Stands | 100% Human Hair Mannequins',
    heading: 'Hair Dummy Heads & Stands',
    shortDescription: 'Professional training mannequin dummy heads crafted with 100% human hair and silicone makeup faces for salon styling, cutting, and coloring practice.',
    seoDescription: 'Professional salon dummy heads with real human hair, ombre highlights, and silicone makeup mannequins for training and styling practice.',
    expectedCount: 8,
    availableFilters: ['price', 'rating']
  },
  'accessories': {
    slug: 'accessories',
    name: 'Accessories',
    parent: 'accessories',
    parentName: 'Accessories',
    title: 'Hair System Accessories & Maintenance | Complete Range',
    heading: 'Hair System Accessories & Supplies',
    shortDescription: 'Comprehensive maintenance supplies for hair patch wearers and stylists, from medical bonding adhesives to salon mannequin heads.',
    seoDescription: 'Essential hair system accessories: hypoallergenic tapes, scalp protectors, citrus solvent removers, clips, and styling mannequins.',
    expectedCount: 35,
    availableFilters: ['price', 'rating']
  }
};

/**
 * Standardize category slug lookups
 */
export function normalizeCategorySlug(param: string | null | undefined): string {
  if (!param) return 'all';
  const clean = param.trim().toLowerCase();
  
  if (clean === 'lace' || clean === 'lace-hair-patches') return 'lace-hair-patches';
  if (clean === 'skin' || clean === 'skin-base-hair-patches') return 'skin-base-hair-patches';
  if (clean === 'monofilament' || clean === 'mono' || clean === 'monofilament-hair-patches') return 'monofilament-hair-patches';
  if (clean === 'men' || clean === 'men-hair' || clean === 'men-hair-patches') return 'men-hair-patches';
  
  if (clean === 'tapes' || clean === 'glue' || clean === 'removers' || clean === 'hair-patch-tapes-glues-removers' || clean === 'tapes-glues-removers') return 'hair-patch-tapes-glues-removers';
  if (clean === 'dummy' || clean === 'stands' || clean === 'dummy-stands') return 'dummy-stands';
  if (clean === 'hair-beauty-accessories' || clean === 'beauty-accessories') return 'hair-beauty-accessories';
  if (clean === 'accessories' || clean === 'accessory') return 'accessories';

  if (clean === 'extensions' || clean === 'women-hair-extensions') return 'women-hair-extensions';
  if (clean === 'wigs' || clean === 'wig' || clean === 'women-hair-wigs') return 'women-hair-wigs';
  if (clean === 'toppers' || clean === 'topper' || clean === 'women-hair-toppers') return 'women-hair-toppers';
  if (clean === 'women' || clean === 'women-hair' || clean === 'women-extensions') return 'women-hair';

  return clean;
}
