// 14-TradingReel : le laboratoire sur DONNÉES RÉELLES (cours journaliers publics).
// Même méthode que les voitures et que 13 (réseau de neurones + algorithme génétique du prof),
// mais testée HONNÊTEMENT : walk-forward (entraînement 3 ans, validation 1 an, test 1 an jamais vu),
// coûts réalistes, comparaison à 3 règles simples. On regarde le laboratoire travailler en direct.
// Pas un conseil financier : un résultat passé ne garantit rien pour le futur.

const MARCHES = {
  spy: 'S&P 500 (SPY)',
  qqq: 'Nasdaq 100 (QQQ)',
  gld: 'Or (GLD)',
  tlt: 'Obligations US 20 ans (TLT)',
  eurusd: 'Euro / dollar',
  btcusd: 'Bitcoin',
};
const COULEURS_REF = { acheterGarder: [255, 255, 255], tendance200: [255, 160, 60], momentum: [190, 120, 255] };

let lignesCSV = {};
let series = {};
let labo = null;
let refs = null;
let panneau;
let enPause = false;
let reglages = {
  marche: 'spy',
  mode: 'long',
  couts: 1,
  couches: 1,
  neurones: 8,
  activation: 'tanh',
  population: 40,
  generations: 30,
  vitesse: 2,
};
let infoCampagne;
let infoVerdict;

function preload() {
  Object.keys(MARCHES).forEach((m) => {
    lignesCSV[m] = loadStrings(`donnees/${m}.csv`);
  });
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  describe('Laboratoire de trading : un réseau de neurones testé année après année sur des cours réels.');
  creerPanneau();
  lancer();
}

function serie(nom) {
  if (!series[nom]) {
    series[nom] = new SerieReelle(nom, lignesCSV[nom]);
  }
  return series[nom];
}

function lancer() {
  labo = new Laboratoire(serie(reglages.marche), {
    couches: new Array(reglages.couches).fill(reglages.neurones),
    activation: reglages.activation,
    population: reglages.population,
    generations: reglages.generations,
    tauxMutation: 0.1,
    ecartMutation: 0.2,
    longSeul: reglages.mode === 'long',
    maxChangement: 0.5,
    multiplicateurCouts: reglages.couts,
  });
  refs = null;
  enPause = false;
}

// ---------------------------------------------------------------------------
// Panneau
// ---------------------------------------------------------------------------
function creerPanneau() {
  panneau = new PanneauReglages('Laboratoire (cliquer pour replier)');

  panneau.ajouterGroupe('Comprendre');
  panneau.ajouterTexte('Chaque année Y : les traders apprennent sur <b>3 ans</b> (bleu), on choisit le meilleur ' +
    'cerveau sur l\'année suivante (<b>validation</b>, jaune), puis il trade l\'année Y qu\'il n\'a <b>jamais vue</b> ' +
    '(vert). On avance d\'un an. Seules les années vertes comptent. Coûts réalistes inclus. ' +
    'Le réseau doit battre 3 règles simples, sinon il ne sert à rien.<br>' +
    '<b>Résultats passés : aucune garantie pour le futur. Pas un conseil financier.</b>');

  panneau.ajouterGroupe('Expérience');
  panneau.ajouterMenuDeroulant('Marché', Object.entries(MARCHES), reglages.marche, (v) => {
    reglages.marche = v;
    lancer();
  });
  panneau.ajouterMenuDeroulant('Positions', [['long', 'Achat seulement'], ['longshort', 'Achat + vente à découvert']], reglages.mode, (v) => {
    reglages.mode = v;
    lancer();
  });
  panneau.ajouterCurseur('Coûts (× réalistes)', 0, 3, reglages.couts, 0.5, (v) => {
    reglages.couts = v;
  });
  panneau.ajouterCurseur('Couches cachées', 0, 3, reglages.couches, 1, (v) => {
    reglages.couches = v;
  });
  panneau.ajouterCurseur('Neurones par couche', 2, 32, reglages.neurones, 1, (v) => {
    reglages.neurones = v;
  });
  panneau.ajouterMenuDeroulant('Activation', [['tanh', 'tanh'], ['relu', 'ReLU'], ['sigmoid', 'sigmoïde']], reglages.activation, (v) => {
    reglages.activation = v;
  });
  panneau.ajouterCurseur('Traders', 10, 80, reglages.population, 10, (v) => {
    reglages.population = v;
  });
  panneau.ajouterCurseur('Générations par année', 5, 60, reglages.generations, 5, (v) => {
    reglages.generations = v;
  });
  panneau.ajouterBouton('Relancer avec ces réglages', () => lancer());
  panneau.ajouterCurseur('Vitesse (générations / image)', 1, 20, reglages.vitesse, 1, (v) => {
    reglages.vitesse = v;
  });
  panneau.ajouterBouton('Pause / reprise (P)', () => {
    enPause = !enPause;
  });
  infoVerdict = panneau.ajouterTexte('');

  panneau.ajouterGroupe('Résultats de la campagne (Claude, 3 essais)');
  infoCampagne = panneau.ajouterTexte(texteCampagne());
}

// tableau des résultats précalculés (resultats.js : RESULTATS_CAMPAGNE)
function texteCampagne() {
  if (typeof RESULTATS_CAMPAGNE === 'undefined') {
    return 'Campagne en cours de calcul.';
  }
  return RESULTATS_CAMPAGNE.lignes.map((l) =>
    `<b>${MARCHES[l.marche]}</b> · ${l.mode === 'long' ? 'achat' : 'achat+vente'} : réseau Sharpe ${l.sharpe} ± ${l.ecart} ` +
    `(meilleure règle ${l.meilleureRef}) → <b>${l.verdict}</b>`).join('<br>') +
    `<br><span style="opacity:.75">${RESULTATS_CAMPAGNE.conclusion}</span>`;
}

// ---------------------------------------------------------------------------
// Boucle
// ---------------------------------------------------------------------------
function draw() {
  if (!enPause && !labo.termine) {
    for (let k = 0; k < reglages.vitesse && !labo.termine; k++) {
      labo.etape();
    }
    if (labo.plis.length > 0) {
      refs = labo.references();
    }
  }
  background(6, 10, 22);
  let largeur = width - 440;
  dessinerCours(16, 16, largeur, height * 0.30);
  dessinerCourbes(16, height * 0.30 + 30, largeur * 0.62, height * 0.40);
  dessinerAnnees(16 + largeur * 0.62 + 14, height * 0.30 + 30, largeur * 0.38 - 14, height * 0.40);
  let y = height * 0.70 + 44;
  dessinerGenerations(16, y, 300, height - y - 16);
  dessinerTableau(330, y, largeur - 330 + 16 - 300 - 14, height - y - 16);
  dessinerChampion(largeur + 16 - 300, y, 300, height - y - 16);
  mettreAJourVerdict();
}

// ---------------------------------------------------------------------------
// Dessins
// ---------------------------------------------------------------------------
function cadre(x, y, w, h, titre) {
  noStroke();
  fill(10, 18, 36);
  rect(x, y, w, h, 10);
  fill(120, 230, 255);
  textSize(12);
  textAlign(LEFT, TOP);
  text(titre, x + 10, y + 8);
}

// le vrai cours (échelle log), avec les fenêtres du pli en cours et les années de test faites
function dessinerCours(x, y, w, h) {
  let s = labo.serie;
  push();
  cadre(x, y, w, h, `${MARCHES[s.nom]} — cours réel ${s.dates[0]} → ${s.dates[s.dates.length - 1]} (échelle log)`);
  let n = s.prix.length;
  let lmin = Math.log(min(s.prix));
  let lmax = Math.log(max(s.prix));
  let px = (t) => map(t, 0, n - 1, x + 10, x + w - 10);
  let py = (p) => map(Math.log(p), lmin, lmax, y + h - 10, y + 30);
  if (labo.pli && !labo.termine) {
    let p = labo.pli;
    noStroke();
    fill(60, 120, 255, 60);
    rect(px(p.debutEntr), y + 26, px(p.debutVal) - px(p.debutEntr), h - 32);
    fill(255, 210, 60, 60);
    rect(px(p.debutVal), y + 26, px(p.debutTest) - px(p.debutVal), h - 32);
    fill(62, 220, 120, 90);
    rect(px(p.debutTest), y + 26, px(p.finTest) - px(p.debutTest), h - 32);
  }
  // années de test déjà faites
  if (labo.plis.length > 0) {
    let debut = s.indexAnnee(labo.annees[0]);
    let fin = debut + labo.rendementsTest.length;
    fill(62, 220, 120, 25);
    rect(px(debut), y + h - 14, px(fin) - px(debut), 6);
  }
  noFill();
  stroke(230);
  strokeWeight(1);
  beginShape();
  for (let t = 0; t < n; t += 2) {
    vertex(px(t), py(s.prix[t]));
  }
  endShape();
  noStroke();
  fill(170, 190, 215);
  textSize(11);
  textAlign(RIGHT, TOP);
  let etat = labo.termine ? 'Terminé' : `Année testée ${labo.pli.annee} · génération ${min(labo.generation, labo.config.generations)} / ${labo.config.generations}`;
  text(`${etat}   ·   bleu = entraînement, jaune = validation, vert = test`, x + w - 10, y + 8);
  pop();
}

// argent cumulé sur les années de test : réseau vs règles simples
function dessinerCourbes(x, y, w, h) {
  push();
  cadre(x, y, w, h, 'Argent sur les années JAMAIS VUES (1 au départ, échelle log)');
  if (!refs || labo.rendementsTest.length < 2) {
    pop();
    return;
  }
  let series = [['réseau', Backtest.courbe(labo.rendementsTest), [0, 220, 255], 2.5]];
  Object.entries(refs).forEach(([cle, r]) => series.push([r.nom, Backtest.courbe(r.rendements), COULEURS_REF[cle], 1.2]));
  let tout = [];
  series.forEach((s) => tout.push(...s[1]));
  let lmin = Math.log(Math.min(...tout, 0.9));
  let lmax = Math.log(Math.max(...tout, 1.1));
  let n = series[0][1].length;
  let px = (i) => map(i, 0, n - 1, x + 40, x + w - 10);
  let py = (v) => map(Math.log(v), lmin, lmax, y + h - 12, y + 34);
  stroke(255, 255, 255, 40);
  line(x + 40, py(1), x + w - 10, py(1));
  series.forEach(([nom, courbe, c, epaisseur], k) => {
    noFill();
    stroke(c[0], c[1], c[2], k === 0 ? 255 : 170);
    strokeWeight(epaisseur);
    beginShape();
    for (let i = 0; i < courbe.length; i += 3) {
      vertex(px(i), py(courbe[i]));
    }
    endShape();
    noStroke();
    fill(c[0], c[1], c[2]);
    textSize(11);
    textAlign(LEFT, TOP);
    text(`${nom} : ×${nf(courbe[courbe.length - 1], 1, 2)}`, x + 50, y + 26 + k * 15);
  });
  pop();
}

// résultat de chaque année de test : réseau (couleur) vs acheter et garder (gris)
function dessinerAnnees(x, y, w, h) {
  push();
  cadre(x, y, w, h, 'Chaque année de test : réseau vs acheter et garder');
  let plis = labo.plis;
  if (plis.length === 0) {
    pop();
    return;
  }
  let ligne = min(16, (h - 36) / plis.length);
  let maxAbs = max(plis.map((p) => max(Math.abs(p.rendementTest), Math.abs(p.rendementAcheterGarder))).concat([0.05]));
  let milieu = x + w / 2 + 20;
  let echelle = (w / 2 - 30) / maxAbs;
  textSize(min(10, ligne - 2));
  plis.forEach((p, i) => {
    let ly = y + 30 + i * ligne;
    fill(170, 190, 215);
    textAlign(RIGHT, TOP);
    text(p.annee, x + 40, ly);
    fill(120, 120, 140, 160);
    rect(milieu, ly + ligne * 0.55, p.rendementAcheterGarder * echelle, ligne * 0.35);
    fill(p.rendementTest >= 0 ? color(62, 220, 120) : color(255, 80, 90));
    rect(milieu, ly, p.rendementTest * echelle, ligne * 0.5);
  });
  stroke(255, 255, 255, 60);
  line(milieu, y + 28, milieu, y + h - 6);
  pop();
}

// pli en cours : Sharpe du meilleur à l'entraînement (jaune) et en validation (cyan)
function dessinerGenerations(x, y, w, h) {
  push();
  cadre(x, y, w, h, 'Année en cours : apprentissage');
  let hist = labo.historiquePli;
  if (hist.length > 1) {
    let valeurs = hist.flatMap((v) => [v.entrainement, v.validation]).concat([0]);
    let bas = min(valeurs);
    let haut = max(valeurs);
    let px = (i) => map(i, 0, max(1, labo.config.generations - 1), x + 30, x + w - 10);
    let py = (v) => map(v, bas, haut + 0.0001, y + h - 26, y + 30);
    stroke(255, 255, 255, 50);
    line(x + 30, py(0), x + w - 10, py(0));
    [['entrainement', color(255, 210, 60)], ['validation', color(0, 220, 255)]].forEach(([cle, c]) => {
      noFill();
      stroke(c);
      beginShape();
      hist.forEach((v, i) => vertex(px(i), py(v[cle])));
      endShape();
    });
  }
  noStroke();
  textSize(10);
  textAlign(LEFT, BOTTOM);
  fill(255, 210, 60);
  text('Sharpe entraînement', x + 10, y + h - 8);
  fill(0, 220, 255);
  text('Sharpe validation', x + 140, y + h - 8);
  pop();
}

// indicateurs : réseau vs règles (sur les mêmes années de test)
function dessinerTableau(x, y, w, h) {
  push();
  cadre(x, y, w, h, 'Bilan sur les années de test (après coûts)');
  if (!refs || labo.rendementsTest.length < 2) {
    pop();
    return;
  }
  let lignes = [['Réseau de neurones', labo.resultat().metriques, [0, 220, 255]]];
  Object.entries(refs).forEach(([cle, r]) => lignes.push([r.nom, r.metriques, COULEURS_REF[cle]]));
  let colonnes = [w * 0.38, w * 0.55, w * 0.72, w * 0.88];
  textSize(11);
  fill(130, 150, 175);
  textAlign(RIGHT, TOP);
  ['par an', 'Sharpe', 'pire perte', 'total'].forEach((t, i) => text(t, x + colonnes[i], y + 28));
  lignes.forEach(([nom, m, c], k) => {
    let ly = y + 48 + k * 20;
    fill(c[0], c[1], c[2]);
    textAlign(LEFT, TOP);
    text(nom, x + 10, ly);
    fill(220);
    textAlign(RIGHT, TOP);
    text(`${nf(m.rendementAnnuel * 100, 1, 1)} %`, x + colonnes[0], ly);
    text(nf(m.sharpe, 1, 2), x + colonnes[1], ly);
    text(`-${nf(m.perteMax * 100, 1, 0)} %`, x + colonnes[2], ly);
    text(`×${nf(1 + m.total, 1, 2)}`, x + colonnes[3], ly);
  });
  pop();
}

// le cerveau du dernier champion (affiché avec le même dessin que les voitures)
function dessinerChampion(x, y, w, h) {
  let champion = labo.champion || labo.dernierChampion;
  if (!champion) {
    push();
    cadre(x, y, w, h, 'Cerveau du champion');
    pop();
    return;
  }
  let s = labo.serie;
  let t = labo.pli ? min(labo.pli.debutTest, s.prix.length - 2) : s.prix.length - 2;
  let entree = s.caracteristiques[t].concat([0.5]);
  let r = champion.reseau;
  let adaptateur = {
    brain: { lirePoids: () => r.versJSON(), activation: r.activation, nbParametres: () => r.nbParametres() },
    derniersInputs: entree,
    nomsEntrees: SerieReelle.nomsEntrees(),
    nomsSorties: ['position'],
    titreCerveau: ' du champion de l\'année',
    legendeEntrees: 'r = rendements, mm = écart aux moyennes, mom = momentum, vol = volatilité',
  };
  dessinerReseau(adaptateur, x, y, w, h);
}

function mettreAJourVerdict() {
  if (!labo.termine || !refs || labo.verdictAffiche) {
    return;
  }
  labo.verdictAffiche = true;
  let m = labo.resultat().metriques;
  let meilleure = Object.values(refs).reduce((a, b) => (b.metriques.sharpe > a.metriques.sharpe ? b : a));
  let gagne = m.sharpe > meilleure.metriques.sharpe;
  infoVerdict.html(`<b>Verdict de cet essai</b> : réseau Sharpe ${nf(m.sharpe, 1, 2)} contre ${nf(meilleure.metriques.sharpe, 1, 2)} ` +
    `pour « ${meilleure.nom} ». ${gagne ? 'Le réseau fait mieux sur cet essai — à confirmer sur plusieurs essais.'
      : 'Le réseau ne fait PAS mieux qu\'une règle simple.'}`);
}

function keyPressed() {
  if (key === 'p' || key === 'P') {
    enPause = !enPause;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
