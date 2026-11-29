import urllib.request, json

req = urllib.request.Request('https://www.skyhairindia.com/wp-json/wc/store/v1/products?per_page=1', headers={'User-Agent': 'Mozilla/5.0'})
resp = urllib.request.urlopen(req)
headers = dict(resp.getheaders())
print('Total Products:', headers.get('X-WP-Total'), 'Total Pages:', headers.get('X-WP-TotalPages'))

req_cat = urllib.request.Request('https://www.skyhairindia.com/wp-json/wc/store/v1/products/categories?per_page=100', headers={'User-Agent': 'Mozilla/5.0'})
with urllib.request.urlopen(req_cat) as r_cat:
    cats = json.loads(r_cat.read().decode())
    print(f'Total Categories: {len(cats)}')
    for c in cats:
        if c.get('count', 0) > 0:
            print(f" - {c.get('name')} (slug: {c.get('slug')}, count: {c.get('count')})")

req_pages = urllib.request.Request('https://www.skyhairindia.com/wp-json/wp/v2/pages?per_page=100', headers={'User-Agent': 'Mozilla/5.0'})
with urllib.request.urlopen(req_pages) as r_p:
    pages = json.loads(r_p.read().decode())
    print(f'\nTotal Published Pages: {len(pages)}')
    for p in pages:
        print(f" - {p.get('title', {}).get('rendered')} ({p.get('link')})")
