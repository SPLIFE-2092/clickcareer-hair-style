import urllib.request, json, time, os
from PIL import Image
import io

with open('d:/HairWig Studio/skyhair_catalog.json', 'r', encoding='utf-8') as f:
    products = json.load(f)

# Extract unique image URLs with their linked product name and categories
img_to_products = {}
for p in products:
    p_name = p.get('name')
    cats = [c.get('name') for c in p.get('categories', [])]
    for img in p.get('images', []):
        src = img.get('src')
        if src:
            if src not in img_to_products:
                img_to_products[src] = {'product_name': p_name, 'categories': cats, 'src': src}

urls = list(img_to_products.keys())
print(f"Total unique images to verify: {len(urls)}")

# Verify HTTP status, formats, dimensions
results = {
    'http_200': 0,
    'errors': [],
    'formats': {},
    'dimensions': [],
    'under_600px': [],
    'tryon_candidates': []
}

headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}

for idx, url in enumerate(urls):
    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=10) as resp:
            if resp.status == 200:
                results['http_200'] += 1
                # Read initial chunk or whole to get format & dimension
                content = resp.read()
                try:
                    img = Image.open(io.BytesIO(content))
                    fmt = img.format
                    w, h = img.size
                    results['formats'][fmt] = results['formats'].get(fmt, 0) + 1
                    results['dimensions'].append((w, h))
                    if w < 600 or h < 600:
                        results['under_600px'].append({'url': url, 'width': w, 'height': h, 'product': img_to_products[url]['product_name']})
                    
                    # Check for try-on candidacy: front-facing patch or wig
                    p_name_lower = img_to_products[url]['product_name'].lower()
                    cats_lower = [c.lower() for c in img_to_products[url]['categories']]
                    if any(k in p_name_lower for k in ['patch', 'wig', 'frontal', 'toupee']) and not any(k in p_name_lower for k in ['tape', 'glue', 'remover', 'stand', 'dummy', 'clip']):
                        # Check if square/portrait and good resolution
                        if w >= 800 and h >= 800:
                            results['tryon_candidates'].append({
                                'product_name': img_to_products[url]['product_name'],
                                'url': url,
                                'width': w,
                                'height': h,
                                'format': fmt
                            })
                except Exception as img_err:
                    results['errors'].append({'url': url, 'error': f'Image parse error: {img_err}'})
            else:
                results['errors'].append({'url': url, 'error': f'HTTP status {resp.status}'})
    except Exception as e:
        results['errors'].append({'url': url, 'error': str(e)})
    
    if (idx + 1) % 50 == 0 or idx == len(urls) - 1:
        print(f"Processed {idx + 1}/{len(urls)} images...")

with open('d:/HairWig Studio/media_audit_results.json', 'w', encoding='utf-8') as f:
    json.dump(results, f, indent=2)

print("\n--- MEDIA AUDIT SUMMARY ---")
print(f"HTTP 200 OK: {results['http_200']}/{len(urls)}")
print(f"Errors / Broken: {len(results['errors'])}")
print(f"Formats: {results['formats']}")
if results['dimensions']:
    widths = [d[0] for d in results['dimensions']]
    heights = [d[1] for d in results['dimensions']]
    print(f"Widths: min={min(widths)}, max={max(widths)}, avg={sum(widths)//len(widths)}")
    print(f"Heights: min={min(heights)}, max={max(heights)}, avg={sum(heights)//len(heights)}")
print(f"Images under 600px wide: {len(results['under_600px'])}")
print(f"Try-On candidate images found: {len(results['tryon_candidates'])}")
