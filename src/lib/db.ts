import type { D1Database } from '@cloudflare/workers-types';
import catalogData from '../../skyhair_catalog.json';

export interface Product {
  id: number;
  slug: string;
  name: string;
  category: string;
  category_slug?: string;
  all_category_slugs?: string[];
  department?: 'men-hair-patches' | 'women-hair' | 'accessories';
  base_type: 'Lace' | 'Skin' | 'Monofilament' | 'Wig' | 'Accessory';
  base_construction?: string;
  price_inr: number;
  sale_price_inr: number | null;
  short_description: string;
  description_html: string;
  attributes_json: string;
  images_json: string;
  in_stock: number;
  is_featured: number;
  average_rating?: number;
  review_count?: number;
  created_at?: string;
}

export interface ParsedProduct extends Omit<Product, 'attributes_json' | 'images_json'> {
  attributes: Record<string, string[]>;
  images: string[];
  category_slug: string;
  all_category_slugs: string[];
  department: 'men-hair-patches' | 'women-hair' | 'accessories';
  base_construction: string;
  average_rating: number;
  review_count: number;
}

export interface Review {
  id: number;
  product_id: number;
  author_name: string;
  rating: number;
  comment: string;
  is_verified: number;
  created_at: string;
}

export interface Coupon {
  code: string;
  discount_type: 'FLAT' | 'PERCENT';
  discount_value: number;
  min_cart_inr: number;
  is_active: number;
}

export function parseProduct(p: Product): ParsedProduct {
  let attributes: Record<string, string[]> = {};
  let images: string[] = [];
  try {
    attributes = typeof p.attributes_json === 'string' ? JSON.parse(p.attributes_json) : p.attributes_json || {};
  } catch {
    attributes = {};
  }
  try {
    images = typeof p.images_json === 'string' ? JSON.parse(p.images_json) : p.images_json || [];
  } catch {
    images = [];
  }
  return {
    ...p,
    category_slug: p.category_slug || 'men-hair-patches',
    all_category_slugs: p.all_category_slugs || [p.category_slug || 'men-hair-patches'],
    department: p.department || 'men-hair-patches',
    base_construction: p.base_construction || (p.base_type === 'Lace' ? 'French Lace' : p.base_type),
    average_rating: p.average_rating || 0,
    review_count: p.review_count || 0,
    attributes,
    images
  };
}

/**
 * Fallback static products parsed directly from catalog data for build-time SSR or offline dev
 */
const staticProducts: ParsedProduct[] = (catalogData as any[]).map((p, idx) => {
  const p_id = p.id;
  const name = p.name || '';
  const slug = p.slug || `product-${p_id}`;
  
  // Extract categories directly from WooCommerce source of truth
  const rawCats = p.categories || [];
  const catSlugs: string[] = rawCats.map((c: any) => c.slug);
  const catNames: string[] = rawCats.map((c: any) => c.name);
  const gtm = p.extensions?.gtm4wp?.item || {};
  const cat2 = gtm.item_category2 || '';
  const pname = name.toLowerCase();

  let category_slug = '';
  let category = '';
  let department: ParsedProduct['department'] = 'men-hair-patches';
  let base_type: Product['base_type'] = 'Lace';

  if (pname.includes('dummy') || cat2 === 'Hair Dummy & Stands') {
    category_slug = 'dummy-stands';
    category = 'Dummy & Stands';
    department = 'accessories';
    base_type = 'Accessory';
  } else if (catSlugs.includes('lace-hair-patches') || cat2 === 'Lace Hair Patches for Men') {
    category_slug = 'lace-hair-patches';
    category = 'Lace Hair Patches for Men';
    department = 'men-hair-patches';
    base_type = 'Lace';
  } else if (catSlugs.includes('skin-base-hair-patches') || cat2 === 'Skin Base Men Hair Patches') {
    category_slug = 'skin-base-hair-patches';
    category = 'Skin Base Men Hair Patches';
    department = 'men-hair-patches';
    base_type = 'Skin';
  } else if (catSlugs.includes('monofilament-hair-patches') || cat2 === 'Monofilament Men Hair Patches') {
    category_slug = 'monofilament-hair-patches';
    category = 'Monofilament Men Hair Patches';
    department = 'men-hair-patches';
    base_type = 'Monofilament';
  } else if (catSlugs.includes('hair-patch-tapes-glues-removers') || cat2 === 'Hair Patch Tapes, Glues & Removers') {
    category_slug = 'hair-patch-tapes-glues-removers';
    category = 'Hair Patch Tapes, Glues & Removers';
    department = 'accessories';
    base_type = 'Accessory';
  } else if (catSlugs.includes('women-hair-wigs') || cat2 === 'Women Hair Wigs') {
    category_slug = 'women-hair-wigs';
    category = 'Women Hair Wigs';
    department = 'women-hair';
    base_type = 'Wig';
  } else if (catSlugs.includes('women-hair-toppers') || cat2 === 'Women Hair Toppers') {
    category_slug = 'women-hair-toppers';
    category = 'Women Hair Toppers';
    department = 'women-hair';
    base_type = 'Wig';
  } else if (catSlugs.includes('women-hair-extensions') || cat2 === 'Women Real Hair Extensions') {
    category_slug = 'women-hair-extensions';
    category = 'Women Real Hair Extensions';
    department = 'women-hair';
    base_type = 'Wig';
  } else if (catSlugs.includes('hair-beauty-accessories') || cat2 === 'Hair & Beauty Accessories') {
    category_slug = 'hair-beauty-accessories';
    category = 'Hair & Beauty Accessories';
    department = 'accessories';
    base_type = 'Accessory';
  } else {
    category_slug = catSlugs[0] || 'accessories';
    category = catNames[0] || 'Accessories';
    department = 'accessories';
    base_type = 'Accessory';
  }

  // Populate all applicable taxonomy slugs for cross-querying (e.g. 4053 Front Lace Mirage has both lace and skin)
  const all_category_slugs: string[] = Array.from(new Set([
    ...catSlugs,
    category_slug,
    department
  ]));

  // Base construction for faceted filter
  let base_construction = base_type as string;
  if (base_type === 'Lace') {
    if (pname.includes('swiss')) base_construction = 'Swiss Lace';
    else if (pname.includes('french')) base_construction = 'French Lace';
    else if (pname.includes('silk')) base_construction = 'Silk Top / Lace';
    else if (pname.includes('frontal')) base_construction = 'Lace Frontal';
    else base_construction = 'Hybrid Lace';
  } else if (base_type === 'Skin') {
    if (pname.includes('0.03')) base_construction = 'Ultra-Thin Skin (0.03mm)';
    else if (pname.includes('0.08')) base_construction = 'Standard PU (0.08mm)';
    else base_construction = 'Poly Skin';
  } else if (base_type === 'Monofilament') {
    if (pname.includes('silk')) base_construction = 'Silk Top / Mono';
    else base_construction = 'Fine Mono Mesh';
  }

  const prices = p.prices || {};
  const price_inr = parseInt(prices.regular_price || prices.price || '4999', 10);
  const sale_price_inr = (prices.sale_price && parseInt(prices.sale_price, 10) < price_inr) 
    ? parseInt(prices.sale_price, 10) 
    : null;

  // Extract clean attributes
  const attrDict: Record<string, string[]> = {};
  for (const a of (p.attributes || [])) {
    const rawName = a.name ? a.name.trim() : '';
    // Normalize attribute key (Size, Color, Density)
    let aname = rawName;
    if (rawName.toLowerCase() === 'size') aname = 'Size';
    else if (rawName.toLowerCase() === 'color') aname = 'Color';
    else if (rawName.toLowerCase() === 'density') aname = 'Density';
    else if (rawName.toLowerCase().includes('length')) aname = 'Length';

    const terms = (a.terms || []).map((t: any) => {
      let tname = t.name ? t.name.trim() : '';
      return tname.replace(/&amp;/g, '&');
    }).filter(Boolean);

    if (aname && terms.length) {
      attrDict[aname] = terms;
    }
  }

  // Provide accurate defaults ONLY for Men's Hair Patches that were missing variation taxonomy definitions
  if (department === 'men-hair-patches') {
    if (!attrDict['Size']) attrDict['Size'] = ['8x6', '9x6', '10x8'];
    if (!attrDict['Color']) attrDict['Color'] = ['Black', 'Dark Brown'];
    if (!attrDict['Density']) attrDict['Density'] = ['Medium (120%)', 'Medium-Light (110%)', 'Heavy (130%)'];
  }

  const images = (p.images || []).map((img: any) => img.src).filter(Boolean);
  const average_rating = p.average_rating ? parseFloat(p.average_rating) : 0;
  const review_count = p.review_count ? parseInt(p.review_count, 10) : 0;

  return {
    id: p_id,
    slug,
    name,
    category,
    category_slug,
    all_category_slugs,
    department,
    base_type,
    base_construction,
    price_inr,
    sale_price_inr,
    short_description: p.short_description ? p.short_description.replace(/<[^>]+>/g, '').trim() : '',
    description_html: p.description || '',
    attributes: attrDict,
    images,
    in_stock: 1,
    is_featured: idx < 12 ? 1 : 0,
    average_rating,
    review_count
  };
});

export async function getProducts(db?: D1Database): Promise<ParsedProduct[]> {
  if (db) {
    try {
      const res = await db.prepare("SELECT * FROM products ORDER BY is_featured DESC, id DESC").all<Product>();
      if (res.results && res.results.length > 0) {
        return res.results.map(parseProduct);
      }
    } catch (e) {
      console.warn("D1 query failed, using static catalog fallback:", e);
    }
  }
  return staticProducts;
}

export async function getProductBySlug(slug: string, db?: D1Database): Promise<ParsedProduct | null> {
  if (db) {
    try {
      const res = await db.prepare("SELECT * FROM products WHERE slug = ?").bind(slug).first<Product>();
      if (res) return parseProduct(res);
    } catch (e) {
      console.warn("D1 query failed, using static catalog fallback:", e);
    }
  }
  const found = staticProducts.find(p => p.slug === slug);
  return found || null;
}

export async function getProductById(id: number, db?: D1Database): Promise<ParsedProduct | null> {
  if (db) {
    try {
      const res = await db.prepare("SELECT * FROM products WHERE id = ?").bind(id).first<Product>();
      if (res) return parseProduct(res);
    } catch (e) {
      console.warn("D1 query failed, using static catalog fallback:", e);
    }
  }
  const found = staticProducts.find(p => p.id === id);
  return found || null;
}

export async function getFeaturedProducts(db?: D1Database): Promise<ParsedProduct[]> {
  const all = await getProducts(db);
  return all.filter(p => p.is_featured === 1);
}

export async function getProductsByCategory(baseType: string, db?: D1Database): Promise<ParsedProduct[]> {
  const all = await getProducts(db);
  return all.filter(p => p.base_type.toLowerCase() === baseType.toLowerCase());
}

export async function getReviews(db?: D1Database): Promise<Review[]> {
  if (db) {
    try {
      const res = await db.prepare("SELECT * FROM reviews ORDER BY id DESC").all<Review>();
      if (res.results && res.results.length > 0) return res.results;
    } catch (e) {
      console.warn("D1 reviews query failed:", e);
    }
  }
  return [
    { id: 1, product_id: 13944, author_name: "Whisperer", rating: 5, comment: "Tried many brands from Amazon they all are trash, some had synthetic hair. Shamim Hair Wig Expert gives 100% genuine virgin human hair with invisible scalp finish.", is_verified: 1, created_at: "2026-02-10" },
    { id: 2, product_id: 13944, author_name: "Malwin Passah", rating: 5, comment: "I had baldness in the crown area. This patch completely covered it seamlessly. Nobody can spot it!", is_verified: 1, created_at: "2026-02-12" },
    { id: 3, product_id: 13944, author_name: "Yusuf", rating: 5, comment: "100% worth the price. I used to buy from US which cost 4x more. Top quality lace and prompt WhatsApp support.", is_verified: 1, created_at: "2026-02-14" },
    { id: 4, product_id: 13944, author_name: "Barun Layak", rating: 5, comment: "I was so nervous to order online. But glad that I did. Just go for it! Hair quality is silky and very natural.", is_verified: 1, created_at: "2026-02-15" }
  ];
}
