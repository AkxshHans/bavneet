/* ==========================================================================
   Demo catalog — mirrors the shape returned by shopify.js, so the UI code
   never has to care whether data is local or from Shopify.
   Prices are USD placeholders.
   ========================================================================== */
(function () {
  var PH = window.ORBIT_PHOTOS || {};   // photos.js
  var products = [
    {
      id: 'demo-nixie-weather-clock', handle: 'nixie-weather-clock',
      title: 'Nixie Weather Clock', kicker: 'Desk and home',
      description: 'A desk clock with six glass domes. Amber nixie-style digits show the time, and the last dome shows a small weather readout. The long black base carries a fine gold line.',
      features: ['Nixie-style amber digits', 'Six glass domes', 'Weather display in the last dome', 'Black base with gold detailing'],
      price: 129, compareAt: 0, badge: 'New', accent: '#ff7a1a', tint: ['#2a221b', '#0e0c0b'], pic: 'clock', dark: true,
      photos: PH.clock || [],
      images: ['assets/clock.webp'], options: [{ name: 'Colour', values: ['Black and gold'] }],
      variants: [{ id: 'demo-nixie-weather-clock-0', title: 'Black and gold', price: 129, available: true, options: { Colour: 'Black and gold' } }]
    },
    {
      id: 'demo-magnetic-dock', handle: 'magnetic-dock',
      title: 'Magnetic Dock', kicker: 'Charging',
      description: 'An upright dock with an angled magnetic pad that holds your phone in view. Two side arms give the rest of your kit a place to sit, and a thin light runs around the base.',
      features: ['Angled magnetic pad', 'Two side arms', 'Light line around the base', 'Matte black or silver'],
      price: 79, compareAt: 0, badge: 'New', accent: '#1fd655', tint: ['#eeeae3', '#d3ccbf'], pic: 'dock-black',
      photos: PH.dock || [],
      images: ['assets/dock-black.webp', 'assets/dock-silver.webp'],
      optionImages: { 'Matte Black': 0, 'Silver': 1 },   // option value → index in images[]
      options: [{ name: 'Finish', values: ['Matte Black', 'Silver'] }],
      variants: [
        { id: 'demo-magnetic-dock-0', title: 'Matte Black', price: 79, available: true, options: { Finish: 'Matte Black' } },
        { id: 'demo-magnetic-dock-1', title: 'Silver', price: 79, available: true, options: { Finish: 'Silver' } }
      ]
    },
    {
      id: 'demo-hooded-charging-pad', handle: 'hooded-charging-pad',
      title: 'Hooded Charging Pad', kicker: 'Charging',
      description: 'A flat magnetic pad set inside a curved graphite hood. It keeps a low profile on a desk or bedside table, with ports along the front edge.',
      features: ['Magnetic charging pad', 'Curved graphite hood', 'Ports on the front edge'],
      price: 59, compareAt: 0, badge: 'New', accent: '#8a8a8e', tint: ['#e4dfd6', '#c6beb0'], pic: 'charger',
      photos: PH.pad || [],
      images: ['assets/charger.webp'], options: [{ name: 'Colour', values: ['Graphite'] }],
      variants: [{ id: 'demo-hooded-charging-pad-0', title: 'Graphite', price: 59, available: true, options: { Colour: 'Graphite' } }]
    },
    {
      id: 'demo-orbit-mite-buster', handle: 'orbit-mite-buster',
      title: 'Orbit Mite Buster Pro', kicker: 'Home care',
      description: 'A palm-sized smart bed cleaner. 3+2 sensors read the surface in 720°, an edge guard keeps it on the mattress, and a 253.7 nm UV-C lamp sanitises while it runs. Lift it for handheld mode. The dust cup and filter come out and rinse under the tap.',
      features: ['3+2 sensor array · 720° recognition', 'Edge guard — never drops off the bed', '253.7 nm UV-C sanitising lamp', 'Handheld scan mode', 'Washable dust cup and filter', 'Up to 4 beds per full charge'],
      price: 89, compareAt: 119, badge: 'New', accent: '#7c5cff', tint: ['#e9e3d8', '#cbc1af'], pic: 'robot',
      photos: PH.robot || [],
      images: ['assets/robot.webp'], options: [{ name: 'Colour', values: ['Cloud White'] }],
      variants: [{ id: 'demo-orbit-mite-buster-0', title: 'Cloud White', price: 89, available: true, options: { Colour: 'Cloud White' } }]
    }
  ];

  var collections = {
    'collection': ['nixie-weather-clock', 'magnetic-dock', 'hooded-charging-pad', 'orbit-mite-buster']
  };

  window.ORBIT_DEMO = { products: products, collections: collections };
})();
