import type { D1Database } from '@cloudflare/workers-types';
import catalogData from '../../skyhair_catalog.json';

export interface Product {
  id: number;
  slug: string;
  name: string;
  category: string;
  base_type: 'Lace' | 'Skin' | 'Monofilament' | 'Wig' | 'Accessory';
  price_inr: number;
  sale_price_inr: number | null;
  short_description: string;
  description_html: string;
  attributes_json: string;
  images_json: string;
  in_stock: number;
  is_featured: number;
  created_at?: string;
}

export interface ParsedProduct extends Omit<Product, 'attributes_json' | 'images_json'> {
  attributes: Record<string, string[]>;
  images: string[];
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
  const cats = (p.categories || []).map((c: any) => c.name);
  const category = cats[0] || 'Hair Systems';
  
  const allText = `${name} ${cats.join(' ')} ${p.description || ''} ${p.short_description || ''}`.toLowerCase();
  let base_type: Product['base_type'] = 'Lace';
  if (allText.includes('monofilament') || allText.includes('mono')) base_type = 'Monofilament';
  else if (allText.includes('skin') || allText.includes('pu') || allText.includes('poly')) base_type = 'Skin';
  else if (allText.includes('lace')) base_type = 'Lace';
  else if (['wig', 'extension', 'topper', 'dummy'].some(k => allText.includes(k))) base_type = 'Wig';
  else if (['tape', 'glue', 'remover', 'stand', 'clip', 'walker', 'c-22'].some(k => allText.includes(k))) base_type = 'Accessory';

  const prices = p.prices || {};
  const price_inr = parseInt(prices.regular_price || prices.price || '4999', 10);
  const sale_price_inr = prices.sale_price ? parseInt(prices.sale_price, 10) : null;

  const attrDict: Record<string, string[]> = {};
  for (const a of (p.attributes || [])) {
    const aname = a.name ? a.name.trim() : '';
    const terms = (a.terms || []).map((t: any) => t.name);
    if (aname && terms.length) attrDict[aname] = terms;
  }
  if (['Lace', 'Skin', 'Monofilament'].includes(base_type)) {
    if (!attrDict['Size']) attrDict['Size'] = ['8x6', '9x6', '9x7', '10x8'];
    if (!attrDict['Color']) attrDict['Color'] = ['Natural Black (#1B)', 'Dark Brown (#2)'];
    if (!attrDict['Density']) attrDict['Density'] = ['Medium (120%)', 'Medium-Light (110%)', 'Heavy (130%)'];
  }

  const images = (p.images || []).map((img: any) => img.src).filter(Boolean);

  return {
    id: p_id,
    slug,
    name,
    category,
    base_type,
    price_inr,
    sale_price_inr: (sale_price_inr && sale_price_inr < price_inr) ? sale_price_inr : null,
    short_description: p.short_description ? p.short_description.replace(/<[^>]+>/g, '').trim() : '',
    description_html: p.description || '',
    attributes: attrDict,
    images,
    in_stock: 1,
    is_featured: idx < 12 ? 1 : 0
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
