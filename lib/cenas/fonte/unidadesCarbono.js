/* Começa parada no primeiro passo, sem fauna, sem torre e sem oscilar a câmera; os botões de etapa e a régua ficam na página. */
FAUNA = false; playing = false; phase = 0.45;
/* ---------- carbono, CO2 e CO2 equivalente: as unidades ----------
   As três unidades em que o carbono aparece, em cinco etapas: o carbono guardado (t C), o CO2 que ele forma (t CO2), os outros
   gases de efeito estufa, o CO2 equivalente (t CO2e) e a conversão de uma unidade para a outra.
   Massas atômicas arredondadas (C 12, O 16), de onde sai a razão 44/12 entre a massa do CO2 e a do carbono: IPCC (2006),
   Guidelines for National Greenhouse Gas Inventories, vol. 4, cap. 2, que usa esse fator para converter carbono em CO2.
   Fontes de metano (fermentação entérica, dejetos, resíduos) e de óxido nitroso (solos manejados, dejetos): IPCC (2006),
   vol. 4, cap. 10 e 11, e vol. 5.
   Potencial de aquecimento global em 100 anos (GWP100), 27 para o metano de origem não fóssil e 273 para o óxido nitroso:
   IPCC (2021), AR6, Grupo de Trabalho I, cap. 7, tabela 7.15. É a métrica dos dados de emissões da plataforma. Os valores
   anteriores, 28 e 265: IPCC (2013), AR5, Grupo de Trabalho I, cap. 8, tabela 8.7 (sem retroalimentação clima-carbono).
   Ilustração: posição dos átomos na paisagem, tamanho e movimento das moléculas sem escala. As áreas dos quadrados são
   proporcionais às massas. O valor da régua é escolhido pelo leitor, sem relação com uma área medida. Textos provisórios,
   a revisar. */
var CFICA = '#3f9a3a', CCO2 = '#5f7f8d', CCH4 = '#c28a2c', CN2O = '#6f7fb8', OXI = '#e3e9ec', HID = '#ffffff', NIT = '#aab4dd';
var F_CO2 = 44 / 12, GWP_CH4 = 27, GWP_N2O = 273;
var US = [
  { nome: tr('Carbono (C)', 'Carbon (C)'), tit: tr('O carbono que fica guardado', 'The carbon that stays stored'), atomos: 1,
    txt: tr('O carbono (C) é o elemento que forma a madeira, as raízes, as folhas e a matéria orgânica do solo. O estoque de carbono conta apenas a massa desses átomos, em toneladas de carbono (t C), quase sempre por hectare (t C/ha). Em artigos científicos a mesma unidade aparece como Mg C, pois 1 megagrama é 1 tonelada.',
      'Carbon (C) is the element that makes up wood, roots, leaves and the organic matter of the soil. A carbon stock counts only the mass of those atoms, in tonnes of carbon (t C), nearly always per hectare (t C/ha). Scientific papers write the same unit as Mg C, since 1 megagram is 1 tonne.') },
  { nome: 'CO₂', tit: tr('Do carbono ao CO₂', 'From carbon to CO₂'), sobe: 1,
    txt: tr('Quando a vegetação queima, ou quando a madeira, as folhas e a matéria orgânica do solo se decompõem, cada átomo de carbono se liga a dois de oxigênio e vai para o ar como dióxido de carbono (CO₂). O oxigênio vem do ar e aumenta a massa, que passa de 12 para 44. Por isso 1 t de carbono corresponde a 3,67 t de CO₂, e a fotossíntese faz o caminho inverso.',
      'When vegetation burns, or when wood, leaves and soil organic matter decay, each carbon atom bonds with two of oxygen and goes into the air as carbon dioxide (CO₂). The oxygen comes from the air and adds mass, which goes from 12 to 44. So 1 t of carbon corresponds to 3.67 t of CO₂, and photosynthesis runs the path in reverse.'),
    fonte: tr('Fator 44/12: IPCC (2006)', 'Factor 44/12: IPCC (2006)') },
  { nome: tr('Outros gases', 'Other gases'), tit: tr('Outros gases de efeito estufa', 'Other greenhouse gases'), gases: 1,
    txt: tr('Outros gases também aquecem o planeta. O metano (CH₄) sai da digestão do rebanho, do esterco e do lixo, e o óxido nitroso (N₂O) sai do solo adubado e do esterco. Cada gás retém uma quantidade diferente de calor e dura um tempo diferente na atmosfera.',
      'Other gases also warm the planet. Methane (CH₄) comes from livestock digestion, manure and waste, and nitrous oxide (N₂O) comes from fertilised soil and manure. Each gas traps a different amount of heat and lasts a different time in the atmosphere.'),
    fonte: tr('Fonte: IPCC (2006)', 'Source: IPCC (2006)') },
  { nome: tr('CO₂ equivalente', 'CO₂ equivalent'), tit: tr('Tudo na mesma medida', 'Everything on the same scale'), gases: 1, equiv: 1,
    txt: tr('Para somar gases diferentes, cada um é convertido na quantidade de CO₂ que aqueceria o planeta do mesmo tanto em 100 anos. Essa medida é o CO₂ equivalente (CO₂e). Uma tonelada de metano do rebanho vale 27 t de CO₂e, e uma de óxido nitroso vale 273 t de CO₂e. Relatórios mais antigos usam 28 e 265.',
      'To add up different gases, each one is converted into the amount of CO₂ that would warm the planet as much over 100 years. That measure is the CO₂ equivalent (CO₂e). One tonne of methane from livestock is worth 27 t of CO₂e, and one of nitrous oxide is worth 273 t of CO₂e. Older reports use 28 and 265.'),
    fonte: tr('Fonte: IPCC (2021); valores antigos, IPCC (2013)', 'Source: IPCC (2021); older values, IPCC (2013)') },
  { nome: tr('Converter', 'Convert'), tit: tr('De uma unidade para a outra', 'From one unit to the other'), conv: 1,
    txt: tr('Estoques costumam vir em toneladas de carbono, e emissões e remoções em toneladas de CO₂ ou de CO₂e. Para comparar, multiplica-se o carbono por 3,67 ou divide-se o CO₂ por 3,67. Trocar uma unidade pela outra sem converter muda o resultado em quase quatro vezes.',
      'Stocks usually come in tonnes of carbon, and emissions and removals in tonnes of CO₂ or CO₂e. To compare them, carbon is multiplied by 3.67 or CO₂ is divided by 3.67. Swapping one unit for the other without converting changes the result almost fourfold.') }
];
var ue = 0, clk = 0, rel = 0, cha = 1, tC = 50, tMostra = 50;
var VC = { rotulo: tr('Carbono (t C)', 'Carbon (t C)'), min: 10, max: 200, passo: 10, predefinidos: [] };
function uniSelect(i) { ue = i; clk = 0; cha = reduce ? 1 : 0; }
function uniDefinir(v) {
  if (!isFinite(v)) return;
  var n = clamp(Math.round(v / VC.passo) * VC.passo, VC.min, VC.max);
  if (n === tC && US[ue].conv) return;
  tC = n;
  if (!US[ue].conv) uniSelect(US.length - 1);
}
function uniUpdate(dt) {
  T += dt; clk += dt; rel += dt; cha = Math.min(1, cha + dt * 3);
  tMostra = reduce ? tC : tMostra + (tC - tMostra) * Math.min(1, dt * 6);
}
/* tempo da etapa; com movimento reduzido, tudo já aparece no estado final */
function tempo() { return reduce ? 99 : clk; }

/* ---------- átomos e moléculas ---------- */
function atomo(x, y, r, cor, letra, clara) {
  ctx.fillStyle = cor; ctx.strokeStyle = 'rgba(22,34,42,0.8)'; ctx.lineWidth = Math.max(0.8, r * 0.13);
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke();
  if (letra && r >= 5.5) {
    ctx.font = '700 ' + r * 1.1 + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = clara ? '#ffffff' : '#16222a'; ctx.fillText(letra, x, y + r * 0.07);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }
}
/* liga: de 0 a 1, quanto os oxigênios já chegaram ao carbono (só no CO2) */
function molecula(tipo, x, y, r, liga) {
  var ga = ctx.globalAlpha, d, k;
  if (tipo === 'c') atomo(x, y, r, CFICA, 'C', true);
  else if (tipo === 'co2') {
    if (liga === undefined) liga = 1;
    d = r * (1.62 + (1 - liga) * 2.4);
    ctx.globalAlpha = ga * clamp(liga * 1.6);
    atomo(x - d, y, r * 0.92, OXI, 'O'); atomo(x + d, y, r * 0.92, OXI, 'O');
    ctx.globalAlpha = ga; atomo(x, y, r, CFICA, 'C', true);
  } else if (tipo === 'ch4') {
    for (k = 0; k < 4; k++) atomo(x + Math.cos(TAU * (k + 0.5) / 4) * r * 1.3, y + Math.sin(TAU * (k + 0.5) / 4) * r * 1.3, r * 0.6, HID, 'H');
    atomo(x, y, r, CFICA, 'C', true);
  } else {
    atomo(x - r * 1.7, y, r * 0.95, NIT, 'N'); atomo(x + r * 1.7, y, r * 0.92, OXI, 'O'); atomo(x, y, r * 0.95, NIT, 'N');
  }
}

/* ---------- na paisagem: o carbono guardado, o CO2 que sobe e os gases no ar ---------- */
var ARVS = SP.filter(function (s) { return s.kind === 'tree'; });
var GUARDADO = (function () {
  var r = mulberry32(1244), out = [], k, x;
  ARVS.forEach(function (s) {
    var gy = groundY(s.x);
    out.push([s.x, gy - 20], [s.x - 11, gy - 46], [s.x + 13, gy - 52], [s.x - 16, gy + 14], [s.x + 15, gy + 22]);
  });
  for (k = 0; k < 20; k++) { x = 30 + k * 46 + r() * 20; out.push([x, groundY(x) + 8 + r() * (soilD(x) - 14)]); }
  return out;
})();
var SOBE = [];
ARVS.concat(ARVS).forEach(function (s, k) { SOBE.push({ x: s.x, f: k * 0.137 + (k % 2) * 0.31 }); });
/* o solo também perde carbono: parte do CO2 nasce abaixo da superfície, entre as árvores */
[215, 400, 545, 690, 850].forEach(function (x, k) { SOBE.push({ x: x, f: 0.05 + k * 0.19, solo: 1 }); });
var NOAR = (function () {
  var r = mulberry32(905), tipos = ['co2', 'ch4', 'n2o'], out = [], k;
  for (k = 0; k < 9; k++) out.push({ tipo: tipos[k % 3], x: 60 + (k % 5) * 128 + r() * 30, y: 96 + Math.floor(k / 5) * 74 + r() * 26, f: r() * TAU });
  return out;
})();
function drawGuardado() {
  var a = clamp(cha), i, fs = Math.max(8, 3.8 * W / cssW);
  ctx.save();
  ctx.fillStyle = 'rgba(24,18,14,' + 0.36 * a + ')'; ctx.fillRect(-120, -20, W + 240, H + 40);
  ctx.globalAlpha = a;
  for (i = 0; i < GUARDADO.length; i++) atomo(GUARDADO[i][0], GUARDADO[i][1], fs, CFICA, 'C', true);
  ctx.restore();
}
function drawSobe() {
  var r = Math.max(9.5, 4.2 * W / cssW);
  ctx.save();
  SOBE.forEach(function (p, k) {
    var u = (rel * 0.07 + p.f) % 1, gy = groundY(p.x), y, liga;
    /* do solo, o átomo sobe devagar até a superfície e só encontra o oxigênio no ar */
    if (p.solo) { y = u < 0.3 ? lerp(gy + 36, gy - 6, u / 0.3) : lerp(gy - 6, 78, (u - 0.3) / 0.7); liga = smooth(0.32, 0.55, u); }
    else { y = lerp(gy - 44, 78, u); liga = smooth(0.22, 0.5, u); }
    ctx.globalAlpha = smooth(0, 0.06, u) * (1 - smooth(0.86, 1, u));
    molecula('co2', p.x + (p.solo ? 14 * Math.sin(Math.max(0, u - 0.3) * 7 + k) : 20 * Math.sin(u * 5 + k)), y, r, liga);
  });
  ctx.restore();
}
function drawNoAr() {
  var r = Math.max(9.5, 4.2 * W / cssW);
  ctx.save(); ctx.globalAlpha = clamp(cha);
  NOAR.forEach(function (m) { molecula(m.tipo, m.x + 12 * Math.sin(rel * 0.3 + m.f), m.y + 7 * Math.sin(rel * 0.42 + m.f * 2), r); });
  ctx.restore();
}

/* ---------- rótulos ---------- */
function rotulo(s, tx, ty, ax, ay, fs) {
  var a = clamp(cha);
  if (a < 0.02) return;
  ctx.save(); ctx.globalAlpha = a; ctx.font = '600 ' + fs + 'px ' + FONT;
  var w = ctx.measureText(s).width + fs * 0.9, px = Math.max(8, Math.min(W - 8 - w, tx - w / 2));
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(clamp(ax, px + 6, px + w - 6), ty + fs * 0.5); ctx.lineTo(ax, ay); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)'; rrect(px, ty - fs * 1.0, w, fs * 1.5, fs * 0.35); ctx.fill();
  ctx.fillStyle = '#16222a'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(s, px + fs * 0.45, ty + fs * 0.05);
  ctx.restore();
}
function drawRotulos() {
  if (!US[ue].atomos) return;
  var fs = Math.max(12.5, 5.6 * W / cssW), a = ARVS[0], b = ARVS[ARVS.length - 1];
  rotulo(tr('madeira e folhas', 'wood and leaves'), a.x + 150, 150, a.x + 13, groundY(a.x) - 58, fs);
  rotulo(tr('raízes', 'roots'), b.x - 90, 262, b.x - 16, groundY(b.x) + 8, fs);
  rotulo(tr('matéria orgânica do solo', 'soil organic matter'), 800, 296, GUARDADO[GUARDADO.length - 3][0], GUARDADO[GUARDADO.length - 3][1] - 7, fs);
}

/* ---------- painel do canto direito ---------- */
function caixaPainel(x0, pw, ph) {
  var px = W - x0 - pw, py = x0;
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; rrect(px, py, pw, ph, 8); ctx.fill();
  return [px, py];
}
function cabecalho(s, px, py, pad, fs) { ctx.font = '500 ' + fs * 0.8 + 'px ' + FONT; ctx.fillStyle = '#4a5258'; ctx.fillText(s, px + pad, py + pad + fs * 0.7); }
function seta(x0, x1, y, fs) {
  ctx.strokeStyle = '#16222a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y);
  ctx.moveTo(x1 - fs * 0.45, y - fs * 0.35); ctx.lineTo(x1, y); ctx.lineTo(x1 - fs * 0.45, y + fs * 0.35); ctx.stroke();
}
function drawPainelAtomo(x0, fs) {
  var pad = fs * 0.75, pw = pad * 2 + fs * 13.5, ph = pad * 2 + fs * 8.6, o = caixaPainel(x0, pw, ph), px = o[0], py = o[1];
  cabecalho(tr('o elemento', 'the element'), px, py, pad, fs);
  var cy = py + pad + fs * 3.4, tx = px + pad + fs * 5;
  atomo(px + pad + fs * 2.1, cy, fs * 1.9, CFICA, 'C', true);
  ctx.font = '700 ' + fs + 'px ' + FONT; ctx.fillStyle = '#16222a'; ctx.fillText(tr('carbono', 'carbon'), tx, cy - fs * 0.5);
  ctx.font = '500 ' + fs * 0.85 + 'px ' + FONT; ctx.fillStyle = '#4a5258'; ctx.fillText(tr('massa atômica 12', 'atomic mass 12'), tx, cy + fs * 0.75);
  var y = py + pad + fs * 6.9;
  ctx.font = '600 ' + fs * 0.9 + 'px ' + FONT; ctx.fillStyle = '#16222a'; ctx.fillText(tr('estoque em t C ou t C/ha', 'stock in t C or t C/ha'), px + pad, y);
  ctx.font = '500 ' + fs * 0.85 + 'px ' + FONT; ctx.fillStyle = '#4a5258'; ctx.fillText('1 Mg C = 1 t C', px + pad, y + fs * 1.3);
}
/* 12 + 16 + 16 = 44, e os quadrados de 1 t de C e de 3,67 t de CO2 */
function drawPainelCO2(x0, fs) {
  var pad = fs * 0.75, r = fs * 0.85, t = tempo(), i;
  var l1 = fs * 2.6, l2 = l1 * Math.sqrt(F_CO2), gap = fs * 4.4;
  var pw = pad * 2 + fs * 13.8, ph = pad * 2 + fs * 1.4 + r * 2 + fs * 2 + l2 + fs * 1.9, o = caixaPainel(x0, pw, ph), px = o[0], py = o[1];
  cabecalho(tr('do carbono ao CO₂', 'from carbon to CO₂'), px, py, pad, fs);
  var cy = py + pad + fs * 1.4 + r, bx = px + pad, xs = [fs * 1, fs * 3.9, fs * 6.8, fs * 11.1], ms = ['12', '16', '16', '44'], ops = ['+', '+', '='];
  atomo(bx + xs[0], cy, r, CFICA, 'C', true); atomo(bx + xs[1], cy, r * 0.92, OXI, 'O'); atomo(bx + xs[2], cy, r * 0.92, OXI, 'O');
  molecula('co2', bx + xs[3], cy, r);
  ctx.textAlign = 'center';
  ctx.font = '700 ' + fs + 'px ' + FONT; ctx.fillStyle = '#16222a';
  for (i = 0; i < 3; i++) ctx.fillText(ops[i], bx + (i < 2 ? (xs[i] + xs[i + 1]) / 2 : fs * 8.35), cy + fs * 0.35);
  ctx.font = '600 ' + fs * 0.85 + 'px ' + FONT; ctx.fillStyle = '#4a5258';
  for (i = 0; i < 4; i++) ctx.fillText(ms[i], bx + xs[i], cy + r + fs * 1.15);
  ctx.textAlign = 'left';
  var yb = cy + r + fs * 2 + l2, a1 = smooth(0.2, 0.7, t), a2 = smooth(1.1, 1.7, t), ga = ctx.globalAlpha, x2 = bx + l1 + gap;
  ctx.globalAlpha = ga * a1; ctx.fillStyle = CFICA; rrect(bx, yb - l1, l1, l1, fs * 0.2); ctx.fill();
  ctx.font = '600 ' + fs * 0.85 + 'px ' + FONT; ctx.fillStyle = '#16222a'; ctx.fillText(tr('1 t de C', '1 t of C'), bx, yb + fs * 1.2);
  ctx.globalAlpha = ga * a2;
  ctx.font = '700 ' + fs * 0.85 + 'px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('× 44/12', bx + l1 + gap / 2, yb - fs * 1.5); ctx.textAlign = 'left';
  seta(bx + l1 + fs * 0.5, x2 - fs * 0.5, yb - fs * 0.7, fs);
  ctx.fillStyle = CCO2; rrect(x2, yb - l2, l2, l2, fs * 0.2); ctx.fill();
  ctx.font = '600 ' + fs * 0.85 + 'px ' + FONT; ctx.fillStyle = '#16222a'; ctx.fillText(num(3.67, 2) + tr(' t de CO₂', ' t of CO₂'), x2, yb + fs * 1.2);
  ctx.globalAlpha = ga;
}
var GASES = [
  { tipo: 'co2', nome: 'CO₂', cor: CCO2, gwp: 1, de: tr('queima e decomposição', 'burning and decay') },
  { tipo: 'ch4', nome: 'CH₄', cor: CCH4, gwp: GWP_CH4, de: tr('rebanho, esterco e lixo', 'livestock, manure, waste') },
  { tipo: 'n2o', nome: 'N₂O', cor: CN2O, gwp: GWP_N2O, de: tr('solo adubado e esterco', 'fertilised soil and manure') }
];
function drawPainelGases(x0, fs) {
  var pad = fs * 0.75, rh = fs * 2.9, pw = pad * 2 + fs * 14.2, ph = pad * 2 + fs * 1.3 + rh * 3, o = caixaPainel(x0, pw, ph), px = o[0], py = o[1], t = tempo();
  cabecalho(tr('gases de efeito estufa', 'greenhouse gases'), px, py, pad, fs);
  var ga = ctx.globalAlpha;
  GASES.forEach(function (g, k) {
    var cy = py + pad + fs * 1.3 + rh * (k + 0.5), tx = px + pad + fs * 4.6;
    ctx.globalAlpha = ga * smooth(0.1 + k * 0.5, 0.5 + k * 0.5, t);
    molecula(g.tipo, px + pad + fs * 2.1, cy, fs * 0.62);
    ctx.font = '700 ' + fs + 'px ' + FONT; ctx.fillStyle = '#16222a'; ctx.fillText(g.nome, tx, cy - fs * 0.15);
    ctx.font = '500 ' + fs * 0.8 + 'px ' + FONT; ctx.fillStyle = '#4a5258'; ctx.fillText(g.de, tx, cy + fs * 0.95);
  });
  ctx.globalAlpha = ga;
}
/* uma tonelada de cada gás em CO2 equivalente: quadrados de área 1, 27 e 273 */
function drawPainelEquiv(x0, fs) {
  var pad = fs * 0.75, S = fs * 6.6, t = tempo(), lados = GASES.map(function (g) { return S * Math.sqrt(g.gwp / GWP_N2O); });
  var pw = pad * 2 + fs * 14.2, ph = pad * 2 + fs * 1.4 + S + fs * 5.4, o = caixaPainel(x0, pw, ph), px = o[0], py = o[1];
  cabecalho(tr('1 t de cada gás em CO₂e', '1 t of each gas in CO₂e'), px, py, pad, fs);
  var yb = py + pad + fs * 1.4 + S, x = px + pad, ga = ctx.globalAlpha;
  GASES.forEach(function (g, k) {
    var a = smooth(0.2 + k * 0.9, 0.7 + k * 0.9, t), l = Math.max(lados[k], fs * 0.4), ly = yb + fs * 1.5 + k * fs * 1.3;
    ctx.globalAlpha = ga * a;
    ctx.fillStyle = g.cor; rrect(x, yb - l, l, l, Math.min(fs * 0.2, l * 0.2)); ctx.fill();
    x += l + fs * 1.4;
    ctx.fillStyle = g.cor; rrect(px + pad, ly - fs * 0.68, fs * 0.75, fs * 0.75, fs * 0.15); ctx.fill();
    ctx.font = '600 ' + fs * 0.85 + 'px ' + FONT; ctx.fillStyle = '#16222a';
    ctx.fillText('1 t ' + g.nome + ' = ' + g.gwp + ' t CO₂e', px + pad + fs * 1.1, ly);
  });
  ctx.globalAlpha = ga;
}
/* barras na mesma escala: o carbono escolhido na régua e o CO2 correspondente */
function drawPainelConv(x0, fs) {
  var pad = fs * 0.75, bw = fs * 13.5, pw = pad * 2 + bw, ph = pad * 2 + fs * 10.6, o = caixaPainel(x0, pw, ph), px = o[0], py = o[1];
  var esc = bw / (VC.max * F_CO2), bx = px + pad, y = py + pad + fs * 2.5, co2 = Math.round(tC * F_CO2), bh = fs * 0.95;
  cabecalho(tr('a mesma quantidade', 'the same amount'), px, py, pad, fs);
  ctx.font = '700 ' + fs * 1.05 + 'px ' + FONT; ctx.fillStyle = '#16222a'; ctx.fillText(tC + ' t C', bx, y);
  ctx.fillStyle = CFICA; rrect(bx, y + fs * 0.4, Math.max(fs * 0.4, tMostra * esc), bh, fs * 0.2); ctx.fill();
  y += fs * 3.1;
  ctx.font = '600 ' + fs * 0.8 + 'px ' + FONT; ctx.fillStyle = '#4a5258'; ctx.fillText('× ' + num(3.67, 2), bx, y - fs * 0.15);
  y += fs * 1.3;
  ctx.font = '700 ' + fs * 1.05 + 'px ' + FONT; ctx.fillStyle = '#16222a'; ctx.fillText(co2 + ' t CO₂', bx, y);
  ctx.fillStyle = CCO2; rrect(bx, y + fs * 0.4, Math.max(fs * 0.4, tMostra * F_CO2 * esc), bh, fs * 0.2); ctx.fill();
  y += fs * 3;
  ctx.font = '600 ' + fs * 0.9 + 'px ' + FONT; ctx.fillStyle = '#16222a'; ctx.fillText('= ' + co2 + ' t CO₂e', bx, y);
}
function wrapLines(s, maxW) {
  var w = s.split(' '), lines = [], cur = '', t, i;
  for (i = 0; i < w.length; i++) { t = cur ? cur + ' ' + w[i] : w[i]; if (cur && ctx.measureText(t).width > maxW) { lines.push(cur); cur = w[i]; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}
function drawUniHUD() {
  var x0 = Math.max(12, 10 * W / cssW), m = US[ue], fs, pad, y, i, s;
  ctx.save(); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  fs = Math.max(15, 7 * W / cssW); pad = fs * 0.6;
  ctx.font = '700 ' + fs + 'px ' + FONT; s = tr('Carbono, CO₂ e CO₂ equivalente', 'Carbon, CO₂ and CO₂ equivalent');
  ctx.fillStyle = 'rgba(255,255,255,0.72)'; rrect(x0, x0, ctx.measureText(s).width + pad * 2, fs * 1.9, fs * 0.4); ctx.fill();
  ctx.fillStyle = '#16222a'; ctx.fillText(s, x0 + pad, x0 + fs * 1.27);
  var fp = Math.max(12.5, 5.6 * W / cssW);
  ctx.globalAlpha = 0.4 + 0.6 * cha;
  if (m.atomos) drawPainelAtomo(x0, fp); else if (m.sobe) drawPainelCO2(x0, fp); else if (m.equiv) drawPainelEquiv(x0, fp); else if (m.gases) drawPainelGases(x0, fp); else drawPainelConv(x0, fp);
  ctx.globalAlpha = 1;
  fs = Math.max(12.5, 5.8 * W / cssW); pad = fs * 0.8;
  var cwid = Math.min(W - 2 * x0, fs * 46), lh2 = fs * 1.38, lines;
  ctx.font = '500 ' + fs + 'px ' + FONT; lines = wrapLines(m.txt, cwid - pad * 2);
  var ch = pad * 1.7 + fs * 1.5 + lines.length * lh2 + (m.fonte ? fs * 1.4 : 0), cyy = H - x0 - ch;
  ctx.globalAlpha = 0.4 + 0.6 * cha;
  ctx.fillStyle = 'rgba(24,18,14,0.84)'; rrect(x0, cyy, cwid, ch, fs * 0.5); ctx.fill();
  y = cyy + pad + fs * 0.95;
  ctx.font = '700 ' + fs * 1.1 + 'px ' + FONT; ctx.fillStyle = '#fbf3e2'; ctx.fillText(m.tit, x0 + pad, y);
  y += fs * 0.55; ctx.font = '500 ' + fs + 'px ' + FONT; ctx.fillStyle = '#f1e8d4';
  for (i = 0; i < lines.length; i++) { y += lh2; ctx.fillText(lines[i], x0 + pad, y); }
  if (m.fonte) { ctx.font = '500 ' + fs * 0.8 + 'px ' + FONT; ctx.fillStyle = '#c9bfa8'; ctx.fillText(m.fonte, x0 + pad, y + fs * 1.4); }
  ctx.restore();
}
uniSelect(0);
var cena = {
  semTempo: true,
  semPan: true,
  torre: false,
  primeiroPlano: function () {
    var m = US[ue];
    if (m.atomos) drawGuardado(); else if (m.sobe) drawSobe(); else if (m.gases) drawNoAr();
  },
  substituirInterface: function () { drawRotulos(); drawUniHUD(); },
  ajustarEstado: function () { st.rainI = 0; st.cloud = Math.min(st.cloud, 0.15); },
  atualizar: uniUpdate,
  etapas: US.map(function (m) { return { nome: m.nome, cor: null }; }),
  selecionarEtapa: function (i) { uniSelect(i); },
  etapaAtual: function () { return ue; },
  textoEtapa: function () { return US[ue].tit + '. ' + US[ue].txt; },
  valor: VC,
  definirValor: uniDefinir,
  valorAtual: function () { return tC; },
  textoValor: function () { return String(tC); },
  descricaoValor: function () { var c = Math.round(tC * F_CO2); return tr(tC + ' toneladas de carbono, ' + c + ' toneladas de CO₂', tC + ' tonnes of carbon, ' + c + ' tonnes of CO₂'); }
};
