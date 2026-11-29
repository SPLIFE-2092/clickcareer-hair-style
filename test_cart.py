import urllib.request, urllib.parse, http.cookiejar, re, html, json

cj = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))

p_url = 'https://www.skyhairindia.com/product/blonde-human-hair-patch/'
req1 = urllib.request.Request(p_url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
resp1 = opener.open(req1)
content = resp1.read().decode('utf-8', errors='ignore')

print('Initial cookies:', [c.name for c in cj])

variations_match = re.search(r'data-product_variations="([^"]+)"', content)
if not variations_match:
    variations_match = re.search(r"data-product_variations='([^']+)'", content)

if variations_match:
    raw_json = html.unescape(variations_match.group(1))
    vars_data = json.loads(raw_json)
    print(f'Found {len(vars_data)} variations')
    first_var = vars_data[0]
    print('First variation:', first_var.get('variation_id'), first_var.get('attributes'), first_var.get('display_price'))
    
    post_data = {
        'quantity': '1',
        'add-to-cart': '13944',
        'product_id': '13944',
        'variation_id': str(first_var.get('variation_id'))
    }
    for k, v in first_var.get('attributes', {}).items():
        post_data[k] = v
        
    print('POST payload:', post_data)
    encoded = urllib.parse.urlencode(post_data).encode('utf-8')
    req_post = urllib.request.Request(p_url, data=encoded, headers={
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        'Content-Type': 'application/x-www-form-urlencoded',
        'Referer': p_url
    })
    resp_post = opener.open(req_post)
    print('POST status:', resp_post.status)
    print('Redirected to:', resp_post.url)
    print('Cookies after POST:', [c.name for c in cj])
    
    req_cart = urllib.request.Request('https://www.skyhairindia.com/cart/', headers={
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        'Referer': p_url
    })
    resp_cart = opener.open(req_cart)
    cart_body = resp_cart.read().decode('utf-8', errors='ignore')
    if 'cart-empty' in cart_body or 'Your cart is currently empty' in cart_body:
        print('CART STATUS: EMPTY (Failed to persist into cart)')
    else:
        print('CART STATUS: SUCCESS (Items in cart)')
        matches = re.findall(r'<td class="product-name"[^>]*>(.*?)</td>', cart_body, re.DOTALL)
        print('Cart items:', matches)
else:
    print('No data-product_variations attribute found!')
