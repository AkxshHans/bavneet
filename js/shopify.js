/* ==========================================================================
   Data layer.  ORBIT.store exposes ONE interface, backed by either:
     • the demo catalog + localStorage cart   (config.shopify.enabled = false)
     • the Shopify Storefront API (GraphQL)   (config.shopify.enabled = true)

     await ORBIT.store.init()                -> { products, collections }
     await ORBIT.store.cart.get()            -> Cart
     await ORBIT.store.cart.add(variantId, qty)
     await ORBIT.store.cart.update(lineId, qty)
     await ORBIT.store.cart.remove(lineId)

   Cart = { id, checkoutUrl, lines:[{ id, variantId, handle, title, variantTitle,
                                       price, qty, image }], subtotal, count }
   Prices are plain numbers in the store currency (USD in demo mode).
   ========================================================================== */
(function () {
  var CFG = window.ORBIT_CONFIG;
  var S = CFG.shopify;
  var LS_CART = 'orbit.cart.v1';
  var LS_SHOPIFY_CART = 'orbit.shopify.cartId';

  var catalog = { products: [], collections: {} };
  var byHandle = {}, byVariant = {};

  function index() {
    byHandle = {}; byVariant = {};
    catalog.products.forEach(function (p) {
      byHandle[p.handle] = p;
      p.variants.forEach(function (v) { byVariant[v.id] = { product: p, variant: v }; });
    });
  }

  // Picture for a variant: uses product.optionImages (option value → image index) when present.
  function variantImage(p, options) {
    var i = 0, m = p.optionImages;
    if (m && options) Object.keys(options).forEach(function (k) { if (m[options[k]] != null) i = m[options[k]]; });
    return p.images[i];
  }

  /* ------------------------------- DEMO --------------------------------- */
  var demo = {
    init: function () {
      catalog = JSON.parse(JSON.stringify(window.ORBIT_DEMO));
      index();
      return Promise.resolve(catalog);
    },
    read: function () {
      try { return JSON.parse(localStorage.getItem(LS_CART)) || []; } catch (e) { return []; }
    },
    write: function (arr) { try { localStorage.setItem(LS_CART, JSON.stringify(arr)); } catch (e) {} },
    build: function (arr) {
      var lines = [], subtotal = 0, count = 0;
      arr.forEach(function (l) {
        var hit = byVariant[l.variantId]; if (!hit) return;
        var price = hit.variant.price;
        lines.push({
          id: l.variantId, variantId: l.variantId, handle: hit.product.handle,
          title: hit.product.title, variantTitle: hit.product.variants.length > 1 ? hit.variant.title : '',
          price: price, qty: l.qty, image: variantImage(hit.product, hit.variant.options)
        });
        subtotal += price * l.qty; count += l.qty;
      });
      return { id: 'demo', checkoutUrl: '#checkout-demo', lines: lines, subtotal: subtotal, count: count };
    },
    get: function () { return Promise.resolve(demo.build(demo.read())); },
    add: function (variantId, qty) {
      var arr = demo.read(), f = arr.filter(function (l) { return l.variantId === variantId; })[0];
      if (f) f.qty += qty; else arr.push({ variantId: variantId, qty: qty });
      demo.write(arr); return demo.get();
    },
    update: function (lineId, qty) {
      var arr = demo.read().map(function (l) { if (l.variantId === lineId) l.qty = qty; return l; })
        .filter(function (l) { return l.qty > 0; });
      demo.write(arr); return demo.get();
    },
    remove: function (lineId) { return demo.update(lineId, 0); }
  };

  /* ----------------------------- SHOPIFY -------------------------------- */
  function gql(query, variables) {
    var url = 'https://' + S.domain + '/api/' + S.apiVersion + '/graphql.json';
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Shopify-Storefront-Access-Token': S.storefrontToken },
      body: JSON.stringify({ query: query, variables: variables || {} })
    }).then(function (r) {
      if (!r.ok) throw new Error('Shopify HTTP ' + r.status);
      return r.json();
    }).then(function (j) {
      if (j.errors) throw new Error(j.errors.map(function (e) { return e.message; }).join('; '));
      return j.data;
    });
  }

  var ctx = function () { return S.country ? ' @inContext(country: ' + S.country + ')' : ''; };

  var PRODUCT_FIELDS = '\
    id handle title description tags productType availableForSale\
    featuredImage { url altText }\
    images(first: 8) { nodes { url altText } }\
    options { name values }\
    variants(first: 60) { nodes {\
      id title availableForSale\
      price { amount currencyCode }\
      compareAtPrice { amount }\
      selectedOptions { name value }\
    } }';

  var TINTS = [['#efeae2', '#e0d9cc']];

  function mapProduct(n) {
    // Local cut-outs win if a demo product shares the handle (so photos stay transparent).
    var local = (window.ORBIT_DEMO.products.filter(function (p) { return p.handle === n.handle; }) || [])[0];
    var shopImgs = n.images.nodes.map(function (i) { return i.url; });
    var images = (S.preferLocalImages && local) ? local.images : (shopImgs.length ? shopImgs : (local ? local.images : []));
    var first = n.variants.nodes[0];
    var compare = first && first.compareAtPrice ? parseFloat(first.compareAtPrice.amount) : 0;
    return {
      id: n.id, handle: n.handle, title: n.title,
      kicker: n.productType || (local && local.kicker) || '',
      description: n.description || (local && local.description) || '',
      features: (local && local.features) || [],
      price: first ? parseFloat(first.price.amount) : 0,
      compareAt: compare > (first ? parseFloat(first.price.amount) : 0) ? compare : 0,
      badge: (n.tags || []).indexOf('new') > -1 ? 'New' : ((n.tags || []).indexOf('bestseller') > -1 ? 'Best seller' : (local && local.badge) || ''),
      accent: (local && local.accent) || '#ff6a1a',
      tint: (local && local.tint) || TINTS[0],
      images: images,
      photos: (S.preferLocalImages && local && local.photos) || images.slice(1).map(function (u) { return { src: u, alt: n.title, r: 1, t: '' }; }),
      pic: (local && local.pic) || '', dark: !!(local && local.dark),
      optionImages: (S.preferLocalImages && local && local.optionImages) || null,
      options: n.options.filter(function (o) { return !(o.values.length === 1 && o.values[0] === 'Default Title'); }),
      variants: n.variants.nodes.map(function (v) {
        var o = {}; v.selectedOptions.forEach(function (s) { o[s.name] = s.value; });
        return { id: v.id, title: v.title, price: parseFloat(v.price.amount), available: v.availableForSale, options: o };
      })
    };
  }

  var CART_FIELDS = '\
    id checkoutUrl totalQuantity\
    cost { subtotalAmount { amount } }\
    lines(first: 100) { nodes { id quantity\
      merchandise { ... on ProductVariant {\
        id title\
        price { amount }\
        image { url }\
        product { handle title featuredImage { url } }\
      } }\
    } }';

  function mapCart(c) {
    if (!c) return { id: null, checkoutUrl: '', lines: [], subtotal: 0, count: 0 };
    var lines = c.lines.nodes.map(function (l) {
      var m = l.merchandise, local = byHandle[m.product.handle];
      var img = (S.preferLocalImages && local) ? variantImage(local, (byVariant[m.id] || { variant: {} }).variant.options) : ((m.image && m.image.url) || (m.product.featuredImage && m.product.featuredImage.url) || '');
      return {
        id: l.id, variantId: m.id, handle: m.product.handle, title: m.product.title,
        variantTitle: m.title === 'Default Title' ? '' : m.title,
        price: parseFloat(m.price.amount), qty: l.quantity, image: img
      };
    });
    return { id: c.id, checkoutUrl: c.checkoutUrl, lines: lines, subtotal: parseFloat(c.cost.subtotalAmount.amount), count: c.totalQuantity };
  }

  var shop = {
    cartId: function () { try { return localStorage.getItem(LS_SHOPIFY_CART); } catch (e) { return null; } },
    setCartId: function (id) { try { id ? localStorage.setItem(LS_SHOPIFY_CART, id) : localStorage.removeItem(LS_SHOPIFY_CART); } catch (e) {} },

    init: function () {
      var q = 'query Catalog' + ctx() + ' {\
        products(first: 60, sortKey: BEST_SELLING) { nodes { ' + PRODUCT_FIELDS + ' } }\
        collections(first: 20) { nodes { handle products(first: 30) { nodes { handle } } } }\
      }';
      return gql(q).then(function (d) {
        catalog.products = d.products.nodes.map(mapProduct);
        catalog.collections = {};
        d.collections.nodes.forEach(function (c) { catalog.collections[c.handle] = c.products.nodes.map(function (p) { return p.handle; }); });
        index();
        return catalog;
      });
    },
    get: function () {
      var id = shop.cartId();
      if (!id) return Promise.resolve(mapCart(null));
      return gql('query Cart($id: ID!)' + ctx() + ' { cart(id: $id) { ' + CART_FIELDS + ' } }', { id: id })
        .then(function (d) { if (!d.cart) { shop.setCartId(null); } return mapCart(d.cart); });
    },
    add: function (variantId, qty) {
      var id = shop.cartId(), line = { merchandiseId: variantId, quantity: qty };
      if (!id) {
        return gql('mutation Create($lines: [CartLineInput!])' + ctx() + ' { cartCreate(input: { lines: $lines }) { cart { ' + CART_FIELDS + ' } userErrors { message } } }', { lines: [line] })
          .then(function (d) { var c = d.cartCreate.cart; shop.setCartId(c.id); return mapCart(c); });
      }
      return gql('mutation Add($id: ID!, $lines: [CartLineInput!]!)' + ctx() + ' { cartLinesAdd(cartId: $id, lines: $lines) { cart { ' + CART_FIELDS + ' } userErrors { message } } }', { id: id, lines: [line] })
        .then(function (d) { return mapCart(d.cartLinesAdd.cart); });
    },
    update: function (lineId, qty) {
      if (qty <= 0) return shop.remove(lineId);
      return gql('mutation Upd($id: ID!, $lines: [CartLineUpdateInput!]!)' + ctx() + ' { cartLinesUpdate(cartId: $id, lines: $lines) { cart { ' + CART_FIELDS + ' } } }', { id: shop.cartId(), lines: [{ id: lineId, quantity: qty }] })
        .then(function (d) { return mapCart(d.cartLinesUpdate.cart); });
    },
    remove: function (lineId) {
      return gql('mutation Rm($id: ID!, $ids: [ID!]!)' + ctx() + ' { cartLinesRemove(cartId: $id, lineIds: $ids) { cart { ' + CART_FIELDS + ' } } }', { id: shop.cartId(), ids: [lineId] })
        .then(function (d) { return mapCart(d.cartLinesRemove.cart); });
    }
  };

  /* ----------------------------- PUBLIC API ----------------------------- */
  var impl = S.enabled ? shop : demo;
  window.ORBIT = window.ORBIT || {};
  window.ORBIT.store = {
    mode: S.enabled ? 'shopify' : 'demo',
    init: function () {
      return impl.init().catch(function (err) {
        console.warn('[ORBIT] Shopify failed, falling back to demo catalog →', err);
        impl = demo; window.ORBIT.store.mode = 'demo';
        return demo.init();
      });
    },
    product: function (handle) { return byHandle[handle]; },
    cart: {
      get: function () { return impl.get(); },
      add: function (v, q) { return impl.add(v, q || 1); },
      update: function (l, q) { return impl.update(l, q); },
      remove: function (l) { return impl.remove(l); }
    }
  };
})();
