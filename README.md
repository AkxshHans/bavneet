# ORBIT — Shopify-ready storefront (frontend)

Static, dependency-free HTML/CSS/JS. No build step, no frameworks. Fonts are self-hosted.

```
index.html          page markup (all sections)
css/styles.css      design tokens (:root) + all styles + responsive rules
js/config.js        ← the only file you must edit (brand, Shopify, currency)
js/products.js      demo catalog (used until Shopify is connected)
js/shopify.js       data layer: demo catalog/cart  OR  Shopify Storefront API
js/app.js           UI: nav, hero, carousels, robot scroll story, quick view, cart, search
assets/             transparent product cut-outs (.webp) + fonts
```

## Run it locally
Open with any static server (ES/fetch + localStorage behave best over http):

    python3 -m http.server 8000      # then visit http://localhost:8000

## Connect it to Shopify (headless / Storefront API)
1. Shopify admin → **Settings → Apps and sales channels → Develop apps → Create an app**.
2. **Configure Storefront API scopes**: `unauthenticated_read_product_listings`,
   `unauthenticated_read_product_inventory`, `unauthenticated_read_product_tags`,
   `unauthenticated_write_checkouts`, `unauthenticated_read_checkouts`.
3. **Install app** → copy the **Storefront API access token** (this token is public by design).
4. Edit `js/config.js`:

       shopify: { enabled: true, domain: 'your-store.myshopify.com',
                  storefrontToken: 'xxxxxxxx', apiVersion: '2025-01', country: 'US',
                  preferLocalImages: true }

5. In Shopify, create **collections with these handles** (or change them under `shelves` in config.js):
   `new-in`, `best-sellers`, `halo-display-cases`.
6. Create products using these **handles** so the transparent cut-outs and copy line up:
   `orbit-mite-buster`, `orbit-spin-cable`, `orbit-maggrip-kit`, `orbit-fill-light`,
   `halo-display-case-plum|orange|pink|black|blue`.
   • Case options: **Model** (iPhone 16 Pro, 16 Pro Max, 17 Pro, 17 Pro Max).
   • Set *Compare-at price* for the strike-through price. Tag `new` or `bestseller` for badges.
7. Checkout: the cart uses Shopify's **Cart API**; the **Checkout** button goes to the cart's `checkoutUrl`
   (your Shopify-hosted checkout). Allow your site's domain in *Online Store → Preferences* if needed.

If Shopify is unreachable the site automatically falls back to the demo catalog.
Any handle not found in `products.js` is still displayed — it just uses the first Shopify photo
(set `preferLocalImages:false` to always show Shopify photos).

### Currency
Demo mode shows a currency switcher with static rates (edit `currency.rates`).
With Shopify connected, prices come back already localised from **Shopify Markets** (`country` in config),
so the switcher is hidden unless you set `currency.forceShow = true`.

### Newsletter
The footer form fires a DOM event; wire it to Shopify Email / Klaviyo / Mailchimp:

    document.addEventListener('orbit:newsletter', e => fetch('/your-endpoint', {method:'POST', body: JSON.stringify(e.detail)}));

## Customise
* **Brand name / contact / socials** → `js/config.js`, wordmark in `index.html` (`.nav__word`, SVG `#i-orbit`).
* **Colours, spacing, fonts** → CSS variables at the top of `css/styles.css`.
* **Hero giant word** → the five `<span>` letters inside `.hero__word`.
* **Robot scroll story** → the six `<li>` steps in `#spotSteps` and the `STAT` array in `js/app.js`.
* **Product photos** → drop transparent `.webp/.png` files in `assets/` and point to them in `js/products.js`.
  Use ≥1200 px on the long edge for sharp results (the supplied sources were ~340–800 px).

## Deploy
Any static host works: Vercel, Netlify, Cloudflare Pages, GitHub Pages. Add your domain to the Shopify
app's allowed origins if you later restrict it. Accessibility: keyboard focus trap in dialogs, Esc to close,
skip link, `prefers-reduced-motion` respected.
