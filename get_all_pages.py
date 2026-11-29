import urllib.request, json

pages = []
for p in range(1, 17):
    url = f'https://www.skyhairindia.com/wp-json/wp/v2/pages?per_page=1&page={p}'
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    try:
        with urllib.request.urlopen(req) as resp:
            data = json.loads(resp.read().decode())
            item = data[0]
            pages.append({'id': item['id'], 'slug': item['slug'], 'title': item['title']['rendered'], 'link': item['link']})
    except Exception as e:
        print(f"Error page {p}: {e}")

print(f"Total retrieved pages: {len(pages)}")
for pg in pages:
    print(f" - {pg['title']} ({pg['slug']}) -> {pg['link']}")
