// El dibujo y el sonido comparten las seis cuerdas de la afinación estándar.
// Coordenadas locales: la cejuela es x=0. Las clavijas siguen la línea de las cuerdas.
import { OPEN_MIDI, noteName, PREF } from './theory.js';
import { prefs } from './ui.js';

const draw = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const name = s => noteName(PREF[OPEN_MIDI[s] % 12], prefs.notation);
const peg = i => [64 + i * 56, -45 + i * 18];
const fret = i => -1890 * (1 - Math.pow(2, -i / 12));
const stock = 'M-4 -56 Q21 -56 30 -69 Q41 -86 66 -80 L377 20 C438 39 457 96 418 138 C375 184 323 149 276 126 C244 110 187 112 146 112 C76 112 78 53 26 55 L-4 55Z';

export function instrument() {
  let seed = 457;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const grain = draw(85, i => {
    const y = i * 3.1 - 95;
    return `<path d="M0 ${y}q105 ${rand()*36-18} 198 14t270 ${rand()*44}" stroke-width="${rand()*1.4+.3}" opacity="${rand()*.26}"/>`;
  });
  return `<svg class="instrument" viewBox="0 0 800 470" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Guitarra interactiva. Tocá las clavijas para escuchar las cuerdas al aire.">
  <defs>
    <linearGradient id="maple" x1="0" y1="0" x2=".65" y2="1">
      <stop stop-color="#c4aa87"/><stop offset=".26" stop-color="#fff1d5"/><stop offset=".62" stop-color="#edd8b9"/><stop offset="1" stop-color="#bdaa8d"/>
    </linearGradient>
    <linearGradient id="chrome" x1="0" y1="0" x2="1" y2="0">
      <stop stop-color="#191815"/><stop offset=".08" stop-color="#e9dfc8"/><stop offset=".22" stop-color="#a29a86"/><stop offset=".36" stop-color="#fff4d9"/><stop offset=".5" stop-color="#3a352d"/><stop offset=".55" stop-color="#131313"/><stop offset=".84" stop-color="#171717"/><stop offset=".88" stop-color="#fff0d3"/><stop offset="1" stop-color="#807663"/>
    </linearGradient>
    <pattern id="screen" width="3.4" height="3.4" patternUnits="userSpaceOnUse" patternTransform="rotate(23)">
      <circle cx="1.7" cy="1.7" r=".95" fill="#181411"/>
    </pattern>
    <pattern id="etch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-37)">
      <path d="M0 0V5" stroke="#100f0e" stroke-width="2.7"/>
    </pattern>
    <filter id="speckle" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" seed="31" baseFrequency=".68" numOctaves="3"/>
      <feColorMatrix type="matrix" values="0 0 0 0 .08 0 0 0 0 .06 0 0 0 0 .04 0 0 0 10 -5.35"/>
    </filter>
    <clipPath id="disc-edge"><circle cx="414" cy="258" r="211"/></clipPath>
    <clipPath id="board"><path d="${stock}"/></clipPath>
    <g id="peg">
      <g transform="rotate(18)">
        <rect x="-8" y="-57" width="16" height="28" rx="2" fill="url(#chrome)" stroke="#121110" stroke-width="2"/>
        <path d="M-9 -52Q-22 -50 -22 -58L-20 -72Q-19 -79 -10 -80H9Q20 -80 21 -72L22 -59Q22 -52 12 -52Z" fill="#161615" stroke="#161615" stroke-width="3"/>
        <rect x="-21" y="-81" width="40" height="26" rx="9" fill="url(#chrome)" stroke="#fff1d5" stroke-width="1.2"/>
        <rect x="-21" y="-81" width="40" height="26" rx="9" fill="url(#screen)"/>
        <path d="M-18 -61L-15 -74Q-13 -77 8 -77M-14 -57H12" stroke="#fff2d8" stroke-width="2" fill="none"/>
      </g>
    </g>
    <g id="wheel">
      <ellipse cx="2" cy="5" rx="19" ry="19" fill="#1c1914"/>
      <circle r="19" fill="url(#chrome)" stroke="#141210" stroke-width="2"/>
      <path d="M-14 0L-7 -12H7L14 0L7 12H-7Z" stroke="#161410" stroke-width="2" fill="url(#chrome)"/>
      <circle r="10" fill="#111110" stroke="#ffeed0"/>
      <circle cy="-4" r="8" fill="url(#chrome)" stroke="#0c0c0a" stroke-width="2"/>
      <circle cy="-7" r="5" fill="#1b1a16" stroke="#e4dcc9" stroke-width="1.5"/>
      <path d="M-4 -5l7 -4" stroke="#eee2c8" stroke-width="1.8"/>
    </g>
  </defs>
  <g pointer-events="none">
    <circle cx="414" cy="258" r="211" fill="#ff5c21"/>
    <circle cx="414" cy="258" r="211" clip-path="url(#disc-edge)" filter="url(#speckle)" opacity=".33"/>
    <g fill="none" stroke="#f2d3aa">
      ${draw(6,i=>`<circle cx="414" cy="258" r="${219+i*6}" stroke-width="${i===1?1.25:.85}" opacity="${.56-i*.075}" stroke-dasharray="${252+i*9} ${25+i*36} 420 50" transform="rotate(${-35+i*7} 414 258)"/>`)}
    </g>
    ${draw(360, i => {
      const a=rand()*Math.PI*2, r=201+rand()**2*181;
      return `<circle cx="${(414+Math.cos(a)*r).toFixed(1)}" cy="${(258+Math.sin(a)*r).toFixed(1)}" r="${(rand()**4*1.85+.4).toFixed(1)}" fill="${i%5?'#ff6a23':'#efd6b4'}" opacity="${(rand()*.75+.16).toFixed(1)}"/>`;
    })}
  </g>
  <g transform="translate(362 276) rotate(-32)">
    <g pointer-events="none">
      ${draw(6,i=>`<use href="#peg" x="${peg(i)[0]}" y="${peg(i)[1]}"/>`)}
      <path d="${stock}" transform="translate(0 13)" stroke="#0d0d0d" stroke-width="7" fill="#191714"/>
      <path d="${stock}" transform="translate(0 10)" fill="url(#etch)" stroke="#f6dec2" stroke-width="1.5"/>
      <path d="${stock}" fill="url(#maple)" stroke="#151410" stroke-width="3"/>
      <g clip-path="url(#board)">
        <g fill="none" stroke="#513822">${grain}</g>
        <rect x="0" y="-94" width="470" height="270" fill="url(#screen)" opacity=".55"/>
        <rect x="0" y="-94" width="470" height="270" filter="url(#speckle)" opacity=".63"/>
        <path d="M0 54Q20 11 17 -78L-12 -45Z" fill="url(#etch)"/>
        <path d="M0 -4C15 -16 39 -12 46 0Q37 14 0 9" fill="#171510" stroke="#a6967e" stroke-width="2"/>
        <path d="M69 -76L391 27Q427 40 430 76M45 52Q69 69 77 83" fill="none" stroke="#fff6e0" stroke-width="3"/>
      </g>
      <path d="M-590 -69L0 -56V71L-590 91" fill="#1e1c1b" stroke="#0b0b0b" stroke-width="5"/>
      <path d="M-590 -68L0 -55V54L-590 69Z" stroke="#f4dbb6" stroke-width="3" fill="#292723"/>
      <g transform="translate(-560 -20) scale(1 .52)" fill="none" stroke="#fff1d1">${grain}</g>
      <path d="M-590 78L0 61M-590 -60L0 -51" fill="none" stroke="#aa9881" stroke-width="2"/>
      ${draw(6,i=>{
        const x=fret(i+1), h=56-x*.023;
        return `<rect x="${x-4}" y="${-h}" width="8" height="${h*2}" rx="3" fill="url(#chrome)" stroke="#e5d8bd" stroke-width="1.4"/>`;
      })}
      ${[3,5].map(i=>`<circle cx="${(fret(i-1)+fret(i))/2}" cy="0" r="10" fill="#f7ebd5" stroke="#111" stroke-width="2"/>`).join('')}
      <rect x="-9" y="-56" width="14" height="112" rx="3" fill="#f8ebcc" stroke="#161513" stroke-width="3"/>
      ${draw(6,i=>`<use href="#wheel" x="${peg(i)[0]}" y="${peg(i)[1]}"/>`)}
    </g>
    ${draw(6,i=>{
      const [x,y]=peg(i), s=6-i, str=`M-590 ${y*1.26}L0 ${y}H${x-6}q15 1 13 -10`;
      return `<g class="string-key" role="button" data-string="${s}" tabindex="0" aria-label="Cuerda ${s}, ${name(s)} al aire">
        <title>${s}.ª cuerda · ${name(s)}</title>
        <path d="${str}" transform="translate(0 2)" stroke="#100e0d" fill="none" stroke-width="${5-i*.48}"/>
        <path class="wire" d="${str}" stroke="#fff4da" fill="none" stroke-width="${3.5-i*.45}"/>
        <path d="${str}" stroke="transparent" fill="none" stroke-width="17"/>
        <g transform="translate(${x} ${y}) rotate(18)">
          <rect class="tune-key" x="-24" y="-87" width="48" height="87" rx="9" fill="transparent"/>
          <circle class="halo" r="22" fill="none" stroke="#ff5c21" stroke-width="5"/>
        </g>
      </g>`;
    })}
    <path d="M211 67h41m-38 5h35m-27 5h19" fill="none" stroke="#1e1c19" stroke-width="2" transform="rotate(12 225 70)"/>
  </g></svg>`;
}

// Pequeñas portadas de la serie, con motivos de trastes, acordes y ritmo.
export const inks = ['#ff7740','#b19aff','#94cbc2','#f3c567','#f3889b','#86b5e9','#e6debe'];
export function cover(n) {
  const pattern = [
    draw(7,i=>`<path d="M${i*12-13} 90L${i*12+22} -8" stroke-width="5"/>`) +
      draw(4,i=>`<circle cx="${18+i*16}" cy="${59-i*11}" r="6" fill="#141414" stroke="${inks[0]}" stroke-width="2"/>`),
    draw(6,i=>`<ellipse cx="${17+i*9}" cy="40" rx="15" ry="32" transform="rotate(26 ${17+i*9} 40)" stroke-width="2.8"/>`),
    draw(12,i=>`<path d="M40 5v24" transform="rotate(${i*30} 40 40)" stroke-width="${i%3?5:10}"/>`),
    draw(7,i=>`<path d="M-5 ${12+i*10} Q18 ${-18+i*10} 40 ${12+i*10}T85 ${12+i*10}" stroke-width="5"/>`),
    draw(9,i=>`<path d="M${8+i*8} ${39-32*Math.abs(Math.cos(i*.83))}V${41+32*Math.abs(Math.cos(i*.83))}" stroke-width="5"/>`),
    draw(6,i=>`<path d="M0 ${12+i*13}l40 -25 40 25" stroke-width="5"/>`),
    draw(20,i=>`<path d="M40 1L44 35H36Z" transform="rotate(${18*i} 40 40)" fill="#121212"/>`),
  ];
  return `<svg class="album" viewBox="0 0 80 80" aria-hidden="true" style="background:${inks[n-1]}"><g stroke="#1a1918" fill="none">${pattern[n-1]}</g></svg>`;
}
