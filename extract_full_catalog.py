import urllib.request, json, os

out_file = 'd:/HairWig Studio/skyhair_catalog.json'
print("Extracting full product catalog...")

all_products = []
page = 1
while True:
    url = f'https://www.skyhairindia.com/wp-json/wc/store/v1/products?per_page=100&page={page}'
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    try:
        with urllib.request.urlopen(req) as resp:
            data = json.loads(resp.read().decode())
            if not data:
                break
            all_products.extend(data)
            print(f"Page {page}: retrieved {len(data)} products (Total so far: {len(all_products)})")
            if len(data) < 100:
                break
            page += 1
    except Exception as e:
        print(f"Extraction finished or reached end on page {page}: {e}")
        break

with open(out_file, 'w', encoding='utf-8') as f:
    json.dump(all_products, f, indent=2, ensure_ascii=False)

print(f"Successfully saved {len(all_products)} products with full images, prices, and variations to {out_file}")
