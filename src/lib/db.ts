import type { D1Database } from '@cloudflare/workers-types';
import catalogData from '../../skyhair_catalog.json';

export interface Product {
  id: number;
  sku?: string;
  slug: string;
  name: string;
  product_type?: 'simple' | 'variable' | 'grouped';
  category?: string;
  category_name?: string;
  category_slug?: string;
  all_category_slugs?: string[];
  department?: 'men-hair-patches' | 'women-hair' | 'accessories';
  base_type: 'Lace' | 'Skin' | 'Monofilament' | 'Wig' | 'Accessory';
  base_construction?: string;
  price_inr: number;
  sale_price_inr: number | null;
  currency?: string;
  short_description: string;
  description_html: string;
  publication_status?: 'draft' | 'published' | 'archived';
  availability_status?: 'available' | 'unavailable' | 'enquiry_only';
  inventory_status?: 'in_stock' | 'low_stock' | 'out_of_stock';
  attributes_json: string;
  images_json: string;
  in_stock: number;
  is_featured: number;
  average_rating?: number;
  review_count?: number;
  version?: number;
  created_at?: string;
  updated_at?: string;
}

export interface ProductVariant {
  id: number;
  parent_id: number;
  parent_sku: string;
  variant_sku: string;
  title: string;
  price_inr: number;
  sale_price_inr: number | null;
  size: string | null;
  color: string | null;
  hair_length: string | null;
  density: string | null;
  stock_quantity: number;
  is_available: number;
}

export interface CategoryItem {
  id: number;
  category_id: string;
  slug: string;
  name: string;
  department: 'men-hair-patches' | 'women-hair' | 'accessories';
  display_order: number;
}

export interface AttributeDefinition {
  id: number;
  attribute_id: string;
  name: string;
  slug: string;
  data_type: string;
  applicable_department: string;
  is_filterable: number;
}

export interface ParsedProduct extends Omit<Product, 'attributes_json' | 'images_json'> {
  attributes: Record<string, string[]>;
  images: string[];
  category: string;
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
    attributes = typeof p.attributes_json === 'string' ? JSON.parse(p.attributes_json) : (p.attributes_json || {});
  } catch {
    attributes = {};
  }
  try {
    images = typeof p.images_json === 'string' ? JSON.parse(p.images_json) : (p.images_json || []);
  } catch {
    images = [];
  }

  const rawMatch = (catalogData as any[]).find((c: any) => c.id === p.id || c.slug === p.slug);
  const rawCatSlugs: string[] = (rawMatch?.categories || []).map((c: any) => c.slug);

  // Resilient fallback: If attributes is empty or has no keys, recover from static catalog
  if (!attributes || Object.keys(attributes).length === 0) {
    if (rawMatch && Array.isArray(rawMatch.attributes) && rawMatch.attributes.length > 0) {
      const attrDict: Record<string, string[]> = {};
      for (const a of rawMatch.attributes) {
        const rawName = a.name ? a.name.trim() : '';
        let aname = rawName;
        if (rawName.toLowerCase() === 'size') aname = 'Size';
        else if (rawName.toLowerCase() === 'color') aname = 'Color';
        else if (rawName.toLowerCase() === 'density') aname = 'Density';
        else if (rawName.toLowerCase().includes('length')) aname = 'Length';

        const terms = (a.terms || []).map((t: any) => (t.name || '').trim().replace(/&amp;/g, '&')).filter(Boolean);
        if (aname && terms.length) attrDict[aname] = terms;
      }
      if (p.department === 'men-hair-patches' || !p.department) {
        if (!attrDict['Size']) attrDict['Size'] = ['8x6', '9x6', '10x8'];
        if (!attrDict['Color']) attrDict['Color'] = ['Black', 'Dark Brown'];
        if (!attrDict['Density']) attrDict['Density'] = ['Medium (120%)', 'Medium-Light (110%)', 'Heavy (130%)'];
      }
      if (p.base_type && p.base_type !== 'Accessory') {
        attrDict['Base'] = [p.base_construction || p.base_type];
      }
      attributes = attrDict;
    }
  }

  const effectiveCategory = p.category_name || p.category || 'Hair Systems';
  const effectiveDept = p.department || (p.base_type === 'Accessory' ? 'accessories' : p.base_type === 'Wig' ? 'women-hair' : 'men-hair-patches');
  const effectiveBaseConstruction = p.base_construction || (p.base_type === 'Lace' ? 'French Lace' : p.base_type === 'Skin' ? 'Poly Skin' : p.base_type);

  // Derive robust category_slug & all_category_slugs
  let derivedCategorySlug = p.category_slug;
  if (!derivedCategorySlug) {
    if (rawCatSlugs.length > 0) {
      // Pick specific primary category slug if present
      if (rawCatSlugs.includes('hair-patch-tapes-glues-removers')) derivedCategorySlug = 'hair-patch-tapes-glues-removers';
      else if (rawCatSlugs.includes('hair-beauty-accessories')) derivedCategorySlug = 'hair-beauty-accessories';
      else if (rawCatSlugs.includes('skin-base-hair-patches')) derivedCategorySlug = 'skin-base-hair-patches';
      else if (rawCatSlugs.includes('monofilament-hair-patches')) derivedCategorySlug = 'monofilament-hair-patches';
      else if (rawCatSlugs.includes('lace-hair-patches')) derivedCategorySlug = 'lace-hair-patches';
      else if (rawCatSlugs.includes('women-hair-wigs')) derivedCategorySlug = 'women-hair-wigs';
      else if (rawCatSlugs.includes('women-hair-toppers')) derivedCategorySlug = 'women-hair-toppers';
      else if (rawCatSlugs.includes('women-hair-extensions')) derivedCategorySlug = 'women-hair-extensions';
      else derivedCategorySlug = rawCatSlugs[0];
    } else {
      if (p.base_type === 'Skin') derivedCategorySlug = 'skin-base-hair-patches';
      else if (p.base_type === 'Monofilament') derivedCategorySlug = 'monofilament-hair-patches';
      else if (p.base_type === 'Accessory') derivedCategorySlug = 'hair-patch-tapes-glues-removers';
      else if (p.base_type === 'Wig') derivedCategorySlug = 'women-hair-wigs';
      else derivedCategorySlug = 'lace-hair-patches';
    }
  }

  const allCategorySlugs = Array.from(new Set([
    derivedCategorySlug,
    ...(p.all_category_slugs || []),
    ...rawCatSlugs,
    effectiveDept,
    p.base_type === 'Skin' ? 'skin-base-hair-patches' : null,
    p.base_type === 'Lace' ? 'lace-hair-patches' : null,
    p.base_type === 'Monofilament' ? 'monofilament-hair-patches' : null,
    p.base_type === 'Accessory' ? 'hair-patch-tapes-glues-removers' : null,
    p.base_type === 'Accessory' ? 'accessories' : null
  ].filter(Boolean))) as string[];

  return {
    ...p,
    category: effectiveCategory,
    category_slug: derivedCategorySlug,
    all_category_slugs: allCategorySlugs,
    department: effectiveDept,
    base_construction: effectiveBaseConstruction,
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
  
  const rawCats = p.categories || [];
  const catSlugs: string[] = rawCats.map((c: any) => c.slug);
  const catNames: string[] = rawCats.map((c: any) => c.name);
  const pname = name.toLowerCase();

  let category_slug = '';
  let category = '';
  let department: ParsedProduct['department'] = 'men-hair-patches';

  if (
    catSlugs.includes('hair-patch-tapes-glues-removers') || 
    catSlugs.includes('hair-beauty-accessories') ||
    pname.includes('tape') || pname.includes('glue') || pname.includes('remover') || pname.includes('walker') || pname.includes('stand')
  ) {
    department = 'accessories';
    category_slug = 'hair-patch-tapes-glues-removers';
    category = 'Tapes, Glues & Removers';
  } else if (
    catSlugs.includes('women-hair-wigs') || 
    catSlugs.includes('women-hair-toppers') || 
    catSlugs.includes('women-hair-extensions') || 
    catSlugs.includes('women-extensions') || 
    pname.includes('women') || pname.includes('wig') || pname.includes('topper') || pname.includes('strand')
  ) {
    department = 'women-hair';
    if (pname.includes('topper')) {
      category_slug = 'women-hair-toppers';
      category = 'Women Hair Toppers';
    } else if (pname.includes('wig')) {
      category_slug = 'women-hair-wigs';
      category = 'Women Hair Wigs';
    } else {
      category_slug = 'women-hair-extensions';
      category = 'Women Hair Extensions';
    }
  } else {
    department = 'men-hair-patches';
    if (catSlugs.includes('skin-base-hair-patches') || pname.includes('skin') || pname.includes('poly') || pname.includes('miracle')) {
      category_slug = 'skin-base-hair-patches';
      category = 'Skin Base Hair Patches';
    } else if (catSlugs.includes('monofilament-hair-patches') || pname.includes('mono')) {
      category_slug = 'monofilament-hair-patches';
      category = 'Monofilament Hair Patches';
    } else {
      category_slug = 'lace-hair-patches';
      category = 'Lace Hair Patches';
    }
  }

  let base_type: ParsedProduct['base_type'] = 'Lace';
  if (department === 'accessories') base_type = 'Accessory';
  else if (department === 'women-hair') base_type = 'Wig';
  else if (category_slug === 'skin-base-hair-patches') base_type = 'Skin';
  else if (category_slug === 'monofilament-hair-patches') base_type = 'Monofilament';

  let base_construction = base_type === 'Lace' ? 'French Lace' : base_type;
  if (base_type === 'Lace') {
    if (pname.includes('swiss')) base_construction = 'Swiss Lace (0.03mm)';
    else if (pname.includes('french')) base_construction = 'French Lace Mesh';
    else if (pname.includes('silk')) base_construction = 'Silk Top Lace';
  } else if (base_type === 'Skin') {
    if (pname.includes('0.03')) base_construction = 'Ultra-Thin Skin (0.03mm)';
    else if (pname.includes('0.08')) base_construction = 'Standard PU (0.08mm)';
    else base_construction = 'Poly Skin';
  }

  const prices = p.prices || {};
  const price_inr = parseInt(prices.regular_price || prices.price || '4999', 10);
  const sale_price_inr = (prices.sale_price && parseInt(prices.sale_price, 10) < price_inr) 
    ? parseInt(prices.sale_price, 10) 
    : null;

  const attrDict: Record<string, string[]> = {};
  for (const a of (p.attributes || [])) {
    const rawName = a.name ? a.name.trim() : '';
    let aname = rawName;
    if (rawName.toLowerCase() === 'size') aname = 'Size';
    else if (rawName.toLowerCase() === 'color') aname = 'Color';
    else if (rawName.toLowerCase() === 'density') aname = 'Density';
    else if (rawName.toLowerCase().includes('length')) aname = 'Length';

    const terms = (a.terms || []).map((t: any) => (t.name || '').trim().replace(/&amp;/g, '&')).filter(Boolean);
    if (aname && terms.length) attrDict[aname] = terms;
  }

  if (department === 'men-hair-patches') {
    if (!attrDict['Size']) attrDict['Size'] = ['8x6', '9x6', '10x8'];
    if (!attrDict['Color']) attrDict['Color'] = ['Black', 'Dark Brown'];
    if (!attrDict['Density']) attrDict['Density'] = ['Medium (120%)', 'Medium-Light (110%)', 'Heavy (130%)'];
  }

  const images = (p.images || []).map((img: any) => img.src).filter(Boolean);

  return {
    id: p_id,
    slug,
    name,
    category,
    category_slug,
    all_category_slugs: [category_slug],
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
    average_rating: p.average_rating ? parseFloat(p.average_rating) : 0,
    review_count: p.review_count ? parseInt(p.review_count, 10) : 0
  };
});

/**
 * Get all published products (filtering out drafts / archived)
 */
export async function getProducts(db?: D1Database): Promise<ParsedProduct[]> {
  if (db) {
    try {
      const res = await db.prepare("SELECT * FROM products WHERE publication_status = 'published' ORDER BY is_featured DESC, id DESC").all<Product>();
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
      const res = await db.prepare("SELECT * FROM products WHERE slug = ? AND publication_status = 'published'").bind(slug).first<Product>();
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

export async function getProductVariants(parentId: number, db?: D1Database): Promise<ProductVariant[]> {
  if (db) {
    try {
      const res = await db.prepare("SELECT * FROM product_variants WHERE parent_id = ? AND is_available = 1").bind(parentId).all<ProductVariant>();
      if (res.results) return res.results;
    } catch (e) {
      console.warn("D1 query for variants failed:", e);
    }
  }
  return [];
}

export async function getDynamicCategories(db?: D1Database): Promise<CategoryItem[]> {
  if (db) {
    try {
      const res = await db.prepare("SELECT * FROM categories WHERE is_active = 1 ORDER BY display_order ASC, name ASC").all<CategoryItem>();
      if (res.results && res.results.length > 0) return res.results;
    } catch (e) {
      console.warn("D1 categories query failed:", e);
    }
  }
  return [];
}

export async function getFilterableAttributes(department?: string, db?: D1Database): Promise<AttributeDefinition[]> {
  if (db) {
    try {
      const query = department 
        ? "SELECT * FROM attributes WHERE is_filterable = 1 AND (applicable_department = 'all' OR applicable_department = ?) ORDER BY display_order ASC"
        : "SELECT * FROM attributes WHERE is_filterable = 1 ORDER BY display_order ASC";
      const stmt = department ? db.prepare(query).bind(department) : db.prepare(query);
      const res = await stmt.all<AttributeDefinition>();
      if (res.results) return res.results;
    } catch (e) {
      console.warn("D1 attributes query failed:", e);
    }
  }
  return [];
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
    { id: 1, product_id: 13944, author_name: "Borno Biswas", rating: 5, comment: "Excellent hair patch quality, professional fitting and a very natural look. Highly recommended!", is_verified: 1, created_at: "2026-02-10" },
    { id: 2, product_id: 13944, author_name: "Md Sohail Akrm", rating: 5, comment: "Amazing hair patch result. It looks so natural that nobody can tell it's a patch!", is_verified: 1, created_at: "2026-02-12" },
    { id: 3, product_id: 13944, author_name: "Sk Akram", rating: 5, comment: "After struggling for years to find the right hairstyle, I finally got an excellent, face-suited look at Shamim Hair Wig Expert.", is_verified: 1, created_at: "2026-02-14" },
    { id: 4, product_id: 13944, author_name: "Ashish Bhalotia", rating: 5, comment: "Excellent hair patch quality, friendly behaviour and perfect finishing. Very happy!", is_verified: 1, created_at: "2026-02-15" },
    { id: 5, product_id: 13944, author_name: "Shiuli Chanda", rating: 5, comment: "Expert and caring customer service. Helpful suggestions and personal attention from Shamim.", is_verified: 1, created_at: "2026-02-18" },
    { id: 6, product_id: 13944, author_name: "Atanu Sarkar", rating: 5, comment: "Excellent hair patch quality. Even after one year, my hair patch is still working well!", is_verified: 1, created_at: "2026-02-20" }
  ];
}
