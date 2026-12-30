/* Le fody du logo, retracé morceau par morceau pour l'écran de connexion.
   Mêmes coordonnées que assets/images/logo-ilay-fody.png (330 × 330).
   Décoratif (aria-hidden). Mouvements : css/gestion.css et js/ops/oiseau.js ; ailes : js/ops/aile.js. */
const LEAD = "#0e0f0c";
const draw = (list) => list.map(([c, d]) => `<path fill="${c}" d="${d}"/>`).join("");
const glass = (list) => list.map(([c, p]) => `<polygon fill="${c}" points="${p}"/>`).join("");
const outline = (d) => `<path d="${d}" fill="none" stroke-width="3.2"/>`;
/* Une forme : ses verres, découpés par son contour, puis le plomb du contour. */
const shape = (id, d, list) => `<g clip-path="url(#v-${id})">${draw(list)}</g>${outline(d)}`;

const Y = "#f3e23f", O = "#f5b13c", A = "#f0952c", F = "#ee6c26", R = "#d3211a", G = "#3a7d32";
const WINDOW = [
  [O, "0,0 330,0 330,330 0,330"], [R, "0,185 58,168 20,246 0,250"], [O, "133,96 200,60 200,240 104,192 112,165 120,135"],
  [Y, "138,0 180,0 184,30 163,41"], [O, "112,0 138,0 163,41 156,64 104,44"], [Y, "104,44 160,62 155,80 133,96 96,71"],
  [O, "96,71 133,96 120,135 112,170 92,140"], [O, "180,0 232,0 230,26 213,50 184,30"], [Y, "230,26 213,48 222,80 253,62"],
  [Y, "230,26 232,0 290,40 253,62"], [O, "222,80 253,62 284,98 230,111"], [A, "253,62 290,40 330,110 284,98"],
  [O, "230,111 284,98 262,142 228,132"], [Y, "228,132 262,142 252,172 212,172"], [Y, "284,98 330,110 330,160 262,142"],
  [A, "262,142 330,160 330,215 252,172"], [F, "212,172 252,172 330,215 330,280 190,195"],
  [O, "0,60 60,40 96,71 92,140 40,110 0,120"], [O, "60,40 60,0 112,0 104,44 96,71"], [F, "0,120 40,110 70,135 58,168 0,190"], [R, "0,150 40,140 58,168 10,200"],
  [Y, "58,168 70,135 112,165 104,192 66,206"], [F, "104,192 66,206 70,244 100,232"], [G, "20,246 66,166 66,206 48,230"], [Y, "10,250 48,230 66,206 70,244 52,300"],
  [R, "70,244 104,190 128,226 118,254"], [F, "70,244 118,254 114,286 74,298 58,290"], [O, "58,290 114,286 131,302 128,330 70,330"],
  [F, "146,240 178,205 172,250 146,246"], [O, "146,246 172,250 190,284 138,292"], [A, "178,205 250,243 226,276 190,284 172,250"],
  [F, "138,292 190,284 160,330 128,330 131,302"], [G, "160,330 190,284 226,276 204,330"], [R, "250,243 330,280 270,330 226,276"], [F, "226,276 262,312 240,330 204,330"],
];

const HEAD = "M151 76C153 70 156 66 156 60C156 52 157 46 162 39C168 32 175 27 186 26.5C197 26 205 31 208 37C211 42 211 47 215 50C221 56 225 66 226 76C227 80 225 83 221 83.5C217 84 215 84 212 84C206 89 202 90 197 90C188 90 182 85 175 84.5C172 83 170 83.5 166 83.5C158 83 154 77 151 76Z";
const headGlass = [
  ["#de1d17", "M140 20H235V95H140Z"],
  ["#b81a18", "M158 47C168 44 176 47 181 51L187 46C183 38 178 34 172 32L155 36Z"], ["#d41b17", "M172 32C180 35 185 40 187 46L192 46C191 37 187 31 181 25L168 26Z"], ["#c4191a", "M181 25C188 31 191 38 192 46L200 51L206 40L211 34L195 20Z"],
  ["#e01a18", "M148 77L154 64C160 61 164 60 168 61C164 66 158 70 150 73Z"], ["#ec6c3f", "M149 74C158 71 163 67 167 63L182 61C184 70 181 75 175 80C170 85 160 85 155 78Z"],
  ["#e31412", "M182 69C188 67 194 66 199 64C201 74 207 81 213 84L208 93L180 93L171 83C178 79 183 73 182 69Z"], ["#cb1819", "M199 64L203 55L211 50L217 48C224 56 229 70 229 86L212 85C206 80 201 74 199 64Z"], ["#d51a17", "M205 62C208 70 217 73 228 75L228 88L212 85C205 79 201 72 200 64Z"],
  ["#f04a2c", "M206 39L213 50L207 48Z"],
];

const BODY = "M158 66L220 62C225 72 224 80 228 86C234 95 236 104 235 114C234 130 231 145 227 156C222 172 211 187 197 198L184 206C176 209 170 210 165 215C158 218 157 222 154 227C148 234 146 238 142 243C136 247 131 246 126 248C123 236 124 228 121 216C117 204 115 192 117 180C118 170 121 160 127 150C134 136 142 122 150 113C156 104 152 90 154 78Z";
const bodyGlass = [
  ["#e63022", "M95 55H245V255H95Z"],
  ["#e2241c", "M148 70L151 84C153 91 157 91 161 90C167 88 170 86 173 83L200 60Z"], ["#c4181a", "M172 82L176 86C173 94 168 100 160 107L148 116L158 91Z"],
  ["#ec6134", "M175 85C185 84 192 90 202 90C207 90 210 88 212 86C218 94 224 98 225 105C222 110 213 114 200 115.5C185 116 172 110 165 102.5C169 98 173 92 175 85Z"],
  ["#c4181a", "M211 85L222 80L226 100L236 114C228 107 224 103 222 99Z"], ["#f5553a", "M221 80L230 84L240 108L234 109L226 98Z"],
  ["#ea3f27", "M187 115L199 116C201 125 200 140 199 153C188 154 178 152 170 149Z"], ["#e4221c", "M199 116C210 115 216 112 219 111C223 120 225 130 227 142C218 149 208 151 199 149Z"], ["#e2281c", "M219 111L225 104L240 114L232 150L227 142C225 130 223 120 219 111Z"],
  ["#d81c14", "M170 149C180 153 190 154 199 153L196 165C192 175 188 182 183 188L158 178Z"], ["#c4161a", "M199 149C210 151 220 147 227 142L236 150L200 206L183 188C190 178 196 164 199 149Z"],
  ["#c4161a", "M127 160L165 180L190 210L165 207L137 206C132 202 130 190 125 188C123 180 126 170 127 160Z"], ["#f01e18", "M112 158L127 162C123 178 124 188 124 199L112 199Z"],
  ["#ec4030", "M124 188C130 188 131 200 133 208C135 222 132 232 130 236C124 226 122 212 121 199Z"], ["#c4161a", "M133 206H153C151 216 147 222 142 225C138 222 134 214 133 206Z"], ["#e2241c", "M153 206L166 206L156 230L147 220C150 216 152 212 153 206Z"],
  ["#b8181a", "M130 236C133 226 134 216 133 208C135 216 138 222 142 225L141 250L124 252Z"],
];

const TAIL = "M125 222C122 245 116 262 115 280C114 292 116 297 120 298L124 297L131 302L137 295C142 280 146 260 147 232Z";
const tailGlass = [["#3d1b18", "M100 210H160V310H100Z"], ["#5e2424", "M118 235L128 244C124 265 122 282 130 302L112 300L110 270Z"], ["#a45547", "M116 240L125 236C120 258 117 275 119 299L108 296Z"], ["#a45547", "M143 236L150 230L141 300L133 296C139 280 142 262 143 236Z"]];

const WING = "M154 74L151 83C152 88 156 90.5 160 90C158 98 156 108 152 113C146 119 141 128 135 137C130 145 126 152 123 158C120 166 118 178 119 200C119 215 116 222 112 228C109 232 105 231 105 228C103 210 104 185 110 162L115 146C120 130 122 118 127 105C133 94 145 83 154 74Z";
const wingGlass = [["#8f3012", "M100 65H165V98L132 109L122 104Z"], ["#b5551f", "M122 104L132 109L165 96V113L147 117L118 123Z"], ["#7e3d2e", "M112 123L126 122L160 114L134 139C129 138 124 137 112 130Z"], ["#4f2014", "M108 128L120 133C124 137 129 138 136 138L126 162H104Z"], ["#9b5029", "M100 158H122L107 224L98 230Z"], ["#2a1712", "M121 160H130V235H105L107 222Z"]];
const wing = shape("wing", WING, wingGlass);

const eye = (id, cx, cy, rx, ry) => `<g class="fody__eye"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff"/><g clip-path="url(#v-${id})"><g class="fody__pupil"><ellipse cx="${cx}" cy="${cy}" rx="${rx * 0.78}" ry="${ry * 0.76}" fill="#17100c" stroke="none"/><circle cx="${cx + 1.2}" cy="${cy - 1.8}" r="1.5" fill="#fff" stroke="none"/></g></g></g>`;
const EL = [172.5, 55.5, 6.4, 6.6], ER = [205.5, 51, 4.3, 6];
const toes = ["M164 179C163 186 160 190 154 193", "M169 182C167 189 163 194 158 198", "M178 187C177 194 172 198 165 201", "M182.500 189C181 197 175 202 166 205"].join("");
const clips = Object.entries({ head: HEAD, body: BODY, tail: TAIL, wing: WING }).map(([k, d]) => `<clipPath id="v-${k}"><path d="${d}"/></clipPath>`).join("")
  + [["el", EL], ["er", ER]].map(([k, [x, y, a, b]]) => `<clipPath id="v-${k}"><ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}"/></clipPath>`).join("");

const bird = `        <g class="fody__bird">
          <g transform="translate(379 4) scale(-1 1)"><g id="aile-loin"></g></g>
          <g class="fody__tail">${shape("tail", TAIL, tailGlass)}</g>
          ${shape("body", BODY, bodyGlass)}
          <g class="fody__head">
            ${shape("head", HEAD, headGlass)}
            <g class="fody__face">
              <path fill="${LEAD}" d="M165 55C166 47 176 46 182 55L184 62C178 62 173 65 168 62ZM199 53L205 43C211 45 212 52 209 57L201 59Z"/>
              ${eye("el", ...EL)}${eye("er", ...ER)}
              <path class="fody__jaw" fill="#0d0d0d" d="M184 59L201 58C202 62 201 65 199 66C194 66 189 67 186 68C183 66 183 62 184 59Z"/>
              <path fill="#151516" d="M182 60C184 51 187 46 191 45.500C196 46 200 51 202 58C196 60 189 61 182 60Z"/><path fill="#303034" stroke="none" d="M187.500 57L190.500 49L195.500 56.500Z"/>
            </g>
          </g>
          <g class="fody__wing">${wing}</g>
          <g id="aile"></g>
        </g>
`;
const feet = `        <path d="${toes}" fill="none" stroke-width="6.500"/><path d="${toes}" fill="none" stroke="#f2dcdc" stroke-width="3.600" stroke-dasharray="4 1.300" stroke-linecap="butt"/>`;

export const oiseau = `<svg class="fody" id="fody" viewBox="-6 -2 342 334" aria-hidden="true" focusable="false">
      <defs>${clips}<clipPath id="v-rose"><circle cx="165" cy="165" r="153"/></clipPath></defs>
      <g stroke="${LEAD}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">
        <circle cx="165" cy="165" r="164" fill="${LEAD}" stroke="none"/><circle cx="165" cy="165" r="160.500" fill="#fff" stroke="none"/><circle cx="165" cy="165" r="155.500" fill="${LEAD}" stroke="none"/>
        <g clip-path="url(#v-rose)" stroke-width="2.600">${glass(WINDOW)}</g>
        <g stroke-width="2">${draw([[G, "M66 84C62 56 82 28 114 17C115 42 98 72 66 84Z"], [G, "M72 112C72 94 82 85 98 82C98 97 88 108 72 112Z"], [G, "M64 97C50 92 43 80 43 66C57 71 65 82 64 97Z"]])}<path d="M82 128C70 112 64 98 60 62M66 84C80 62 94 40 114 17M72 112L98 82" fill="none"/></g>
${bird}        <path fill="#549a35" d="M8 85L322 273V288L8 100Z" stroke-width="3.200"/><path fill="#2f7430" d="M8 94L322 282V288L8 100Z"/><path fill="none" stroke-width="2" d="M50 110L46 123M112 147L107 160M143 166L139 179M232 219L228 232M290 254L286 267"/>
${feet}
      </g>
    </svg>`.replace(/(\.\d)00\b/g, "$1");

/* Feuille de bambou couchée vers la droite, tige à l'origine : 100 de long. */
const LEAF = "M0 0C16 -15 52 -20 100 -2C62 13 20 14 0 0Z";
export const leaf = (x, y, angle, size, fill, line = "") =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})"><path fill="${fill}" d="${LEAF}"/>${line && `<path fill="none" d="M4 0C34 -5 66 -5 96 -2"/>`}</g>`;

/* Page Annonces : le même fody, sans médaillon, sur une branche qui sort de l'écran.
   La branche garde la pente du logo. */
const slope = (x) => 85 + 0.5987 * (x - 8);
const joints = [50, 112, 232, 300, 372, 440, 512].map((x) => `M${x} ${slope(x).toFixed(1)}l-4 13`).join("");
export const perchoir = `<svg class="perchoir" data-perchoir viewBox="0 0 420 345" aria-hidden="true" focusable="false">
      <defs>${clips}</defs>
      <g stroke="${LEAD}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">
        <g stroke-width="2">${leaf(14, 92, -118, 0.78, "#3a7d32", 1)}${leaf(10, 92, -164, 0.62, "#549a35", 1)}${leaf(302, 262, -52, 0.86, "#3a7d32", 1)}${leaf(306, 264, -14, 0.7, "#549a35", 1)}${leaf(376, 312, 98, 0.8, "#3a7d32", 1)}</g>
        <g class="pancarte" data-pancarte><path d="M20 98L8 172M78 132L88 172" fill="none" stroke-width="2.400"/>
          <rect class="pancarte__face" x="-10" y="170" width="116" height="50" rx="7" stroke-width="3.200"/><rect x="-4.500" y="175.500" width="105" height="39" rx="3.500" fill="none" stroke="#fff" stroke-width="1.200" opacity="0.7"/>
          <circle cx="8" cy="173" r="2.600" fill="#f2dcdc"/><circle cx="88" cy="173" r="2.600" fill="#f2dcdc"/>
          <text class="pancarte__text" x="48" y="204" text-anchor="middle" stroke="none" data-pancarte-text>8h à 18h</text></g>
${bird.replace(/<g transform="translate\(379 4\)[^\n]*\n/, "\n").replace('<g id="aile"></g>', "")}
        <path fill="#549a35" d="M4 82.600L620 ${slope(620).toFixed(1)}v15L4 97.600Z" stroke-width="3.200"/><path fill="#2f7430" d="M4 91.600L620 ${(slope(620) + 9).toFixed(1)}v6L4 97.600Z"/><path fill="none" stroke-width="2" d="${joints}"/>
${feet}
      </g>
    </svg>`.replace(/(\.\d)00\b/g, "$1");

/* Ombre de feuillage : des rameaux pendants, floutés par la feuille de style. */
const twig = (x, y, angle, size) => `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})"><path d="M0 0C120 14 240 10 380 40" fill="none" stroke="currentColor" stroke-width="5"/>${
  [[70, 8, 38, 1.1], [90, 9, -30, 0.95], [160, 12, 30, 1.3], [185, 12, -36, 1.1], [250, 15, 42, 1.25], [275, 18, -22, 1.2], [340, 31, 34, 1.2], [350, 33, -14, 1.1], [380, 40, 12, 1.3]].map((l) => leaf(...l, "currentColor")).join("")}</g>`;
export const feuillage = `<svg viewBox="0 0 1400 800" preserveAspectRatio="xMaxYMin slice" aria-hidden="true" focusable="false">${
  twig(1390, 20, 158, 1.5)}${twig(1410, 250, 172, 1.25)}${twig(1180, -30, 128, 1.35)}${twig(760, -60, 110, 1.2)}${twig(1420, 560, 190, 1.1)}</svg>`;

/* Chaume vertical : un motif d'entrenœuds, répété sur toute la hauteur. */
export const chaume = `<svg aria-hidden="true" focusable="false"><defs><pattern id="chaume" width="100%" height="168" patternUnits="userSpaceOnUse">
        <rect width="100%" height="168" fill="#549a35"/><rect x="62%" width="38%" height="168" fill="#2f7430"/><rect y="0" width="100%" height="2.500" fill="${LEAD}"/><rect y="5" width="100%" height="1.500" fill="${LEAD}" opacity="0.5"/>
      </pattern></defs><rect width="100%" height="100%" fill="url(#chaume)"/></svg>`;

export const feuille = `<svg class="news__leaf" viewBox="0 -34 100 68" aria-hidden="true" focusable="false"><g stroke="${LEAD}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${leaf(0, 0, -22, 0.98, "#3a7d32", 1)}${leaf(0, 2, 16, 0.72, "#549a35", 1)}</g></svg>`;
