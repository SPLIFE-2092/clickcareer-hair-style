import urllib.request, json, re

with open('d:/HairWig Studio/skyhair_catalog.json', 'r', encoding='utf-8') as f:
    products = json.load(f)

print("=== 1. 60-SECOND QUIZ DATA MAPPING & ACCESSORIES ===")
base_type_mapping = {
    'Lace': [],
    'Skin': [],
    'Monofilament': [],
    'Wig/Extension': [],
    'Accessory': [],
    'Uncategorized': []
}

sizes_found = set()
densities_found = set()
maintenance_accessories = []

for p in products:
    p_id = p.get('id')
    name = p.get('name')
    slug = p.get('slug')
    sku = p.get('sku')
    price = p.get('prices', {}).get('price')
    cats = [c.get('name') for c in p.get('categories', [])]
    desc = p.get('description', '') + ' ' + p.get('short_description', '')
    
    # Identify accessories for maintenance calculator
    name_lower = name.lower()
    if any(k in name_lower for k in ['walker', 'tape', 'glue', 'ultra hold', 'c-22', 'c22', 'remover', 'ghost bond']):
        maintenance_accessories.append({
            'id': p_id,
            'name': name,
            'sku': sku,
            'price': price,
            'slug': slug
        })

    # Classify Base Type
    classified = False
    all_text = (name + ' ' + ' '.join(cats) + ' ' + desc).lower()
    if 'monofilament' in all_text or 'mono' in all_text:
        base_type_mapping['Monofilament'].append(name)
        classified = True
    elif 'skin' in all_text or 'pu' in all_text or 'poly' in all_text:
        base_type_mapping['Skin'].append(name)
        classified = True
    elif 'lace' in all_text or 'french lace' in all_text or 'swiss lace' in all_text:
        base_type_mapping['Lace'].append(name)
        classified = True
    elif any(k in all_text for k in ['wig', 'extension', 'topper']):
        base_type_mapping['Wig/Extension'].append(name)
        classified = True
    elif any(k in all_text for k in ['tape', 'glue', 'remover', 'stand', 'dummy', 'brush', 'clip', 'scissors']):
        base_type_mapping['Accessory'].append(name)
        classified = True
    
    if not classified:
        base_type_mapping['Uncategorized'].append(name)
        
    # Check attributes for sizes and densities
    for a in p.get('attributes', []):
        attr_name = a.get('name', '').lower()
        if 'size' in attr_name:
            for t in a.get('terms', []):
                sizes_found.add(t.get('name'))
        if 'density' in attr_name:
            for t in a.get('terms', []):
                densities_found.add(t.get('name'))

print(f"Base Types Breakdown:")
for bt, plist in base_type_mapping.items():
    print(f" - {bt}: {len(plist)} products")
if base_type_mapping['Uncategorized']:
    print("Uncategorized products:", base_type_mapping['Uncategorized'])

print(f"\nSizes discovered ({len(sizes_found)}): {sorted(list(sizes_found))}")
print(f"Densities discovered ({len(densities_found)}): {sorted(list(densities_found))}")
print(f"\nMaintenance items identified ({len(maintenance_accessories)}):")
for m in maintenance_accessories:
    print(f" - ID: {m['id']} | {m['name']} | Price: {m['price']} | SKU: {m['sku']}")

print("\n=== 2. CATALOG INTEGRITY, PRICING & SLUGS ===")
slugs = {}
duplicate_slugs = []
pricing_anomalies = []

for p in products:
    slug = p.get('slug')
    if slug in slugs:
        duplicate_slugs.append(slug)
    else:
        slugs[slug] = p.get('id')
        
    prices = p.get('prices', {})
    price = prices.get('price')
    regular = prices.get('regular_price')
    sale = prices.get('sale_price')
    
    if price is None or price == "":
        pricing_anomalies.append({'id': p.get('id'), 'name': p.get('name'), 'issue': 'Missing price'})
    if sale and regular and float(sale) > float(regular):
        pricing_anomalies.append({'id': p.get('id'), 'name': p.get('name'), 'issue': f'Sale price {sale} > regular price {regular}'})

print(f"Duplicate slugs: {duplicate_slugs if duplicate_slugs else 'None (0 duplicates)'}")
print(f"Pricing anomalies: {pricing_anomalies if pricing_anomalies else 'None (0 anomalies)'}")

print("\n=== 3. BLOG POSTS DEEP AUDIT ===")
headers = {'User-Agent': 'Mozilla/5.0'}
req_posts = urllib.request.Request('https://www.skyhairindia.com/wp-json/wp/v2/posts?per_page=100', headers=headers)
try:
    with urllib.request.urlopen(req_posts) as resp:
        posts = json.loads(resp.read().decode())
        print(f"Total posts retrieved: {len(posts)}")
        for post in posts:
            p_title = post.get('title', {}).get('rendered')
            p_slug = post.get('slug')
            p_date = post.get('date')
            p_media_id = post.get('featured_media')
            p_content = post.get('content', {}).get('rendered', '')
            has_elementor_cruft = 'elementor' in p_content
            has_divi = 'et_pb' in p_content
            has_shortcodes = bool(re.search(r'\[[a-zA-Z0-9_-]+', p_content))
            print(f"Blog: '{p_title}' | Date: {p_date} | Media ID: {p_media_id} | HTML clean? Elementor={has_elementor_cruft}, Shortcodes={has_shortcodes}")
except Exception as e:
    print("Error querying posts:", e)

print("\n=== 4. REVIEWS DEEP AUDIT ===")
# Check CusRev or WP comments endpoints
req_comments = urllib.request.Request('https://www.skyhairindia.com/wp-json/wp/v2/comments?per_page=100', headers=headers)
try:
    with urllib.request.urlopen(req_comments) as resp:
        comments = json.loads(resp.read().decode())
        print(f"Total comments/reviews retrieved: {len(comments)}")
        for c in comments[:5]:
            print(f"Review: Author='{c.get('author_name')}', Product ID={c.get('post')}, Date={c.get('date')}, Content='{c.get('content', {}).get('rendered')[:60].strip()}...'")
except Exception as e:
    print("Error querying comments/reviews:", e)
