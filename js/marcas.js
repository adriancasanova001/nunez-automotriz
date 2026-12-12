// Marcas y modelos más comunes en Chile, para elegir en vez de escribir. Va dentro de la app: funciona sin internet.
// No es un catálogo completo a propósito (los más vendidos y los que más llegan a un taller). Si la marca o el modelo
// no está, se escribe a mano y queda guardado igual; lo que el taller ya escribió antes también aparece en la lista.
// Para agregar: una línea por marca, modelos separados por coma. Después subir VERSION en sw.js.
const lista = t => t.split(',').map(x => x.trim()).filter(Boolean);
const armar = o => Object.fromEntries(Object.entries(o).map(([m, t]) => [m, lista(t)]));

export const CATALOGO = {
  auto: armar({
    'Chevrolet': 'Sail, Spark, Spark GT, Onix, Prisma, Aveo, Corsa, Cruze, Optra, Tracker, Groove, Captiva, Trailblazer, Tahoe, Montana, D-Max, Luv, Colorado, Silverado, N300, N400',
    'Toyota': 'Yaris, Yaris Cross, Corolla, Corolla Cross, Auris, Prius, RAV4, C-HR, Raize, Rush, Fortuner, 4Runner, Land Cruiser, Hilux, Tercel, Urban Cruiser, Hiace',
    'Hyundai': 'Accent, Grand i10, i10, i20, i30, Elantra, Sonata, Venue, Creta, Kona, Tucson, Santa Fe, Palisade, H-1, Staria, Porter, Getz',
    'Kia': 'Morning, Rio, Rio 5, Soluto, Cerato, K3, Sonet, Seltos, Soul, Sportage, Sorento, Carnival, Carens, Frontier',
    'Suzuki': 'Alto, Celerio, S-Presso, Swift, Baleno, Dzire, Ignis, Fronx, Vitara, Grand Vitara, S-Cross, Jimny, Ertiga, XL7, APV, Grand Nomade',
    'Nissan': 'March, Versa, Sentra, Tiida, V16, Kicks, Qashqai, X-Trail, Juke, Murano, Pathfinder, Terrano, Navara, NP300, D21, D22',
    'Peugeot': '206, 207, 208, 2008, 301, 307, 308, 3008, 5008, Partner, Rifter, Expert, Boxer, Landtrek',
    'Mitsubishi': 'Mirage, Lancer, ASX, Eclipse Cross, Outlander, Montero, Montero Sport, Xpander, L200, Katana',
    'Ford': 'Fiesta, Focus, Fusion, EcoSport, Territory, Escape, Edge, Explorer, Maverick, Ranger, F-150, Transit',
    'Volkswagen': 'Gol, Voyage, Polo, Virtus, Golf, Bora, Jetta, Nivus, T-Cross, Taos, Tiguan, Saveiro, Amarok, Escarabajo',
    'MG': 'MG3, MG5, MG6, GT, ZS, ZX, HS, RX5, One, MG4',
    'Chery': 'IQ, Tiggo 2, Tiggo 2 Pro, Tiggo 3, Tiggo 7 Pro, Tiggo 8, Tiggo 8 Pro, Arrizo 5, Fulwin',
    'Mazda': 'Mazda 2, Mazda 3, Mazda 6, CX-3, CX-30, CX-5, CX-9, CX-60, BT-50, 323',
    'Changan': 'Alsvin, CS15, CS35 Plus, CS55 Plus, CS75, CX70, UNI-T, UNI-K, Hunter, MD201',
    'Great Wall': 'Poer, Wingle 5, Wingle 7, M4, Haval H3, Voleex C30',
    'Haval': 'Jolion, H6, H2, Dargo, H9',
    'JAC': 'JS2, JS3, JS4, JS6, JS8, S2, S3, T6, T8, X200, Refine',
    'Renault': 'Kwid, Clio, Symbol, Logan, Sandero, Stepway, Megane, Fluence, Captur, Duster, Koleos, Arkana, Oroch, Alaskan, Kangoo, Master',
    'Citroën': 'C3, C-Elysée, C4, C4 Cactus, C3 Aircross, C5 Aircross, Berlingo, Jumpy, Xsara Picasso',
    'Subaru': 'Impreza, XV, Crosstrek, Forester, Outback, Legacy, WRX, Evoltis',
    'Honda': 'Fit, City, Civic, Accord, WR-V, HR-V, CR-V, Pilot, Ridgeline',
    'Maxus': 'T60, T90, G10, Deliver 9, V80, D60, D90',
    'SsangYong': 'Tivoli, Korando, Rexton, Actyon, Actyon Sports, Musso, Grand Musso, Torres',
    'Fiat': 'Mobi, Uno, Palio, Argo, Cronos, 500, Pulse, Fastback, Strada, Fiorino, Ducato',
    'Jeep': 'Renegade, Compass, Commander, Cherokee, Grand Cherokee, Wrangler, Gladiator',
    'RAM': '700, 1000, Rampage, 1500, 2500, V700',
    'Opel': 'Corsa, Astra, Crossland, Mokka, Grandland, Combo, Vivaro',
    'Geely': 'Coolray, Azkarra, Okavango, Emgrand, GX3 Pro, Starray',
    'BYD': 'Dolphin, Dolphin Mini, Yuan Plus, Song Plus, Seal, Han, Shark, F3',
    'DFSK': 'Glory 500, Glory 560, Glory 580, C31, C32, C35, K01',
    'Foton': 'Midi, Tunland, G7, View, Aumark',
    'JMC': 'Vigus, Vigus Plus, Grand Avenue, Touring, Carrying',
    'Mahindra': 'Pik Up, Scorpio, XUV300, XUV500, XUV700, KUV100',
    'Jetour': 'X70, X70 Plus, Dashing, X90 Plus, T2',
    'Omoda': 'C5, E5',
    'Jaecoo': 'J7, J8',
    'GAC': 'GS3, GS4, GS8, Emkoo, Emzoom',
    'Dongfeng': 'AX4, AX7, SX5, T5 Evo, Rich 6, DF6',
    'Samsung': 'SM3, SM5, SM7, QM5',
    'Daihatsu': 'Terios, Charade, Sirion, Feroza',
    'Daewoo': 'Lanos, Nubira, Matiz, Tico, Racer, Heaven',
    'BMW': 'Serie 1, Serie 2, Serie 3, Serie 5, X1, X2, X3, X5, X6',
    'Mercedes-Benz': 'Clase A, Clase C, Clase E, GLA, GLB, GLC, GLE, Sprinter, Vito',
    'Audi': 'A1, A3, A4, A5, Q2, Q3, Q5, Q7',
    'Volvo': 'S60, V40, XC40, XC60, XC90, EX30',
    'Mini': 'Cooper, Countryman, Clubman',
    'Land Rover': 'Defender, Discovery, Discovery Sport, Range Rover Evoque, Range Rover Sport',
    'Lexus': 'UX, NX, RX, IS, ES',
    'Seat': 'Ibiza, León, Arona, Ateca',
    'Skoda': 'Fabia, Octavia, Kamiq, Karoq, Kodiaq',
    'Dodge': 'Journey, Durango, Caliber, Dakota, Ram',
    'Isuzu': 'D-Max, MU-X, Rodeo, Trooper',
    'Tesla': 'Model 3, Model Y',
  }),
  moto: armar({
    'Honda': 'CB 125F, CB1 125, CG 125, XR 150L, XR 190L, XR 250 Tornado, CB 190R, CB 250 Twister, CB 300F, CB 500F, CB 500X, NX 500, XRE 300, CRF 250, CRF 300L, Navi, Elite 125, PCX 150, PCX 160, Africa Twin, NC 750X, Wave 110, Storm 125',
    'Yamaha': 'YBR 125, YB 125, FZ-S, FZ 150, FZ 25, FZ 250, MT-03, MT-07, MT-09, R15, YZF-R3, XTZ 125, XTZ 150, XTZ 250, Ténéré 700, Crypton, NMax, Ray ZR, BWS, XMax',
    'Suzuki': 'GN 125, EN 125, AX 100, Gixxer 150, Gixxer 250, GSX-R150, GSX-S150, DR 150, DR 200, DR 650, V-Strom 250, V-Strom 650, V-Strom 800, Burgman, Address',
    'Kawasaki': 'Ninja 300, Ninja 400, Ninja 500, Ninja 650, Z400, Z500, Z650, Z900, Versys 300, Versys 650, KLR 650, KLX 150, KLX 230, KLX 300, Vulcan S',
    'Bajaj': 'Pulsar NS 125, Pulsar NS 160, Pulsar NS 200, Pulsar N 250, Pulsar RS 200, Dominar 250, Dominar 400, Avenger 220, Boxer 150, Discover 125, Platina',
    'KTM': 'Duke 200, Duke 250, Duke 390, RC 200, RC 390, 390 Adventure, 790 Adventure, 890 Adventure, 250 EXC, 300 EXC',
    'Keeway': 'RK 125, RKS 150, RKF 125, TX 125, Superlight 200, K-Light 202, V302C, Cruiser 250',
    'Euromot': 'GXT 200, GXT 250, CG 150, FX 150, Buccaneer 250, Scrambler 250',
    'Takasaki': 'Mustang 150, Mustang 250, TK 150, Ranger 200',
    'Motorrad': 'TTX 200, TTX 250, Custom 150, Urbana 125',
    'Loncin': 'LX 150, CR4, CR5, GP 250, Voge 300',
    'Zongshen': 'ZS 150, RX1, RX3, RX4, Triax 150',
    'Lifan': 'LF 125, LF 150, KP 150, KPR 200, X-Pect 200',
    'UM': 'Renegade Commando, Renegade Sport, DSR 200, Xtreet 180, Hypersport',
    'TVS': 'Apache RTR 160, Apache RTR 200, Apache RR 310, Raider 125, NTorq 125, Sport 100',
    'Hero': 'Hunk 160R, Xpulse 200, Eco Deluxe, Ignitor 125, Dash 125',
    'Haojue': 'DK 150, DR 160, NK 150, TR 150, Lindy 125',
    'Benelli': 'TNT 15, 180S, 302S, TRK 251, TRK 502, TRK 502 X, Leoncino 250, Leoncino 500, Imperiale 400',
    'CFMoto': '250 NK, 300 NK, 450 NK, 300 SR, 450 SR, 450 MT, 650 MT, 800 MT, 250 CL-X, 700 CL-X',
    'Voge': '300 AC, 300 Rally, 500 DS, 525 DSX, 650 DS, 900 DSX',
    'Royal Enfield': 'Classic 350, Meteor 350, Hunter 350, Bullet 350, Himalayan, Himalayan 450, Scram 411, Interceptor 650, Continental GT 650',
    'Zontes': '310 T, 310 V, 350 T, 350 E, 350 D',
    'QJ Motor': 'SRK 250, SRK 400, SRT 550, SRV 300',
    'SYM': 'Jet 14, Symphony 150, Citycom 300, Orbit 125',
    'Kymco': 'Agility 125, Agility City 150, Like 150, Downtown 350',
    'Vespa': 'Primavera 150, Sprint 150, GTS 300',
    'Piaggio': 'Liberty 150, Beverly 300, MP3',
    'BMW': 'G 310 R, G 310 GS, F 750 GS, F 850 GS, F 900 GS, R 1250 GS, R 1300 GS, S 1000 RR',
    'Ducati': 'Monster, Scrambler, Multistrada V2, Multistrada V4, Panigale V2, Hypermotard',
    'Harley-Davidson': 'Iron 883, Forty-Eight, Street 750, Fat Boy, Street Bob, Pan America',
    'Triumph': 'Speed 400, Scrambler 400 X, Trident 660, Tiger Sport 660, Tiger 900, Bonneville T100, Street Triple',
    'Husqvarna': 'Svartpilen 250, Svartpilen 401, Vitpilen 401, Norden 901, TE 300',
    'Aprilia': 'RS 457, Tuono 660, RS 660, Tuareg 660, SR GT',
    'Niu': 'NQi, MQi, UQi',
  }),
};

// Para comparar sin importar mayúsculas, tildes, espacios ni guiones ("mercedes benz" = "Mercedes-Benz")
const plano = t => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const tipoDe = t => (t === 'moto' ? 'moto' : 'auto');
const sinRepetir = arr => { const vistos = new Set(); return arr.filter(x => { const k = plano(x); if (!k || vistos.has(k)) return false; vistos.add(k); return true; }); };

/** Marcas del tipo (auto o moto): primero las del catálogo, en orden de más a menos comunes; después las que el taller ya usó. */
export function marcasDe(tipo, vehiculos = []) {
  const propias = vehiculos.filter(v => tipoDe(v.tipo) === tipoDe(tipo)).map(v => (v.marca || '').trim());
  return sinRepetir([...Object.keys(CATALOGO[tipoDe(tipo)]), ...propias.sort((a, b) => a.localeCompare(b, 'es'))]);
}

/** Modelos de esa marca (solo de esa marca). Si la marca no se conoce, solo lo que el taller ya escribió para ella. */
export function modelosDe(tipo, marca, vehiculos = []) {
  const cat = CATALOGO[tipoDe(tipo)];
  const nombre = Object.keys(cat).find(m => plano(m) === plano(marca));
  const propios = vehiculos.filter(v => tipoDe(v.tipo) === tipoDe(tipo) && plano(v.marca) === plano(marca)).map(v => (v.modelo || '').trim());
  return sinRepetir([...(nombre ? cat[nombre] : []), ...propios.sort((a, b) => a.localeCompare(b, 'es'))]);
}

/**
 * Lista desplegable bajo un campo de texto. Al tocar el campo muestra las opciones; al escribir, las filtra.
 * Siempre se puede escribir algo que no está: queda tal cual. Si lo escrito coincide con una opción
 * (sin importar mayúsculas ni tildes), se deja con la escritura de la lista.
 * @param {HTMLInputElement} input
 * @param {() => string[]} opciones  se consulta cada vez (cambia con el tipo de vehículo y con la marca)
 * @param {{ alElegir?: (valor: string) => void, vacio?: string, minimo?: number }} [op]
 */
export function montarSugerencias(input, opciones, { alElegir, vacio = 'No está en la lista: se guarda tal como lo escribas.', minimo = 0 } = {}) {
  const caja = document.createElement('div');
  caja.className = 'sugerencias';
  caja.hidden = true;
  caja.setAttribute('role', 'listbox');
  input.setAttribute('autocomplete', 'off');
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-expanded', 'false');
  input.parentElement.classList.add('con-sugerencias');
  input.after(caja);

  const cerrar = () => { caja.hidden = true; input.setAttribute('aria-expanded', 'false'); };
  const pintar = (filtrar = true) => {
    const todas = opciones();
    const q = filtrar ? plano(input.value) : '';
    const empiezan = todas.filter(o => q && plano(o).startsWith(q));
    const contienen = todas.filter(o => q && !plano(o).startsWith(q) && plano(o).includes(q));
    const ver = q ? [...empiezan, ...contienen] : todas;
    // minimo: la lista aparece recién al escribir esa cantidad de letras (nombres de clientes). vacio = '': sin mensaje si no hay coincidencias
    if ((!todas.length && !q) || plano(input.value).length < minimo || (!ver.length && !vacio)) { cerrar(); return; }
    caja.innerHTML = ver.length
      ? ver.map(o => `<button type="button" role="option" tabindex="-1">${o.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))}</button>`).join('')
      : `<p>${vacio}</p>`;
    caja.hidden = false; caja.scrollTop = 0;
    input.setAttribute('aria-expanded', 'true');
  };
  const elegir = valor => {
    input.value = valor;
    cerrar();
    input.dispatchEvent(new Event('change', { bubbles: true }));
    alElegir?.(valor);
  };

  // Al entrar al campo se muestra la lista completa aunque ya tenga algo escrito (para poder cambiarlo de un toque)
  input.addEventListener('focus', () => pintar(minimo > 0));
  input.addEventListener('click', () => { if (caja.hidden) pintar(minimo > 0); });
  input.addEventListener('input', () => pintar(true));
  input.addEventListener('keydown', ev => {
    if (ev.key === 'Escape') cerrar();
    if (ev.key === 'Enter' && !caja.hidden) {   // Enter elige la primera coincidencia en vez de guardar la orden a medias
      const primera = input.value && caja.querySelector('button');
      ev.preventDefault();
      if (primera) elegir(primera.textContent); else cerrar();
    }
  });
  input.addEventListener('blur', () => {
    cerrar();
    const igual = opciones().find(o => plano(o) === plano(input.value));
    if (igual && igual !== input.value) input.value = igual;
    else input.value = input.value.trim();
  });
  // pointerdown (antes de que el campo pierda el foco) para que el toque no se pierda
  caja.addEventListener('pointerdown', ev => { if (ev.target.closest('button')) ev.preventDefault(); });
  caja.addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) elegir(b.textContent); });
}
