// 15-Scalping : la même méthode (réseau de neurones + algorithme génétique du prof) appliquée au
// SCALPING sur des minutes réelles du Bitcoin (archives publiques Binance), testée honnêtement
// semaine par semaine. Question centrale : le gain AVANT frais survit-il aux VRAIS frais ?
// Le POINT MORT (frais qui annulent tout le gain) est comparé aux frais réels.
// Pas un conseil financier.

const MOIS = ['2025-11', '2025-12', '2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06',
  '2026-07', '2026-08', '2026-09', '2026-10'];
// frais réels indicatifs par ordre (Binance, comptant)
const FRAIS_REELS = [
  ['Taker standard (ordre au marché)', 0.001],
  ['Maker standard (ordre limite)', 0.001],
  ['Avec réduction BNB', 0.00075],
  ['Gros volumes (VIP, maker)', 0.0002],
];
const COULEURS_REF = {
  acheterGarder: [255, 255, 255],
  garderPendantHausse: [62, 220, 120],
  suiviTendance: [255, 160, 60],
  retourMoyenne: [190, 120, 255],
};

let fichiers = {};
let serie = null;
let labo = null;
let refs = null;
let panneau;
let enPause = false;
// filtre 'hausse' : le robot n'est branché que pendant les tendances haussières, en achat seul
let reglages = { debut: 9, nbMois: 3, cout: 0.0002, population: 20, generations: 10, vitesse: 1, filtre: 'hausse' };
let infoVerdict;

function preload() {
  // seulement les mois utilisés au départ (chaque mois pèse ~3 Mo)
  for (let k = reglages.debut; k < reglages.debut + reglages.nbMois; k++) {
    fichiers[MOIS[k]] = loadStrings(`donnees/btc-1m-${MOIS[k]}.csv`);
  }
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  describe('Laboratoire de scalping : un réseau de neurones testé semaine par semaine sur des minutes réelles.');
  creerPanneau();
  construireSerie();
  lancer();
}

function construireSerie() {
  let liste = [];
  for (let k = reglages.debut; k < reglages.debut + reglages.nbMois; k++) {
    liste.push(fichiers[MOIS[k]]);
  }
  serie = new SerieMinutes(liste);
}

// charge les mois manquants (asynchrone), puis relance
function changerPeriode() {
  let manquants = [];
  for (let k = reglages.debut; k < min(MOIS.length, reglages.debut + reglages.nbMois); k++) {
    if (!fichiers[MOIS[k]]) {
      manquants.push(MOIS[k]);
    }
  }
  if (manquants.length === 0) {
    construireSerie();
    lancer();
    return;
  }
  let restants = manquants.length;
  enPause = true;
  manquants.forEach((m) => {
    loadStrings(`donnees/btc-1m-${m}.csv`, (lignes) => {
      fichiers[m] = lignes;
      restants--;
      if (restants === 0) {
        construireSerie();
        lancer();
      }
    });
  });
}

function lancer() {
  labo = new LaboScalping(serie, {
    couches: [8],
    activation: 'tanh',
    population: reglages.population,
    generations: reglages.generations,
    tauxMutation: 0.1,
    ecartMutation: 0.2,
    longSeul: reglages.filtre === 'hausse',
    maxChangement: 1,
    cout: reglages.cout,
    filtre: reglages.filtre,
  });
  refs = null;
  enPause = false;
  if (infoVerdict) {
    infoVerdict.html('');
  }
}

// ---------------------------------------------------------------------------
// Panneau
// ---------------------------------------------------------------------------
function creerPanneau() {
  panneau = new PanneauReglages('Scalping (cliquer pour replier)');
  panneau.ajouterGroupe('Comprendre');
  panneau.ajouterTexte('Chaque minute, le réseau décide : acheté, vendu ou à plat. Chaque semaine : il apprend ' +
    'sur les 5 premiers jours de la semaine précédente (bleu), on choisit le champion sur les 2 derniers (jaune), ' +
    'puis il trade la semaine suivante <b>jamais vue</b> (vert). Le <b>point mort</b> = les frais par ordre ' +
    'qui annulent tout son gain : s\'il est plus petit que les vrais frais, la stratégie perd de l\'argent.<br>' +
    '<b>Pas un conseil financier.</b>');

  panneau.ajouterGroupe('Expérience');
  panneau.ajouterMenuDeroulant('Spécialisation', [
    ['hausse', 'Hausse seulement (achat)'],
    ['aucun', 'Tout le temps (achat + vente)'],
  ], reglages.filtre, (v) => {
    reglages.filtre = v;
  });
  panneau.ajouterMenuDeroulant('Premier mois', MOIS.map((m, i) => [String(i), m]), String(reglages.debut), (v) => {
    reglages.debut = int(v);
  });
  panneau.ajouterCurseur('Nombre de mois', 1, 6, reglages.nbMois, 1, (v) => {
    reglages.nbMois = v;
  });
  panneau.ajouterMenuDeroulant('Frais par ordre', [
    ['0', '0 % (signal brut)'],
    ['0.0002', '0,02 % (VIP maker)'],
    ['0.00075', '0,075 % (BNB)'],
    ['0.001', '0,1 % (standard)'],
  ], String(reglages.cout), (v) => {
    reglages.cout = float(v);
  });
  panneau.ajouterCurseur('Traders', 10, 40, reglages.population, 5, (v) => {
    reglages.population = v;
  });
  panneau.ajouterCurseur('Générations par semaine', 3, 30, reglages.generations, 1, (v) => {
    reglages.generations = v;
  });
  panneau.ajouterBouton('Lancer avec ces réglages', () => changerPeriode());
  panneau.ajouterBouton('Pause / reprise (P)', () => {
    enPause = !enPause;
  });
  infoVerdict = panneau.ajouterTexte('');

  panneau.ajouterGroupe('Résultats de la campagne (Claude, 12 mois)');
  panneau.ajouterTexte(typeof RESULTATS_SCALPING === 'undefined' ? 'Campagne en cours de calcul.' : RESULTATS_SCALPING);
}

// ---------------------------------------------------------------------------
// Boucle (une génération par image : le calcul est lourd)
// ---------------------------------------------------------------------------
function draw() {
  if (!enPause && labo && !labo.termine) {
    labo.etape();
    if (labo.plis.length > 0 && (labo.generation === 0 || labo.termine)) {
      refs = labo.references();
    }
  }
  background(6, 10, 22);
  if (!labo) {
    return;
  }
  let largeur = width - 440;
  dessinerSemaine(16, 16, largeur, height * 0.28);
  dessinerCourbes(16, height * 0.28 + 28, largeur * 0.62, height * 0.40);
  dessinerSemaines(16 + largeur * 0.62 + 14, height * 0.28 + 28, largeur * 0.38 - 14, height * 0.40);
  let y = height * 0.68 + 40;
  dessinerPointMort(16, y, largeur * 0.55, height - y - 16);
  dessinerChampion(16 + largeur * 0.55 + 14, y, largeur * 0.45 - 14, height - y - 16);
  mettreAJourVerdict();
}

function cadre(x, y, w, h, titre) {
  noStroke();
  fill(10, 18, 36);
  rect(x, y, w, h, 10);
  fill(120, 230, 255);
  textSize(12);
  textAlign(LEFT, TOP);
  text(titre, x + 10, y + 8);
}

// la semaine en cours, minute par minute : entraînement, validation, test
function dessinerSemaine(x, y, w, h) {
  push();
  cadre(x, y, w, h, labo.termine ? 'Terminé' : `Semaine testée : ${serie.dates[labo.pli.debutTest].slice(0, 10)} · génération ${min(labo.generation, labo.config.generations)} / ${labo.config.generations}`);
  if (!labo.termine) {
    let p = labo.pli;
    let debut = p.debutEntr;
    let fin = p.finTest;
    let tranche = serie.prix.slice(debut, fin);
    let lmin = min(tranche);
    let lmax = max(tranche);
    let px = (t) => map(t, debut, fin, x + 10, x + w - 10);
    let py = (v) => map(v, lmin, lmax, y + h - 10, y + 30);
    noStroke();
    fill(60, 120, 255, 50);
    rect(px(p.debutEntr), y + 26, px(p.debutVal) - px(p.debutEntr), h - 32);
    fill(255, 210, 60, 50);
    rect(px(p.debutVal), y + 26, px(p.debutTest) - px(p.debutVal), h - 32);
    fill(62, 220, 120, 60);
    rect(px(p.debutTest), y + 26, px(p.finTest) - px(p.debutTest), h - 32);
    // périodes de tendance haussière détectées (le robot y est « branché »)
    if (labo.config.filtre === 'hausse') {
      fill(255, 230, 0, 150);
      for (let t = debut; t < fin; t += 10) {
        if (serie.hausse[t]) {
          rect(px(t), y + h - 12, max(1, px(t + 10) - px(t)), 5);
        }
      }
    }
    noFill();
    stroke(230);
    strokeWeight(1);
    beginShape();
    for (let t = debut; t < fin; t += 5) {
      vertex(px(t), py(serie.prix[t]));
    }
    endShape();
  }
  noStroke();
  fill(170, 190, 215);
  textSize(11);
  textAlign(RIGHT, TOP);
  text('bleu = entraînement · jaune = validation · vert = test (jamais vu) · bande jaune = hausse détectée', x + w - 10, y + 8);
  pop();
}

function dessinerCourbes(x, y, w, h) {
  push();
  cadre(x, y, w, h, `Argent sur les semaines jamais vues — frais ${nf(labo.options.cout * 100, 1, 3)} % par ordre`);
  if (!refs || labo.rendementsTest.length < 120) {
    pop();
    return;
  }
  let net = BacktestMinutes.courbe(labo.rendementsTest, 60);
  let series = [['réseau (après frais)', net, [0, 220, 255], 2.5]];
  Object.entries(refs).forEach(([cle, r]) => series.push([r.nom, BacktestMinutes.courbe(r.rendements, 60), COULEURS_REF[cle], 1.2]));
  let tout = series.flatMap((s) => s[1]);
  let lmin = Math.log(Math.max(1e-6, Math.min(...tout, 0.95)));
  let lmax = Math.log(Math.max(...tout, 1.05));
  let n = net.length;
  let px = (i) => map(i, 0, n - 1, x + 40, x + w - 10);
  let py = (v) => map(Math.log(Math.max(v, 1e-6)), lmin, lmax, y + h - 12, y + 34);
  stroke(255, 255, 255, 40);
  line(x + 40, py(1), x + w - 10, py(1));
  series.forEach(([nom, courbe, c, ep], k) => {
    noFill();
    stroke(c[0], c[1], c[2], k === 0 ? 255 : 160);
    strokeWeight(ep);
    beginShape();
    courbe.forEach((v, i) => vertex(px(i), py(v)));
    endShape();
    noStroke();
    fill(c[0], c[1], c[2]);
    textSize(11);
    textAlign(LEFT, TOP);
    text(`${nom} : ×${nf(courbe[courbe.length - 1], 1, 3)}`, x + 50, y + 26 + k * 15);
  });
  pop();
}

function dessinerSemaines(x, y, w, h) {
  push();
  cadre(x, y, w, h, 'Chaque semaine de test : réseau vs acheter et garder');
  let plis = labo.plis;
  if (plis.length > 0) {
    let ligne = min(16, (h - 36) / plis.length);
    let maxAbs = max(plis.map((p) => max(Math.abs(p.rendementTest), Math.abs(p.rendementAcheterGarder))).concat([0.01]));
    let milieu = x + w / 2 + 20;
    let echelle = (w / 2 - 30) / maxAbs;
    textSize(min(9, ligne - 2));
    plis.forEach((p, i) => {
      let ly = y + 30 + i * ligne;
      fill(170, 190, 215);
      textAlign(RIGHT, TOP);
      text(p.date.slice(5), x + 44, ly);
      fill(120, 120, 140, 160);
      rect(milieu, ly + ligne * 0.55, constrain(p.rendementAcheterGarder * echelle, -w / 2, w / 2), ligne * 0.35);
      fill(p.rendementTest >= 0 ? color(62, 220, 120) : color(255, 80, 90));
      rect(milieu, ly, constrain(p.rendementTest * echelle, -w / 2, w / 2), ligne * 0.5);
    });
    stroke(255, 255, 255, 60);
    line(milieu, y + 28, milieu, y + h - 6);
  }
  pop();
}

// le point mort du réseau comparé aux vrais frais (échelle logarithmique)
function dessinerPointMort(x, y, w, h) {
  push();
  cadre(x, y, w, h, 'Point mort : les frais par ordre qui annulent tout le gain avant frais');
  if (labo.plis.length === 0) {
    pop();
    return;
  }
  let pm = labo.pointMort();
  let px = (v) => map(Math.log10(Math.max(v, 1e-7)), -7, -2, x + 20, x + w - 20);
  let ly = y + h / 2 + 10;
  stroke(255, 255, 255, 60);
  line(x + 20, ly, x + w - 20, ly);
  noStroke();
  fill(130, 150, 175);
  textSize(10);
  textAlign(CENTER, TOP);
  [1e-6, 1e-5, 1e-4, 1e-3, 1e-2].forEach((v) => text(`${nf(v * 100, 1, 4).replace(/0+$/, '')} %`, px(v), ly + 6));
  // les frais réels
  FRAIS_REELS.forEach(([nom, v], k) => {
    fill(255, 120, 90);
    rect(px(v) - 1, ly - 30 - k * 8, 2, 30 + k * 8);
    textAlign(LEFT, BOTTOM);
    textSize(9);
    text(nom, px(v) + 4, ly - 30 - k * 8);
  });
  // le point mort du réseau
  fill(pm > 0.001 ? color(62, 220, 120) : color(0, 220, 255));
  circle(px(pm), ly, 12);
  textAlign(CENTER, TOP);
  textSize(11);
  text(pm > 0 ? `réseau : ${nf(pm * 100, 1, 5)} %` : 'réseau : aucun gain avant frais', constrain(px(pm), x + 80, x + w - 80), ly + 22);
  fill(210);
  textAlign(LEFT, BOTTOM);
  textSize(11);
  let rapport = pm > 0 ? round(0.001 / pm) : '∞';
  text(pm > 0.001 ? 'Le gain résiste aux frais standards.' : `Les frais standards (0,1 %) sont ${rapport} fois plus grands que le point mort.`, x + 12, y + h - 10);
  pop();
}

function dessinerChampion(x, y, w, h) {
  let champion = labo.champion || labo.dernierChampion;
  if (!champion) {
    push();
    cadre(x, y, w, h, 'Cerveau du champion');
    pop();
    return;
  }
  let t = labo.pli ? labo.pli.debutTest : serie.prix.length - 2;
  let r = champion.reseau;
  dessinerReseau({
    brain: { lirePoids: () => r.versJSON(), activation: r.activation, nbParametres: () => r.nbParametres() },
    derniersInputs: serie.caracteristiques[t].concat([0.5]),
    nomsEntrees: SerieMinutes.nomsEntrees(),
    nomsSorties: ['position'],
    titreCerveau: ' du champion de la semaine',
    legendeEntrees: 'r = rendements (minutes), vol = volume, achat = pression acheteuse, agit = volatilité',
  }, x, y, w, h);
}

function mettreAJourVerdict() {
  if (!labo.termine || !refs || labo.verdictAffiche) {
    return;
  }
  labo.verdictAffiche = true;
  let r = labo.resultat();
  infoVerdict.html(`<b>Résultat de cet essai</b> : ${nf(r.metriques.total * 100, 1, 1)} % après frais ` +
    `(${nf(r.brut * 100, 1, 1)} % avant frais) · point mort ${nf(r.pointMort * 100, 1, 5)} % par ordre.`);
}

function keyPressed() {
  if (key === 'p' || key === 'P') {
    enPause = !enPause;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
