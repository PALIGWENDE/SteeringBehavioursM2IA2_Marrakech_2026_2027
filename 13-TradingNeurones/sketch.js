// 13-TradingNeurones : la même méthode que les voitures (réseaux de neurones + algorithme
// génétique du prof + steering), appliquée à un MARCHÉ SIMULÉ, pour VOIR ce qui se passe.
// En haut : la courbe de prix (le "circuit") ; en bas : la course des traders (hauteur = capital).
// Les 2/3 du marché servent à l'entraînement ; le dernier tiers est CACHÉ et sert au test :
// c'est là qu'on voit si les traders ont appris un vrai motif… ou seulement eu de la chance.
// Simulation pédagogique : aucun lien avec un vrai marché, pas un conseil financier.

let marche;
let traders = [];
let tradersEnAttente = null;
let panneau;
let debugCheckbox;

let reglagesMarche = { type: 'moyenne', graine: 7, frais: 0.1 };
let reglagesTrader = { nbVues: 5, maxChangement: 0.25 };
let reseau = { nbCouches: 1, neurones: 8, activation: 'tanh' };
let reglagesGA = { population: 50, selection: 'tournoi', tauxMutation: 0.1, ecartMutation: 0.2, penaliteRisque: 0.5 };
let simulation = { cycles: 5 };

// 'entrainement' ou 'test' (tout le monde rejoue la partie cachée)
let phase = 'entrainement';
let enPause = false;
let t = 0;
let generation = 0;
let historique = [];
let bilan = null;
let momentBilan = -100000;
let resultatTest = null;
let choisi = null;
let infoBilan;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  describe('Des traders pilotés par des réseaux de neurones apprennent sur un marché simulé.');
  tf.setBackend('cpu');
  marche = new Marche();
  marche.generer(reglagesMarche.type, reglagesMarche.graine);
  nouvellePopulation();
  creerPanneau();
}

// ---------------------------------------------------------------------------
// Zones de l'écran
// ---------------------------------------------------------------------------
function zoneGraphique() {
  return { x: 16, y: 16, w: width - 440, h: height * 0.36 };
}

function zoneCourse() {
  let g = zoneGraphique();
  let y = g.y + g.h + 34;
  return { x: 16, y: y, w: g.w, h: height - 300 - y };
}

// hauteur à l'écran d'un capital (échelle logarithmique, de 0,5 à 2)
function hauteurCapital(capital) {
  let z = zoneCourse();
  return constrain(map(Math.log(capital), Math.log(0.5), Math.log(2), z.y + z.h - 10, z.y + 10), z.y + 6, z.y + z.h - 6);
}

// ---------------------------------------------------------------------------
// Population
// ---------------------------------------------------------------------------
function couchesCachees() {
  return new Array(reseau.nbCouches).fill(reseau.neurones);
}

function debutPhase() {
  return phase === 'entrainement' ? marche.debutEntrainement : marche.debutTest;
}

function finPhase() {
  return phase === 'entrainement' ? marche.debutTest - 1 : marche.prix.length - 1;
}

function creerTrader(i, cerveau) {
  let z = zoneCourse();
  let x = z.x + 20 + (i + 0.5) * ((z.w - 40) / reglagesGA.population);
  let tr = new Trader(x, hauteurCapital(1), reglagesTrader.nbVues, cerveau || null,
    { couches: couchesCachees(), activation: reseau.activation });
  tr.maxChangement = reglagesTrader.maxChangement;
  tr.tauxFrais = reglagesMarche.frais / 100;
  return tr;
}

function libererTout() {
  choisi = null;
  traders.forEach((tr) => tr.dispose());
  traders = [];
  if (tradersEnAttente) {
    tradersEnAttente.forEach((tr) => tr.dispose());
    tradersEnAttente = null;
  }
}

function nouvellePopulation() {
  libererTout();
  phase = 'entrainement';
  generation = 0;
  historique = [];
  bilan = null;
  resultatTest = null;
  for (let i = 0; i < reglagesGA.population; i++) {
    traders.push(creerTrader(i, null));
  }
  t = debutPhase();
}

// mêmes cerveaux, capital remis à 1 (pour rejouer une période)
function copierTraders(source) {
  return source.map((tr, i) => {
    let copie = creerTrader(i, tr.brain);
    copie.parentId = tr.parentId;
    copie.nbMutations = tr.nbMutations;
    return copie;
  });
}

// ---------------------------------------------------------------------------
// Simulation
// ---------------------------------------------------------------------------
function unPas() {
  if (t >= finPhase()) {
    terminerPhase();
    return;
  }
  traders.forEach((tr) => tr.trader(marche, t));
  t++;
}

// le meilleur cerveau de l'entraînement, rejoué en silence sur la période cachée
function capitalSurLeTest(cerveau) {
  let tr = creerTrader(0, cerveau);
  for (let k = marche.debutTest; k < marche.prix.length - 1 && !tr.dead; k++) {
    tr.trader(marche, k);
  }
  let capital = tr.capital;
  tr.dispose();
  return capital;
}

function terminerPhase() {
  if (phase === 'test') {
    let classement = traders.slice().sort((a, b) => b.capital - a.capital);
    let bh = marche.acheterEtGarder(marche.debutTest, marche.prix.length - 1);
    resultatTest = {
      meilleur: classement[0].capital,
      median: classement[floor(classement.length / 2)].capital,
      batBH: traders.filter((tr) => tr.capital > bh).length,
      ruines: traders.filter((tr) => tr.ruine).length,
      acheterGarder: bh,
    };
    enPause = true;
    momentBilan = millis();
    return;
  }
  // fin d'une génération d'entraînement
  let meilleur = traders.reduce((a, b) => (b.capital > a.capital ? b : a));
  let test = capitalSurLeTest(meilleur.brain);
  let bhEntr = marche.acheterEtGarder(marche.debutEntrainement, marche.debutTest - 1);
  let bhTest = marche.acheterEtGarder(marche.debutTest, marche.prix.length - 1);
  historique.push({ entrainement: meilleur.capital, test: test, bhEntr: bhEntr, bhTest: bhTest });
  if (historique.length > 150) {
    historique.shift();
  }
  let ruines = traders.filter((tr) => tr.ruine).length;
  let gagnants = traders.filter((tr) => tr.capital > bhEntr).length;
  choisi = null;
  let selection = nouvelleGeneration();
  bilan = { ...selection, generation: generation, meilleur: meilleur.capital, test: test, ruines: ruines, gagnants: gagnants, bhEntr: bhEntr, bhTest: bhTest };
  momentBilan = millis();
  generation++;
  t = debutPhase();
  mettreAJourBilan();
}

function pourcent(capital) {
  let p = (capital - 1) * 100;
  return `${p >= 0 ? '+' : ''}${nf(p, 1, 1)} %`;
}

function texteBilan() {
  if (!bilan) {
    return ['Génération 0 : des cerveaux tirés au hasard achètent et vendent.'];
  }
  let b = bilan;
  return [
    `Génération ${b.generation} : le meilleur fait ${pourcent(b.meilleur)} (acheter et garder : ${pourcent(b.bhEntr)}). ` +
      `${b.gagnants} traders battent « acheter et garder », ${b.ruines} ruinés.`,
    `Sur la période CACHÉE, ce même cerveau fait ${pourcent(b.test)} (acheter et garder : ${pourcent(b.bhTest)}).`,
    `Sélection : ${b.nbParents} parents ; le n°${b.favoriId} a ${b.nbFavori} enfants · ` +
      `${nf(b.mutationsMoyennes, 1, 1)} poids mutés sur ${b.parametres} par enfant.`,
  ];
}

function tester() {
  if (phase === 'test') {
    return;
  }
  tradersEnAttente = traders;
  traders = copierTraders(tradersEnAttente);
  phase = 'test';
  resultatTest = null;
  choisi = null;
  enPause = false;
  t = debutPhase();
}

function reprendreEntrainement() {
  if (phase !== 'test') {
    return;
  }
  traders.forEach((tr) => tr.dispose());
  // on rejoue la génération en cours depuis le début
  traders = copierTraders(tradersEnAttente);
  tradersEnAttente.forEach((tr) => tr.dispose());
  tradersEnAttente = null;
  phase = 'entrainement';
  resultatTest = null;
  enPause = false;
  choisi = null;
  t = debutPhase();
}

function nouveauMarche(graine) {
  reglagesMarche.graine = graine;
  marche.generer(reglagesMarche.type, graine);
  if (phase === 'test') {
    reprendreEntrainement();
  }
  // mêmes cerveaux, nouveau marché
  let anciens = traders;
  traders = copierTraders(anciens);
  anciens.forEach((tr) => tr.dispose());
  historique = [];
  t = debutPhase();
}

// ---------------------------------------------------------------------------
// Panneau
// ---------------------------------------------------------------------------
let minuteries = {};
function plusTard(cle, fn) {
  clearTimeout(minuteries[cle]);
  minuteries[cle] = setTimeout(fn, 350);
}

function creerPanneau() {
  panneau = new PanneauReglages('Réglages (cliquer pour replier)');

  panneau.ajouterGroupe('Comprendre');
  panneau.ajouterTexte('Comme les voitures : chaque trader <b>voit</b> le marché (ses « rayons » : derniers ' +
    'rendements, écart à la moyenne, volatilité), son <b>réseau</b> donne la position souhaitée (−1 vendu, +1 acheté), ' +
    'et le <b>steering</b> limite la vitesse de changement (chaque changement coûte des frais). ' +
    'Hauteur de la voiture = son argent ; vert = acheté, rouge = vendu. ' +
    'Le dernier tiers du marché est <b>caché</b> : on y teste si l\'apprentissage est réel.<br>' +
    '<b>Simulation pédagogique, pas un conseil financier.</b>');
  infoBilan = panneau.ajouterTexte('');
  panneau.ajouterBouton('Pause / reprise (P)', () => {
    enPause = !enPause;
  });
  panneau.ajouterBouton('Un pas (S)', () => {
    enPause = true;
    unPas();
  });
  panneau.ajouterBouton('Tester tous les traders sur l\'inconnu (T)', () => tester());
  panneau.ajouterBouton('Reprendre l\'entraînement', () => reprendreEntrainement());
  panneau.ajouterCurseur('Accélération (pas / image)', 1, 60, simulation.cycles, 1, (v) => {
    simulation.cycles = v;
  });

  panneau.ajouterGroupe('Marché simulé (le « circuit »)');
  panneau.ajouterMenuDeroulant('Type de prix', Object.entries(Marche.TYPES), reglagesMarche.type, (v) => {
    reglagesMarche.type = v;
    nouveauMarche(reglagesMarche.graine);
  });
  panneau.ajouterBouton('Nouveau marché (N)', () => nouveauMarche(floor(Math.random() * 100000)));
  panneau.ajouterCurseur('Frais par ordre (%)', 0, 0.5, reglagesMarche.frais, 0.01, (v) => {
    reglagesMarche.frais = v;
    traders.forEach((tr) => {
      tr.tauxFrais = v / 100;
    });
  });

  panneau.ajouterGroupe('Ce que voit le trader');
  panneau.ajouterCurseur('Rendements regardés', 1, 20, reglagesTrader.nbVues, 1, (v) => {
    reglagesTrader.nbVues = v;
    plusTard('pop', nouvellePopulation);
  });
  panneau.ajouterCurseur('Changement max par pas (steering)', 0.05, 1, reglagesTrader.maxChangement, 0.05, (v) => {
    reglagesTrader.maxChangement = v;
    traders.forEach((tr) => {
      tr.maxChangement = v;
    });
  });

  panneau.ajouterGroupe('Réseau de neurones');
  panneau.ajouterCurseur('Couches cachées', 0, 3, reseau.nbCouches, 1, (v) => {
    reseau.nbCouches = v;
    plusTard('pop', nouvellePopulation);
  });
  panneau.ajouterCurseur('Neurones par couche', 1, 32, reseau.neurones, 1, (v) => {
    reseau.neurones = v;
    plusTard('pop', nouvellePopulation);
  });
  panneau.ajouterMenuDeroulant('Activation', [['tanh', 'tanh'], ['relu', 'ReLU'], ['sigmoid', 'sigmoïde']], reseau.activation, (v) => {
    reseau.activation = v;
    nouvellePopulation();
  });

  panneau.ajouterGroupe('Algorithme génétique');
  panneau.ajouterCurseur('Traders par génération', 10, 120, reglagesGA.population, 10, (v) => {
    reglagesGA.population = v;
    plusTard('pop', nouvellePopulation);
  });
  panneau.ajouterMenuDeroulant('Sélection', [['tournoi', 'Tournoi de 5 (prof 9b)'], ['roulette', 'Roulette (prof 9)']], reglagesGA.selection, (v) => {
    reglagesGA.selection = v;
  });
  panneau.ajouterCurseur('Taux de mutation', 0, 0.5, reglagesGA.tauxMutation, 0.01, (v) => {
    reglagesGA.tauxMutation = v;
  });
  panneau.ajouterCurseur('Amplitude de mutation', 0.01, 1, reglagesGA.ecartMutation, 0.01, (v) => {
    reglagesGA.ecartMutation = v;
  });
  panneau.ajouterCurseur('Pénalité de la perte max', 0, 2, reglagesGA.penaliteRisque, 0.1, (v) => {
    reglagesGA.penaliteRisque = v;
  });
  panneau.ajouterBouton('Nouvelle population (R)', () => nouvellePopulation());

  panneau.ajouterGroupe('Affichage');
  debugCheckbox = panneau.ajouterCaseACocher('Mode debug (touche D)', Vehicle.debug, (c) => {
    Vehicle.debug = c;
  });
  panneau.ajouterCaseACocher('Design', Vehicle.design, (c) => {
    Vehicle.design = c;
    document.body.classList.toggle('sans-design', !c);
  });
  mettreAJourBilan();
}

function mettreAJourBilan() {
  if (infoBilan) {
    infoBilan.html(texteBilan().join('<br>'));
  }
}

// ---------------------------------------------------------------------------
// Boucle
// ---------------------------------------------------------------------------
function draw() {
  if (!enPause) {
    for (let n = 0; n < simulation.cycles && !enPause; n++) {
      unPas();
    }
  }
  background(Vehicle.design ? color(6, 10, 22) : color(0));

  dessinerGraphique();
  dessinerCourse();

  traders.forEach((tr) => {
    tr.applyBehaviors(hauteurCapital(tr.capital));
    tr.update();
  });
  traders.forEach((tr) => tr.show(tr === choisi));

  afficherHUD();
  if (choisi) {
    let y = height - 276;
    dessinerReseau(choisi, 16, y, 360, 260);
    dessinerFonctionActivation(choisi, 388, y, 300, 260);
    afficherFiche(choisi, 700, y, 280, 260);
  }
  if (phase === 'test' && resultatTest) {
    afficherResultatTest();
  } else if (bilan && millis() - momentBilan < 5000 && phase === 'entrainement') {
    afficherBanniere(texteBilan());
  }
}

// ---------------------------------------------------------------------------
// Dessins
// ---------------------------------------------------------------------------
function dessinerGraphique() {
  let g = zoneGraphique();
  let n = marche.prix.length;
  let minP = min(marche.prix);
  let maxP = max(marche.prix);
  let px = (i) => map(i, 0, n - 1, g.x, g.x + g.w);
  let py = (p) => map(p, minP, maxP, g.y + g.h - 8, g.y + 30);

  push();
  noStroke();
  fill(10, 18, 36);
  rect(g.x, g.y, g.w, g.h, 10);
  // zone de test
  fill(phase === 'test' ? color(0, 180, 255, 25) : color(255, 255, 255, 8));
  rect(px(marche.debutTest), g.y, g.x + g.w - px(marche.debutTest), g.h, 0, 10, 10, 0);

  // la courbe de prix : seulement jusqu'à "maintenant" (le futur est caché)
  let finVisible = t;
  noFill();
  strokeWeight(1.5);
  stroke(phase === 'test' ? color(120, 210, 255) : color(230));
  beginShape();
  for (let i = 0; i <= finVisible; i++) {
    vertex(px(i), py(marche.prix[i]));
  }
  endShape();

  // ligne "maintenant"
  stroke(255, 220, 90, 160);
  line(px(t), g.y + 24, px(t), g.y + g.h);

  // positions du trader choisi (ou du premier) sur une bande sous la courbe
  let suivi = choisi || traders[0];
  if (suivi) {
    let debut = debutPhase();
    noStroke();
    suivi.positions.forEach((p, k) => {
      fill(p > 0.1 ? color(62, 220, 120, 60 + 150 * p) : p < -0.1 ? color(255, 80, 90, 60 - 150 * p) : color(120, 60));
      rect(px(debut + k), g.y + g.h - 6, max(1, px(1) - px(0)), 6);
    });
  }

  // textes
  noStroke();
  fill(170, 190, 215);
  textSize(11);
  textAlign(LEFT, TOP);
  text(`Marché : ${Marche.TYPES[marche.type]} · graine ${marche.graine}`, g.x + 12, g.y + 8);
  textAlign(CENTER, TOP);
  text('ENTRAÎNEMENT', (g.x + px(marche.debutTest)) / 2, g.y + 8);
  text(phase === 'test' ? 'TEST (révélé)' : 'CACHÉ (test)', (px(marche.debutTest) + g.x + g.w) / 2, g.y + 8);
  if (phase === 'entrainement') {
    fill(255, 255, 255, 30);
    textSize(28);
    textAlign(CENTER, CENTER);
    text('?', (px(marche.debutTest) + g.x + g.w) / 2, g.y + g.h / 2);
  }
  pop();
}

function dessinerCourse() {
  let z = zoneCourse();
  push();
  noStroke();
  fill(10, 18, 36);
  rect(z.x, z.y, z.w, z.h, 10);
  textSize(10);
  textAlign(LEFT, CENTER);
  [0.5, 0.75, 1, 1.5, 2].forEach((c) => {
    let y = hauteurCapital(c);
    stroke(255, 255, 255, c === 1 ? 70 : 25);
    line(z.x + 40, y, z.x + z.w - 8, y);
    noStroke();
    fill(130, 150, 175);
    text(pourcent(c), z.x + 6, y);
  });
  // la référence : acheter et garder depuis le début de la période
  let bh = marche.acheterEtGarder(debutPhase(), max(debutPhase(), t));
  let ybh = hauteurCapital(bh);
  stroke(255, 255, 255, 170);
  drawingContext.setLineDash([6, 6]);
  line(z.x + 40, ybh, z.x + z.w - 8, ybh);
  drawingContext.setLineDash([]);
  noStroke();
  fill(255);
  textAlign(RIGHT, BOTTOM);
  text(`acheter et garder ${pourcent(bh)}`, z.x + z.w - 10, ybh - 2);
  textAlign(LEFT, BOTTOM);
  fill(170, 190, 215);
  text(`La course : hauteur = argent de chaque trader · ${phase === 'test' ? 'TEST sur la période cachée' : 'génération ' + generation}`,
    z.x + 44, z.y - 6);
  pop();
}

function afficherHUD() {
  // en bas à droite de la zone de course (les grosses pertes : rarement des voitures)
  let z = zoneCourse();
  let x = z.x + z.w - 320;
  let y = z.y + z.h - 134;
  if (x < z.x + 200) {
    return;
  }
  push();
  noStroke();
  fill(6, 12, 26, 220);
  rect(x, y, 310, 126, 10);
  fill(120, 230, 255);
  textSize(12);
  textAlign(LEFT, TOP);
  text(`Génération ${generation} · pas ${t - debutPhase()} / ${finPhase() - debutPhase()}${enPause ? ' · PAUSE' : ''}`, x + 10, y + 8);
  // courbes : meilleur à l'entraînement (jaune) et le même cerveau sur la période cachée (cyan)
  let gx = x + 10;
  let gy = y + 30;
  let gl = 290;
  let gh = 70;
  stroke(255, 255, 255, 40);
  noFill();
  rect(gx, gy, gl, gh);
  // échelle adaptée aux valeurs (toujours avec 0 % visible)
  let bas = 0.98;
  let haut = 1.02;
  historique.forEach((h) => {
    bas = min(bas, h.entrainement, h.test);
    haut = max(haut, h.entrainement, h.test);
  });
  let py = (c) => constrain(map(c, bas, haut, gy + gh - 2, gy + 2), gy, gy + gh);
  stroke(255, 255, 255, 60);
  line(gx, py(1), gx + gl, py(1));
  [['entrainement', color(255, 210, 60)], ['test', color(0, 220, 255)]].forEach(([cle, c]) => {
    if (historique.length > 1) {
      stroke(c);
      beginShape();
      historique.forEach((h, i) => vertex(gx + (i / (historique.length - 1)) * gl, py(h[cle])));
      endShape();
    }
  });
  noStroke();
  textSize(9);
  fill(130, 150, 175);
  textAlign(RIGHT, TOP);
  text(pourcent(haut), gx + gl - 2, gy + 2);
  textAlign(RIGHT, BOTTOM);
  text(pourcent(bas), gx + gl - 2, gy + gh - 2);
  textAlign(LEFT, TOP);
  textSize(10);
  fill(255, 210, 60);
  text('meilleur (entraînement)', gx, gy + gh + 6);
  fill(0, 220, 255);
  text('même cerveau sur la période cachée', gx + 125, gy + gh + 6);
  pop();
}

function afficherFiche(tr, x, y, largeur, hauteur) {
  push();
  noStroke();
  fill(6, 12, 26, 215);
  rect(x, y, largeur, hauteur, 12);
  fill(0, 220, 255);
  textSize(13);
  textAlign(LEFT, TOP);
  text(`Trader n°${tr.id}`, x + 12, y + 10);
  textSize(11);
  fill(210);
  let lignes = [
    tr.parentId === null ? 'Cerveau tiré au hasard' : `Enfant du n°${tr.parentId} · ${tr.nbMutations} poids mutés`,
    `Argent : ${pourcent(tr.capital)}${tr.ruine ? ' (RUINÉ)' : ''}`,
    `Position : ${tr.position > 0.1 ? 'achetée' : tr.position < -0.1 ? 'vendue' : 'aucune'} (${nf(tr.position, 1, 2)})`,
    `Plus grosse perte : ${nf(tr.perteMax * 100, 1, 1)} %`,
    `${tr.nbOrdres} ordres · frais payés ${nf(tr.fraisPayes * 100, 1, 2)} %`,
    '',
    `Décision du réseau : position souhaitée ${nf(tr.dernieresSorties[0] * 2 - 1, 1, 2)}`,
    `Steering : changement limité à ±${tr.maxChangement} par pas`,
  ];
  lignes.forEach((l, i) => text(l, x + 12, y + 34 + i * 18, largeur - 24));
  pop();
}

function afficherBanniere(lignes) {
  let g = zoneGraphique();
  let largeur = min(640, g.w - 40);
  let x = g.x + g.w / 2 - largeur / 2;
  let y = g.y + g.h - 82;
  push();
  noStroke();
  fill(6, 12, 26, 225);
  rect(x, y, largeur, 22 + lignes.length * 17, 10);
  fill(255, 220, 90);
  textSize(11);
  textAlign(LEFT, TOP);
  lignes.forEach((l, i) => text(l, x + 12, y + 10 + i * 17, largeur - 24));
  pop();
}

function afficherResultatTest() {
  let r = resultatTest;
  afficherBanniere([
    `TEST sur la période cachée (jamais vue) : meilleur ${pourcent(r.meilleur)}, trader médian ${pourcent(r.median)}.`,
    `Acheter et garder : ${pourcent(r.acheterGarder)} · ${r.batBH} traders sur ${traders.length} font mieux · ${r.ruines} ruinés.`,
    marche.type === 'hasard' || marche.type === 'krach'
      ? 'Marché de pur hasard : si les gagnants de l\'entraînement échouent ici, c\'était de la chance.'
      : 'Marché avec motif : si les traders gagnent encore ici, ils ont appris quelque chose de réel.',
  ]);
}

// ---------------------------------------------------------------------------
// Souris, clavier, fenêtre
// ---------------------------------------------------------------------------
function mousePressed(event) {
  if (event && event.target && event.target.closest && event.target.closest('.panneau')) {
    return;
  }
  let record = 14;
  let trouve = null;
  traders.forEach((tr) => {
    let d = dist(mouseX, mouseY, tr.pos.x, tr.pos.y);
    if (d < record) {
      record = d;
      trouve = tr;
    }
  });
  if (trouve || mouseY < height - 290) {
    choisi = trouve;
  }
}

function keyPressed() {
  if (key === 'd' || key === 'D') {
    Vehicle.debug = !Vehicle.debug;
    debugCheckbox.checked(Vehicle.debug);
  } else if (key === 'p' || key === 'P') {
    enPause = !enPause;
  } else if (key === 's' || key === 'S') {
    enPause = true;
    unPas();
  } else if (key === 't' || key === 'T') {
    tester();
  } else if (key === 'n' || key === 'N') {
    nouveauMarche(floor(Math.random() * 100000));
  } else if (key === 'r' || key === 'R') {
    nouvellePopulation();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  // les pistes changent de place
  traders.forEach((tr, i) => {
    let z = zoneCourse();
    tr.pos.x = z.x + 20 + (i + 0.5) * ((z.w - 40) / traders.length);
  });
}
