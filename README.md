# ORBIT — Shopify-ready storefront (frontend)

Static, dependency-free HTML/CSS/JS. No build step, no frameworks. Fonts are self-hosted.

```
index.html          page markup (all sections)
css/styles.css      design tokens (:root) + all styles + responsive rules
js/config.js        ← the only file you must edit (brand, Shopify, currency)
js/products.js      demo catalog (used until Shopify is connected)
js/photos.js         product photography lists (hover slideshow, quick view)
js/shopify.js       data layer: demo catalog/cart  OR  Shopify Storefront API
js/app.js           UI: nav, collection grid, robot scroll story, quick view, cart, search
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

5. In Shopify, create a **collection with the handle** `collection` (or change it under `shelves` in config.js).
   Its products fill the grid on the home page, in order. Extra products are added to the grid automatically.
6. Create products using these **handles** so the cut-outs and copy line up:
   `nixie-weather-clock`, `magnetic-dock`, `hooded-charging-pad`, `orbit-mite-buster`.
   • Dock option: **Finish** (Matte Black, Silver). `optionImages` in products.js maps each finish to its picture.
   • Set *Compare-at price* for the strike-through price.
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
* **Left/right slide-ins** → give a section `class="sc"` and put `class="sl sl--l"` (from left) or `sl sl--r` (from right) on anything inside it. This is CSS scroll-driven animation; app.js covers browsers without it.
* **Keep it smooth** → no CSS `filter`, `backdrop-filter` or `blur` on moving elements. Product shadows are the pre-rendered `*-shadow.webp` files.
* **Fonts** → Jost (headings) and Hanken Grotesk (text), self-hosted in `assets/fonts`.
* **Robot scroll story** → the six `<li>` steps in `#spotSteps` and the `STAT` array in `js/app.js`.
* **Hover slideshow** → each product's `photos` list in `js/photos.js`, in order. `TILE_PHOTOS` in app.js sets how many play on a tile.
* **Angle galleries** → the `.ang` sections in index.html.
* **Product photos** → drop transparent `.webp/.png` files in `assets/` and point to them in `js/products.js`.
  Use ≥1200 px on the long edge for sharp results (the supplied sources were ~340–800 px).

## Deploy
Any static host works: Vercel, Netlify, Cloudflare Pages, GitHub Pages. Add your domain to the Shopify
app's allowed origins if you later restrict it. Accessibility: keyboard focus trap in dialogs, Esc to close,
skip link, `prefers-reduced-motion` respected.
