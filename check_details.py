import json, urllib.request

with open('d:/HairWig Studio/skyhair_catalog.json', 'r', encoding='utf-8') as f:
    products = json.load(f)

print("--- MULTI-ATTRIBUTE EXAMPLES ---")
multi = [p for p in products if len(p.get('attributes', [])) > 1]
for p in multi[:3]:
    print(f"Product: {p.get('name')} (ID: {p.get('id')})")
    for a in p.get('attributes', []):
        print(f"  Attr: {a.get('name')} -> {[t.get('name') for t in a.get('terms', [])]}")
    for v in p.get('variations', [])[:3]:
        print(f"    Var ID: {v.get('id')}, Price: {v.get('price')}, Attrs: {v.get('attributes')}")

# Check Reviews count from WP REST or Store API
print("\n--- REVIEWS CHECK ---")
try:
    req_rev = urllib.request.Request('https://www.skyhairindia.com/wp-json/wp/v2/comments?per_page=1', headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req_rev) as resp:
        print("Total Comments/Reviews:", resp.headers.get('X-WP-Total'))
except Exception as e:
    print("Reviews error:", e)

# Check Posts count
print("\n--- BLOG POSTS CHECK ---")
try:
    req_post = urllib.request.Request('https://www.skyhairindia.com/wp-json/wp/v2/posts?per_page=100', headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req_post) as resp:
        posts = json.loads(resp.read().decode())
        print(f"Total Published Blog Posts: {len(posts)}")
        for post in posts[:5]:
            print(f" - {post.get('title', {}).get('rendered')} ({post.get('slug')})")
except Exception as e:
    print("Posts error:", e)
