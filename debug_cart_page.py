import urllib.request, http.cookiejar, re, html, json, urllib.parse

cj = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))

# 1. Add simple product
req = urllib.request.Request('https://www.skyhairindia.com/?add-to-cart=12160', headers={'User-Agent': 'Mozilla/5.0'})
resp = opener.open(req)

# 2. Get cart page
req_cart = urllib.request.Request('https://www.skyhairindia.com/cart/', headers={'User-Agent': 'Mozilla/5.0'})
resp_cart = opener.open(req_cart)
cart_body = resp_cart.read().decode('utf-8', errors='ignore')

print('Cart Form Present:', 'woocommerce-cart-form' in cart_body)
print('Cart Item Present:', 'cart_item' in cart_body)

# Check if Elementor Cart Widget is used
print('Elementor Cart Widget:', 'elementor-widget-woocommerce-cart' in cart_body or 'woocommerce-cart' in cart_body)

# Check update_cart button presence and quantity buttons
print('Has update_cart button:', 'name="update_cart"' in cart_body)
print('Has quantity buttons or custom plus/minus:', 'button-plus' in cart_body or 'quantity-button' in cart_body)

# Extract cart items block
items = re.findall(r'<tr class="[^"]*cart_item[^"]*">(.*?)</tr>', cart_body, re.DOTALL)
print(f'Rendered cart items count: {len(items)}')
if items:
    print('Sample cart item row:\n', items[0][:500])

# Look for JavaScript errors or script tags related to quantity or cart update
scripts = re.findall(r'<script[^>]*src="([^"]+)"', cart_body)
cart_related_scripts = [s for s in scripts if any(k in s for k in ['cart', 'elementor', 'woocommerce', 'quantity', 'wc'])]
print('\nLoaded Cart Scripts:')
for s in cart_related_scripts:
    print(' ', s.split('/')[-1])
