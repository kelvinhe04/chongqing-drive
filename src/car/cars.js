// Garaje: datos reales de cada carro y como se maneja en el juego
import META from './meta.json';
const A = (id, es, en, des, den) => ({ id, name: { es, en }, text: { es: des, en: den } });
export const ABIL = {
  aero: A('aero', 'Aerofreno', 'Airbrake', 'Clava el carro al piso y frena en seco', 'Pins the car down and stops it dead'),
  rayo: A('rayo', 'Descarga eléctrica', 'Shockwave', 'Onda que lanza todo lo que tengas cerca', 'A blast that throws everything around you'),
  pista: A('pista', 'Modo pista', 'Track mode', 'Agarre total y más fuerza por 5 segundos', 'Full grip and extra power for 5 seconds'),
  super: A('super', 'Supersalto', 'Super jump', 'La suspensión activa te lanza muy alto', 'Active suspension launches you sky-high'),
  tanque: A('tanque', 'Giro de tanque', 'Tank turn', 'Gira sobre sí mismo. Además flota en el río', 'Spins on the spot. It also floats on the river'),
  turbo: A('turbo', 'Turbo Scuderia', 'Scuderia boost', 'Un empujón instantáneo hacia adelante', 'An instant shove forward'),
  mega: A('mega', 'W16 a fondo', 'Full W16', 'Rellena el nitro y lo duplica por 4 segundos', 'Refills nitro and doubles it for 4 seconds'),
  plan: A('plan', 'Planeo', 'Glide', 'Usa el alerón para planear en el aire', 'Uses the wing to glide through the air'),
  llama: A('llama', 'Llamas de escape', 'Exhaust flames', 'Fuego por el escape y un empujón', 'Fire from the exhaust and a push'),
  drift: A('drift', 'Modo derrape', 'Drift mode', 'Derrapes largos que valen el doble', 'Long slides that score double'),
  gigante: A('gigante', 'Modo gigante', 'Giant mode', 'Crece y aplasta todo por 8 segundos', 'Grows and crushes everything for 8 seconds'),
  tanq2: A('tanq2', 'Indestructible', 'Indestructible', 'Pesa el triple y no lo mueve nadie', 'Weighs triple and nobody can move it'),
  arco: A('arco', 'Pintura arcoíris', 'Rainbow paint', 'Cambia de color y deja un rastro de luz', 'Shifts color and leaves a trail of light'),
};
const C = (id, brand, name, cls, year, hp, s100, top, kg, col, ab, t, colors, by) => ({ id, brand, name, cls, year, hp, s100, top, kg, col, ab, t: { acc: 13, vmax: 38, grip: 1, steer: 1, nitro: 1, jump: 1, susp: 1, ...t }, colors, by, ready: !!META[id] });
const D = 'ddiaz-design', NC = 'CC BY-NC-SA 4.0', BY = 'CC BY 4.0', U = 'https://sketchfab.com/3d-models/';
export const CARS = [
  C('765lt', 'McLaren', '765LT', 'sport', 2020, 765, 2.8, 330, 1339, '#1fb8a8', 'aero', { acc: 15, vmax: 41, grip: 1.08 }, ['#1fb8a8', '#1c57d6', '#ff7a00', '#7bd629', '#e9edf0', '#17181c'], [D, NC, U + '765lt-7c1940823fe94e05b7ced7de8ff9fe48']),
  C('revuelto', 'Lamborghini', 'Revuelto', 'sport', 2023, 1015, 2.5, 350, 1772, '#3a3d42', 'rayo', { acc: 16, vmax: 43 }, ['#3a3d42', '#f06a12', '#8fd31c', '#f3c915', '#6b2fc4', '#f1f1ef'], [D, NC, U + 'revuelto-9128ccf717f641b9bcdaa5f06a613f01']),
  C('su7', 'Xiaomi', 'SU7 Ultra', 'sport', 2025, 1548, 1.98, 350, 2360, null, 'pista', { acc: 17, vmax: 43, grip: 1.05 }, [null, '#dfe6ea', '#7fd6f2', '#ff5a36'], [D, NC, U + 'su7-5fd4113db0a846a4884f575de60b298e']),
  C('u9', 'BYD Yangwang', 'U9', 'sport', 2024, 1306, 2.36, 309, 2475, '#e8b21a', 'super', { acc: 16, vmax: 42, jump: 1.25 }, ['#e8b21a', '#c5202e', '#2a4fd0', '#e9ebee', '#1b1c20', '#17a58f'], [D, NC, U + 'u9-9f9d82e405ca4382a1c9ff442f5862c2']),
  C('sf90', 'Ferrari', 'SF90 XX Stradale', 'sport', 2024, 1030, 2.3, 320, 1560, '#d2121e', 'turbo', { acc: 16.5, vmax: 42, grip: 1.1 }, ['#d2121e', '#f4c20d', '#eef0f2', '#1a1b1f', '#274fae'], [D, BY, U + 'sf90-2c80c667232544649328cf3589921bcd']),
  C('gt3rs', 'Porsche', '911 GT3 RS', 'sport', 2023, 525, 3.2, 296, 1450, null, 'pista', { acc: 14, vmax: 39.5, grip: 1.16, steer: 1.06 }, [null, '#7ed321', '#ff6a13', '#2f7fe0', '#c9ced3'], [D, NC, U + 'gt3rs-f17a982d5d8a4d97baef4b00b51a4e9a']),
  C('chiron', 'Bugatti', 'Chiron Super Sport', 'sport', 2022, 1600, 2.4, 440, 1995, '#1c4fb8', 'mega', { acc: 16, vmax: 45.5, nitro: 1.3 }, ['#1c4fb8', '#101114', '#e8e9ec', '#c22026', '#ff7a1a'], [D, NC, U + 'chiron-6a7520f6853f433eb200ed10fef96f94']),
  C('jesko', 'Koenigsegg', 'Jesko', 'sport', 2021, 1600, 2.5, 480, 1420, '#e9edf0', 'plan', { acc: 17, vmax: 46 }, ['#e9edf0', '#ff7a00', '#16181c', '#3fae5a', '#7b3fd0'], [D, BY, U + 'jesko-c657f51fb0db43e38fea172dfa385287']),
  C('r34', 'Nissan', 'Skyline GT-R R34', 'normal', 1999, 280, 4.9, 250, 1560, '#1b56c9', 'llama', { acc: 13, vmax: 37.5, grip: .98 }, ['#1b56c9', '#c9cdd2', '#4a2a78', '#e8e9ea', '#17181b'], ['Lexyc16', BY, U + 'r34-ff8fb2251dfa4bb9979e7022c5a6666c']),
  C('emzoom', 'GAC', 'Emzoom', 'normal', 2023, 177, 7.5, 190, 1410, '#5fa8d8', 'arco', { acc: 11, vmax: 34, grip: .98, susp: 1.15 }, ['#5fa8d8', '#e9ebee', '#d6482f', '#3f444b', '#d8d13a'], ['teenlin3', BY, U + 'gs3-982c9badb4334c9b82cf041af84bbc1f']),
  C('ae86', 'Toyota', 'Sprinter Trueno AE86', 'normal', 1985, 130, 8.5, 195, 940, null, 'drift', { acc: 11, vmax: 33.5, grip: .86, steer: 1.12 }, [null, '#d6202c', '#1f2126', '#2f69c8'], ['Lexyc16', BY, U + 'ae86-fe02fba6302e450ea8424591493341ea']),
  C('u8', 'BYD Yangwang', 'U8', '4x4', 2023, 1197, 3.6, 200, 3460, '#20242a', 'tanque', { acc: 13.5, vmax: 35, grip: 1, susp: 1.35, float: 1 }, ['#20242a', '#e8eaec', '#2f6f5a', '#9c2430', '#b98a4a'], [D, NC, U + 'u8-a4990ac098274cb0ae1bc4ddcb977950']),
  C('wrangler', 'Jeep', 'Wrangler', '4x4', 2018, 285, 7.6, 177, 1990, '#d23a2a', 'gigante', { acc: 11.5, vmax: 31.5, grip: 1.02, susp: 1.6, jump: 1.1 }, ['#d23a2a', '#f0b41c', '#3d7a3f', '#e8e9ea', '#1c1d20'], [D, NC, U + 'wrangler-e3ecbf7d1fda464cb84d4bf41925d383']),
  C('lc200', 'Toyota', 'Land Cruiser 200', '4x4', 2016, 381, 6.9, 209, 2585, '#e9ebec', 'gigante', { acc: 11.5, vmax: 32.5, susp: 1.5 }, ['#e9ebec', '#17181b', '#8c8f94', '#7a1f28', '#caa66a'], ['David_Holiday', BY, U + 'lc200-374e85a6e18743429f6d9c0e7bbffb3c']),
  C('hilux', 'Toyota', 'Hilux', '4x4', 2007, 171, 11.5, 170, 1870, '#c5202a', 'tanq2', { acc: 11, vmax: 30.5, susp: 1.55 }, ['#c5202a', '#e8e9ea', '#2f5fa8', '#1b1c1f', '#7f8a5a'], ['David_Holiday', BY, U + 'hilux-0234ebed01ee4b87affed0e58673247e']),
];
export const byId = id => CARS.find(c => c.id === id);
export const CLASS = { sport: { es: 'Deportivos', en: 'Sports cars' }, normal: { es: 'Normales', en: 'Street cars' }, '4x4': { es: '4x4', en: '4x4' } };
