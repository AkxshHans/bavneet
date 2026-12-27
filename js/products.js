/* ==========================================================================
   Demo catalog — mirrors the shape returned by shopify.js, so the UI code
   never has to care whether data is local or from Shopify.
   Prices are USD placeholders.
   ========================================================================== */
(function () {
  var MODELS = ['iPhone 16 Pro', 'iPhone 16 Pro Max', 'iPhone 17 Pro', 'iPhone 17 Pro Max'];

  function caseProduct(color, img, tint, accent) {
    var slug = color.toLowerCase();
    var handle = 'halo-display-case-' + slug;
    return {
      id: 'demo-' + handle,
      handle: handle,
      title: 'Halo Display Case — ' + color,
      kicker: 'Smart case',
      description: 'A magnetic case with a round always-on display window. Shows the time, a live wallpaper or your favourite widgets while the phone stays face-down. Raised camera bezel, soft-touch frame, wireless-charging friendly.',
      features: ['Round always-on display window', 'MagSafe-compatible magnetic ring', 'Raised camera bezel', 'Soft-touch anodised-look frame'],
      price: 29.99,
      compareAt: 39.99,
      badge: slug === 'orange' ? 'New' : (slug === 'blue' ? 'Best seller' : ''),
      accent: accent,
      tint: tint,
      images: [img],
      options: [{ name: 'Model', values: MODELS }],
      variants: MODELS.map(function (m, i) {
        return { id: 'demo-' + handle + '-' + i, title: m, price: 29.99, available: true, options: { Model: m } };
      })
    };
  }

  var products = [
    {
      id: 'demo-orbit-mite-buster', handle: 'orbit-mite-buster',
      title: 'Orbit Mite Buster Pro', kicker: 'Home care',
      description: 'A palm-sized smart bed cleaner. 3+2 sensors read the surface in 720°, an edge guard keeps it on the mattress, and a 253.7 nm UV-C lamp sanitises while it runs. Lift it for handheld mode. The dust cup and filter come out and rinse under the tap.',
      features: ['3+2 sensor array · 720° recognition', 'Edge guard — never drops off the bed', '253.7 nm UV-C sanitising lamp', 'Handheld scan mode', 'Washable dust cup and filter', 'Up to 4 beds per full charge'],
      price: 89, compareAt: 119, badge: 'New', accent: '#7c5cff', tint: ['#f1ede6', '#ddd5c7'],
      images: ['assets/robot.webp'], options: [{ name: 'Colour', values: ['Cloud White'] }],
      variants: [{ id: 'demo-orbit-mite-buster-0', title: 'Cloud White', price: 89, available: true, options: { Colour: 'Cloud White' } }]
    },
    {
      id: 'demo-orbit-spin-cable', handle: 'orbit-spin-cable',
      title: '180° Rotating Braided Cable', kicker: 'Charging',
      description: 'A braided USB-C cable with a metal elbow that swings a full 180° at both ends. Charge in any orientation, keep the cord out of the way, and stop the usual connector wear.',
      features: ['180° rotating metal connectors', 'Nylon-braided, tangle-resistant', 'Fast-charge ready', 'Built-in cable strap'],
      price: 17.99, compareAt: 24.99, badge: 'New', accent: '#2d8cff', tint: ['#ece8e1', '#d6cfc2'],
      images: ['assets/cable.webp'], options: [{ name: 'Length', values: ['1 m', '2 m'] }],
      variants: [
        { id: 'demo-orbit-spin-cable-0', title: '1 m', price: 17.99, available: true, options: { Length: '1 m' } },
        { id: 'demo-orbit-spin-cable-1', title: '2 m', price: 21.99, available: true, options: { Length: '2 m' } }
      ]
    },
    {
      id: 'demo-orbit-maggrip-kit', handle: 'orbit-maggrip-kit',
      title: 'MagGrip Camera Grip Kit', kicker: 'Creator gear',
      description: 'A shutter-button grip that snaps onto a magnetic phone case — shoot like a compact camera. The kit adds a magnetic fill light, wrist strap, charging cable and a UV lens filter.',
      features: ['Magnetic grip with shutter button', 'Magnetic phone case', 'Clip-on fill light', 'Wrist strap, USB-C cable, UV filter', 'Quick-start manual'],
      price: 64, compareAt: 79, badge: 'New', accent: '#e23b3b', tint: ['#eeeae3', '#d9d2c5'],
      images: ['assets/kit-grip.webp', 'assets/kit-case.webp', 'assets/kit-light.webp'],
      options: [{ name: 'Kit', values: ['Complete kit'] }],
      variants: [{ id: 'demo-orbit-maggrip-kit-0', title: 'Complete kit', price: 64, available: true, options: { Kit: 'Complete kit' } }]
    },
    {
      id: 'demo-orbit-fill-light', handle: 'orbit-fill-light',
      title: 'Magnetic Fill Light', kicker: 'Creator gear',
      description: 'A pocket ring light that clips to a magnetic case. Soft, even light for selfies, calls and product shots, with a fold-out stand.',
      features: ['Magnetic snap-on mount', 'Fold-out desk stand', 'USB-C rechargeable'],
      price: 24, compareAt: 0, badge: '', accent: '#f0b429', tint: ['#eeeae3', '#d9d2c5'],
      images: ['assets/kit-light.webp'], options: [{ name: 'Colour', values: ['White'] }],
      variants: [{ id: 'demo-orbit-fill-light-0', title: 'White', price: 24, available: true, options: { Colour: 'White' } }]
    },
    caseProduct('Plum', 'assets/case-plum.webp', ['#efe6e6', '#d9c6c8'], '#7a2a45'),
    caseProduct('Orange', 'assets/case-orange.webp', ['#f3e7da', '#e3c9a8'], '#ff6a1a'),
    caseProduct('Pink', 'assets/case-pink.webp', ['#f3e8e6', '#e2cbc7'], '#f08aa3'),
    caseProduct('Black', 'assets/case-black.webp', ['#e9e7e3', '#cfcbc3'], '#1f2125'),
    caseProduct('Blue', 'assets/case-blue.webp', ['#e6eaef', '#c9d2de'], '#4a7fe0')
  ];

  var collections = {
    'new-in': ['orbit-mite-buster', 'orbit-spin-cable', 'orbit-maggrip-kit', 'halo-display-case-orange', 'orbit-fill-light', 'halo-display-case-plum'],
    'best-sellers': ['halo-display-case-blue', 'orbit-mite-buster', 'halo-display-case-black', 'orbit-spin-cable', 'halo-display-case-pink', 'orbit-maggrip-kit'],
    'halo-display-cases': ['halo-display-case-plum', 'halo-display-case-orange', 'halo-display-case-pink', 'halo-display-case-black', 'halo-display-case-blue']
  };

  window.ORBIT_DEMO = { products: products, collections: collections };
})();
