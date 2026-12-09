// Catálogo de cuerpos con nombre. Datos puros (sin three): lo importan el navegador y los scripts Node.
// Los elementos orbitales NO viven aquí: se descargan de JPL Horizons (npm run data:nasa).

// Series de elementos osculantes que se piden a Horizons.
export const SERIES = {
  // Los osculantes de los planetas interiores cambian rápido (Luna, período corto): serie densa.
  helioInner: { center: '500@10', start: '1980-01-01', stop: '2080-01-01', step: '10 d' },
  helio: { center: '500@10', start: '1980-01-01', stop: '2080-01-01', step: '1 Y' },
  // Lunas: solo cosméticas (distancia exagerada); fuera de este rango se extrapola con Kepler.
  moonEarth: { center: '500@399', start: '2016-01-01', stop: '2040-01-01', step: '5 d' },
  moonJupiter: { center: '500@599', start: '2016-01-01', stop: '2040-01-01', step: '5 d' },
  moonSaturn: { center: '500@699', start: '2016-01-01', stop: '2040-01-01', step: '5 d' },
};

export const SUN = { id: 'sun', nombreEs: 'Sol', diameterKm: 1392700, texture: 'sun.jpg' };

export const PLANETS = [
  { id: 'mercury', horizons: '199', nombreEs: 'Mercurio', diameterKm: 4879, texture: 'mercury.jpg', color: 0xccccff },
  { id: 'venus', horizons: '299', nombreEs: 'Venus', diameterKm: 12104, texture: 'venus.jpg', color: 0xffcccc },
  { id: 'earth', horizons: '399', nombreEs: 'Tierra', diameterKm: 12742, texture: 'earth.jpg', color: 0xccffcc },
  { id: 'mars', horizons: '499', nombreEs: 'Marte', diameterKm: 6779, texture: 'mars.jpg', color: 0xffcc99 },
  { id: 'jupiter', horizons: '599', nombreEs: 'Júpiter', diameterKm: 139820, texture: 'jupiter.jpg', color: 0xffff99 },
  { id: 'saturn', horizons: '699', nombreEs: 'Saturno', diameterKm: 116460, texture: 'saturn.jpg', color: 0x99ccff,
    ring: { texture: 'saturn_ring.png', inner: 1.3, outer: 2.3, tiltDeg: 26.7 } },
  { id: 'uranus', horizons: '799', nombreEs: 'Urano', diameterKm: 50724, texture: 'uranus.jpg', color: 0xff99cc },
  { id: 'neptune', horizons: '899', nombreEs: 'Neptuno', diameterKm: 49244, texture: 'neptune.jpg', color: 0xccccff },
];

// Posición relativa a su planeta (serie propia). La distancia se exagera visualmente.
export const MOONS = [
  { id: 'moon', parent: 'earth', horizons: '301', series: 'moonEarth', nombreEs: 'Luna', diameterKm: 3474, texture: 'moon.jpg', color: 0xcccccc },
  { id: 'io', parent: 'jupiter', horizons: '501', series: 'moonJupiter', nombreEs: 'Ío', diameterKm: 3643, color: 0xd9c26a },
  { id: 'europa', parent: 'jupiter', horizons: '502', series: 'moonJupiter', nombreEs: 'Europa', diameterKm: 3122, color: 0xc9b8a0 },
  { id: 'ganymede', parent: 'jupiter', horizons: '503', series: 'moonJupiter', nombreEs: 'Ganímedes', diameterKm: 5268, color: 0x9c8f80 },
  { id: 'callisto', parent: 'jupiter', horizons: '504', series: 'moonJupiter', nombreEs: 'Calisto', diameterKm: 4821, color: 0x6b6258 },
  { id: 'titan', parent: 'saturn', horizons: '606', series: 'moonSaturn', nombreEs: 'Titán', diameterKm: 5150, color: 0xd8a656 },
];

export const DWARFS = [
  { id: 'pluto', horizons: '999', nombreEs: 'Plutón', diameterKm: 2377, color: 0xc8b49a },
  { id: 'ceres', horizons: '1;', nombreEs: 'Ceres', diameterKm: 939, color: 0x9a9a9a },
  { id: 'eris', horizons: '136199;', nombreEs: 'Eris', diameterKm: 2326, color: 0xe8e8e8 },
  { id: 'haumea', horizons: '136108;', nombreEs: 'Haumea', diameterKm: 1632, color: 0xdddddd },
  { id: 'makemake', horizons: '136472;', nombreEs: 'Makemake', diameterKm: 1430, color: 0xc9927a },
];

export const COMETS = [
  { id: 'halley', horizons: 'DES=1P;CAP;', nombreEs: 'Halley (1P)', diameterKm: 11, color: 0x9fe8ff },
  { id: 'encke', horizons: 'DES=2P;CAP;', nombreEs: 'Encke (2P)', diameterKm: 4.8, color: 0x9fe8ff },
  { id: '67p', horizons: 'DES=67P;CAP;', nombreEs: 'Churyumov-Gerasimenko (67P)', diameterKm: 3.4, color: 0x9fe8ff },
  { id: 'hale-bopp', horizons: 'DES=C/1995 O1;CAP;', nombreEs: 'Hale-Bopp', diameterKm: 60, color: 0x9fe8ff },
  { id: 'swift-tuttle', horizons: 'DES=109P;CAP;', nombreEs: 'Swift-Tuttle (109P)', diameterKm: 26, color: 0x9fe8ff },
  { id: 'wirtanen', horizons: 'DES=46P;CAP;', nombreEs: 'Wirtanen (46P)', diameterKm: 1.2, color: 0x9fe8ff },
];

// Cuerpos que se descargan de Horizons, con la serie que les corresponde.
export function horizonsTargets() {
  return [
    ...PLANETS.map((b) => ({ ...b, series: ['mercury', 'venus', 'earth'].includes(b.id) ? 'helioInner' : 'helio' })),
    ...DWARFS.map((b) => ({ ...b, series: 'helio' })),
    ...COMETS.map((b) => ({ ...b, series: 'helio' })),
    ...MOONS,
  ];
}
