import json

with open('d:/HairWig Studio/media_audit_results.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

print("--- UNDER 600PX IMAGES ---")
for item in data.get('under_600px', []):
    print(f"Product: {item['product']} | Size: {item['width']}x{item['height']} | URL: {item['url']}")

print("\n--- TOP 10 TRY-ON OVERLAY CANDIDATES ---")
seen = set()
count = 0
for c in data.get('tryon_candidates', []):
    pname = c['product_name']
    url = c['url']
    if pname not in seen:
        seen.add(pname)
        count += 1
        w, h = c['width'], c['height']
        fmt = c['format']
        print(f"{count}. Product: {pname}")
        print(f"   URL: {url}")
        print(f"   Specs: {w}x{h} ({fmt})")
        if count == 10:
            break
