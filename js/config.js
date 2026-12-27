/* ==========================================================================
   ORBIT — store configuration
   Everything you are likely to change lives here.
   ========================================================================== */
window.ORBIT_CONFIG = {
  brand: {
    name: 'ORBIT',
    tagline: 'Smart gear for everyday people',
    email: 'hello@example.com',
    whatsapp: '',            // e.g. '919876543210' → enables the Chat button link
    instagram: 'https://www.instagram.com/',
    linkedin: 'https://www.linkedin.com/'
  },

  /* ---- SHOPIFY ---------------------------------------------------------
     1. Shopify admin → Settings → Apps and sales channels → Develop apps
     2. Create an app → Configure Storefront API scopes:
          unauthenticated_read_product_listings
          unauthenticated_read_product_inventory
          unauthenticated_read_product_tags
          unauthenticated_write_checkouts  (+ unauthenticated_read_checkouts)
     3. Install app → copy the *Storefront API access token* (public token)
     4. Fill in the three values below and set enabled: true
     ---------------------------------------------------------------------- */
  shopify: {
    enabled: false,                          // false = demo catalog + local cart
    domain: 'your-store.myshopify.com',
    storefrontToken: 'PASTE_STOREFRONT_ACCESS_TOKEN',
    apiVersion: '2025-01',
    country: 'US',                           // buyer country for pricing (@inContext)
    preferLocalImages: true                  // keep the transparent cut-outs even when Shopify has photos
  },

  /* Which Shopify collection feeds which shelf on the home page.
     In demo mode these handles map to the lists in products.js. */
  shelves: {
    'new-in': 'new-in',
    'best-sellers': 'best-sellers',
    'cases': 'halo-display-cases'
  },

  currency: {
    default: 'USD',
    // Demo-only rates. With Shopify Markets, prices come back already localised.
    rates: { USD: 1, INR: 84, EUR: 0.92, GBP: 0.79 },
    symbols: { USD: 'en-US', INR: 'en-IN', EUR: 'de-DE', GBP: 'en-GB' }
  },

  freeShippingThreshold: 60   // in USD; drives the progress bar in the cart
};
