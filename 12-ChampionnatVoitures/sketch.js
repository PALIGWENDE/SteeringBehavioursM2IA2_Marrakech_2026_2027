// 12-ChampionnatVoitures : course entre les MEILLEURS cerveaux de chaque catégorie
// (nombre de neurones x fonction d'activation), entraînés dans 11-VoituresNeurones.
// Les cerveaux sont dans champions.js (CHAMPIONS). Les manches se courent sur des circuits
// de plus en plus complexes, jamais vus pendant l'entraînement. Les voitures conduisent
// avec leur réseau de neurones et les comportements tourner / accélérer / freiner de Vehicle.
// Clic sur une voiture (ou sur son nom) : ses neurones et sa fonction d'activation en direct.

const MANCHES = [
  { nom: 'Initiation', type: 'lego', complexite: 8, largeur: 110, graine: 1001 },
  { nom: 'Sinueux', type: 'lego', complexite: 18, largeur: 100, graine: 1002 },
  { nom: 'Technique', type: 'lego', complexite: 28, largeur: 95, graine: 1003 },
  { nom: 'Labyrinthe', type: 'lego', complexite: 40, largeur: 90, graine: 1004 },
  { nom: 'Extrême', type: 'lego', complexite: 50, largeur: 80, graine: 1005 },
  { nom: 'Perlin (prof v9)', type: 'perlin', complexite: 0, largeur: 100, graine: 1006 },
];

const NOMS_FONCTIONS = { sigmoid: 'sigmoïde', relu: 'ReLU', tanh: 'tanh' };

let circuit;
let voitures = [];
let championnat;
let panneau;
let debugCheckbox;
let menuManche;
let infoClassement;
let casesParticipants = {};

let fiches = {};
// tous les cerveaux disponibles (champions de Claude + garage)
let LISTE = CHAMPIONS.map((c) => ({ ...c, origine: 'claude' }));
let participants = [];
let voitureChoisie = null;
let etat = 'course';
let momentFin = 0;
let enPause = false;
let reglages = { cycles: 1, tours: 2, enchainer: true, noms: true, rayons: false };
// zones cliquables du classement en direct
let lignesClassement = [];

let couleurs = [[255, 190, 11], [58, 134, 255], [255, 0, 110], [6, 214, 160], [131, 56, 236], [251, 86, 7],
  [0, 180, 216], [241, 91, 181], [254, 228, 64], [144, 190, 109], [255, 255, 255], [255, 120, 80]];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  describe('Championnat de voitures pilotées par des réseaux de neurones de différentes catégories.');
  tf.setBackend('cpu');

  // les champions entraînés par Claude (champions.js) + ceux du garage de 11
  // (même navigateur, même serveur : le garage est partagé), marqués « (toi) »
  let garage = new Garage();
  Object.values(garage.cerveaux).forEach((c) => {
    LISTE.push({ ...c, nom: `${c.nom} (toi)`, origine: 'garage' });
  });
  LISTE.forEach((c, i) => {
    fiches[c.nom] = c;
    c.couleur = couleurs[i % couleurs.length];
  });
  participants = LISTE.map((c) => c.nom);
  circuit = new Circuit();
  championnat = new Championnat(MANCHES);
  creerPanneau();
  nouveauChampionnat();
}

// ---------------------------------------------------------------------------
// Championnat et manches
// ---------------------------------------------------------------------------
function nouveauChampionnat() {
  participants = LISTE.map((c) => c.nom).filter((nom) => !casesParticipants[nom] || casesParticipants[nom].checked());
  championnat.recommencer(participants);
  lancerManche();
}

function libererVoitures() {
  voitureChoisie = null;
  voitures.forEach((v) => v.dispose());
  voitures = [];
}

// catégorie lisible : "ReLU · 6 → 8 → 2"
function categorie(fiche) {
  let entrees = fiche.capteurs.nbRayons + (fiche.capteurs.vitesse ? 1 : 0);
  return `${NOMS_FONCTIONS[fiche.activation]} · ${[entrees, ...fiche.couches, 2].join(' → ')}`;
}

function lancerManche() {
  let manche = championnat.mancheCourante();
  libererVoitures();
  circuit.distanceVue = max(participants.map((nom) => fiches[nom].capteurs.distanceVue));
  randomSeed(manche.graine);
  noiseSeed(manche.graine);
  if (manche.type === 'lego') {
    circuit.genererLego(manche.complexite, manche.largeur);
  } else {
    circuit.genererPerlin(manche.largeur);
  }
  randomSeed(floor(Math.random() * 1000000));

  // l'ordre sur la grille de départ change à chaque manche (le dernier part devant)
  let ordre = championnat.indexManche === 0 ? participants.slice()
    : championnat.classementGeneral().map((l) => l.nom).filter((n) => participants.includes(n)).reverse();
  ordre.forEach((nom, k) => {
    let fiche = fiches[nom];
    let entrees = fiche.capteurs.nbRayons + (fiche.capteurs.vitesse ? 1 : 0);
    let cerveau = NeuralNetwork.depuisPoids(entrees, fiche.couches, fiche.activation, fiche.poids);
    let place = circuit.placeDepart(k);
    let v = new VoitureNeurones(place.pos.x, place.pos.y, place.angle, fiche.capteurs, cerveau, 6, 0.5);
    cerveau.dispose();
    v.pilotage = fiche.pilotage || 'pedales';
    v.nom = nom;
    v.couleur = fiche.couleur;
    v.couleurPropre = true;
    v.toursAFaire = reglages.tours;
    v.checkpointIndex = circuit.indexCheckpointDepart;
    voitures.push(v);
  });
  etat = 'course';
  if (menuManche) {
    menuManche.selected(String(championnat.indexManche));
  }
}

function simulerUnPas() {
  voitures.forEach((v) => {
    v.applyBehaviors(circuit);
    v.update();
    v.checkCheckpoints(circuit.checkpoints, circuit.indexCheckpointDepart);
    v.checkCollisions(circuit);
  });
  if (voitures.every((v) => v.dead)) {
    championnat.enregistrerManche(voitures);
    etat = championnat.termine() && championnat.indexManche === MANCHES.length - 1 ? 'fini' : 'resultats';
    momentFin = millis();
    mettreAJourClassementPanneau();
  }
}

function mancheSuivante() {
  if (championnat.mancheSuivante()) {
    lancerManche();
  } else {
    etat = 'fini';
  }
}

// ---------------------------------------------------------------------------
// Panneau
// ---------------------------------------------------------------------------
function creerPanneau() {
  panneau = new PanneauReglages('Championnat (cliquer pour replier)');

  panneau.ajouterGroupe('Championnat');
  panneau.ajouterTexte('Les meilleurs cerveaux de chaque catégorie (neurones × fonction d\'activation), ' +
    'entraînés par Claude dans 11-VoituresNeurones, courent sur des circuits <b>jamais vus</b>, de plus en plus ' +
    'complexes. Points : 25, 18, 15, 12, 10, 8, 6, 4, 2, 1. <b>Clique une voiture</b> pour voir ses neurones.');
  menuManche = panneau.ajouterMenuDeroulant('Manche', MANCHES.map((m, i) => [String(i), `${i + 1}. ${m.nom}`]), '0', (valeur) => {
    championnat.indexManche = int(valeur);
    lancerManche();
  });
  panneau.ajouterBouton('Recommencer le championnat', () => nouveauChampionnat());
  panneau.ajouterBouton('Relancer la manche (R)', () => lancerManche());
  panneau.ajouterBouton('Manche suivante (N)', () => mancheSuivante());
  panneau.ajouterCaseACocher('Enchaîner les manches automatiquement', reglages.enchainer, (coche) => {
    reglages.enchainer = coche;
  });
  panneau.ajouterCurseur('Tours par manche', 1, 5, reglages.tours, 1, (valeur) => {
    reglages.tours = valeur;
  });
  panneau.ajouterCurseur('Accélération (cycles / image)', 1, 20, reglages.cycles, 1, (valeur) => {
    reglages.cycles = valeur;
  });
  panneau.ajouterBouton('Pause / reprise (P)', () => {
    enPause = !enPause;
  });

  panneau.ajouterGroupe('Classement général');
  infoClassement = panneau.ajouterTexte('');

  panneau.ajouterGroupe('Participants (appliqué au prochain championnat)');
  LISTE.forEach((c) => {
    casesParticipants[c.nom] = panneau.ajouterCaseACocher(`${c.nom} — ${categorie(c)}`, true, () => {});
  });
  panneau.ajouterTexte('Les cerveaux « (toi) » viennent de ton garage (rubrique 🧠 Entraînement). ' +
    'Recharge la page après en avoir rangé de nouveaux.');

  panneau.ajouterGroupe('Affichage');
  debugCheckbox = panneau.ajouterCaseACocher('Mode debug (touche D)', Vehicle.debug, (coche) => {
    Vehicle.debug = coche;
  });
  panneau.ajouterCaseACocher('Noms au-dessus des voitures', reglages.noms, (coche) => {
    reglages.noms = coche;
  });
  panneau.ajouterCaseACocher('Rayons de toutes les voitures', reglages.rayons, (coche) => {
    reglages.rayons = coche;
  });
  panneau.ajouterCaseACocher('Design', Vehicle.design, (coche) => {
    Vehicle.design = coche;
    document.body.classList.toggle('sans-design', !coche);
    circuit.preparerRendu();
  });
  mettreAJourClassementPanneau();
}

function mettreAJourClassementPanneau() {
  if (!infoClassement) {
    return;
  }
  let lignes = championnat.classementGeneral().map((l, i) =>
    `${i + 1}. <b>${l.nom}</b> — ${l.points} pts${l.victoires > 0 ? ` (${l.victoires} victoire${l.victoires > 1 ? 's' : ''})` : ''}`
    + ` <span style="opacity:.7">${categorie(fiches[l.nom])}</span>`);
  let faites = championnat.resultats.filter((r) => r).length;
  infoClassement.html(`Après ${faites} manche${faites > 1 ? 's' : ''} sur ${MANCHES.length} :<br>${lignes.join('<br>')}`);
}

// ---------------------------------------------------------------------------
// Boucle
// ---------------------------------------------------------------------------
function draw() {
  if (etat === 'course' && !enPause) {
    for (let n = 0; n < reglages.cycles && etat === 'course'; n++) {
      simulerUnPas();
    }
  } else if (etat === 'resultats' && reglages.enchainer && !enPause && millis() - momentFin > 6000) {
    mancheSuivante();
  }

  circuit.show();
  voitures.forEach((v) => {
    if (v !== voitureChoisie) {
      v.show(reglages.rayons);
    }
  });
  if (voitureChoisie) {
    voitureChoisie.show(true);
    push();
    noFill();
    stroke(0, 220, 255);
    strokeWeight(2);
    circle(voitureChoisie.pos.x, voitureChoisie.pos.y, 34);
    pop();
  }
  if (reglages.noms) {
    voitures.forEach((v) => {
      if (!v.dead) {
        dessinerNom(v);
      }
    });
  }

  afficherManche();
  afficherClassementDirect();
  if (voitureChoisie) {
    let y = height - 276;
    dessinerReseau(voitureChoisie, 16, y, 360, 260);
    dessinerFonctionActivation(voitureChoisie, 388, y, 300, 260);
    if (width > 1350) {
      afficherFiche(voitureChoisie, 700, y, 270, 260);
    }
  }
  if (etat === 'resultats' || etat === 'fini') {
    afficherResultats();
  }
}

// ---------------------------------------------------------------------------
// Affichages
// ---------------------------------------------------------------------------
function dessinerNom(v) {
  push();
  textSize(10);
  textAlign(CENTER, BOTTOM);
  noStroke();
  let l = textWidth(v.nom) + 8;
  fill(0, 0, 0, 150);
  rect(v.pos.x - l / 2, v.pos.y - 27, l, 14, 3);
  fill(v.couleur[0], v.couleur[1], v.couleur[2]);
  text(v.nom, v.pos.x, v.pos.y - 15);
  pop();
}

function afficherManche() {
  let manche = championnat.mancheCourante();
  let temps = voitures.length > 0 ? max(voitures.map((v) => v.frameCount)) / 60 : 0;
  let texte = `MANCHE ${championnat.indexManche + 1} / ${MANCHES.length}  ·  ${manche.nom.toUpperCase()}`;
  let detail = `${manche.type === 'lego' ? 'LEGO complexité ' + manche.complexite : 'Perlin'} · largeur ${manche.largeur} · ` +
    `${reglages.tours} tour${reglages.tours > 1 ? 's' : ''} · ${nf(temps, 1, 1)} s${enPause ? ' · PAUSE' : ''}`;
  push();
  textAlign(CENTER, TOP);
  noStroke();
  let largeur = 440;
  fill(6, 12, 26, 210);
  rect(width / 2 - largeur / 2 - 150, 12, largeur, 50, 12);
  if (Vehicle.design) {
    textFont('Orbitron');
  }
  fill(120, 230, 255);
  textSize(14);
  text(texte, width / 2 - 150, 20);
  textFont('Inter');
  fill(200, 210, 225);
  textSize(11);
  text(detail, width / 2 - 150, 41);
  pop();
}

// classement de la course en direct (cliquable)
function afficherClassementDirect() {
  let x = 16;
  let y = 16;
  let largeur = 330;
  let classement = Championnat.classer(voitures);
  let hauteur = 34 + classement.length * 22;
  lignesClassement = [];
  push();
  noStroke();
  fill(6, 12, 26, 210);
  rect(x, y, largeur, hauteur, 12);
  fill(120, 230, 255);
  textSize(12);
  textAlign(LEFT, BASELINE);
  text('Course en direct (clique un nom)', x + 12, y + 20);
  classement.forEach((v, i) => {
    let ly = y + 34 + i * 22;
    lignesClassement.push({ y0: ly, y1: ly + 22, voiture: v });
    if (v === voitureChoisie) {
      fill(0, 220, 255, 40);
      rect(x + 4, ly, largeur - 8, 21, 5);
    }
    fill(v.couleur[0], v.couleur[1], v.couleur[2]);
    circle(x + 20, ly + 11, 10);
    fill(v.dead && !v.finished ? 130 : 235);
    textSize(12);
    text(`${i + 1}. ${v.nom}`, x + 32, ly + 15);
    textAlign(RIGHT, BASELINE);
    textSize(11);
    let statut;
    if (v.finished) {
      statut = `arrivée ${nf(v.frameCount / 60, 1, 1)} s`;
    } else if (v.dead) {
      statut = `abandon (${v.causeMort})`;
    } else {
      let pedale = v.pedale < -0.05 ? '◼ frein' : v.pedale > 0.05 ? '▲ gaz' : '·';
      statut = `tour ${min(v.laps + 1, v.toursAFaire)} · ${nf(v.vel.mag(), 1, 1)} · ${pedale}`;
    }
    fill(v.pedale < -0.05 && !v.dead ? color(255, 110, 110) : color(170, 190, 215));
    text(statut, x + largeur - 12, ly + 15);
    textAlign(LEFT, BASELINE);
  });
  pop();
}

function afficherFiche(v, x, y, largeur, hauteur) {
  let fiche = fiches[v.nom];
  push();
  noStroke();
  fill(6, 12, 26, 215);
  rect(x, y, largeur, hauteur, 12);
  fill(v.couleur[0], v.couleur[1], v.couleur[2]);
  textSize(14);
  textAlign(LEFT, TOP);
  text(v.nom, x + 12, y + 10);
  textSize(11);
  fill(210);
  let lignes = [
    `Catégorie : ${categorie(fiche)}`,
    `${fiche.parametres} paramètres · ${fiche.capteurs.nbRayons} rayons, ${fiche.capteurs.angleVue}°, ${fiche.capteurs.distanceVue} px`,
    fiche.origine === 'garage' ? `Entraîné par toi (11) : ${(fiche.infos && (fiche.infos.programme || fiche.infos.circuit)) || ''}`
      : `Entraîné par Claude : ${fiche.entrainement.generations} générations`,
    fiche.evaluation ? `Test sur circuits inconnus : ${fiche.evaluation.filter((e) => e.arrivee).length} / ${fiche.evaluation.length} réussis`
      : `Pilotage : ${fiche.pilotage === 'prof' ? 'poussée (prof 9b)' : 'volant + pédales'}`,
    '',
    v.finished ? `Arrivée en ${nf(v.frameCount / 60, 1, 1)} s` : v.dead ? `Abandon : ${v.causeMort}` : `En course : tour ${min(v.laps + 1, v.toursAFaire)} / ${v.toursAFaire}`,
    `Vitesse ${nf(v.vel.mag(), 1, 2)} / ${v.maxSpeed}`,
  ];
  lignes.forEach((l, i) => text(l, x + 12, y + 34 + i * 17, largeur - 24));

  // jauges : volant et pédale (sorties du réseau)
  let virage = (v.dernieresSorties[0] - 0.5) * 2;
  let pedale = v.dernieresSorties[1] * 2 - 1;
  let jy = y + hauteur - 58;
  [[`volant ${virage < 0 ? '←' : '→'}`, virage, color(120, 230, 255)], [pedale < 0 ? 'FREIN' : 'accélérateur', pedale, pedale < 0 ? color(255, 90, 90) : color(62, 255, 139)]].forEach(([nom, valeur, c], k) => {
    let ly = jy + k * 24;
    fill(170, 190, 215);
    text(nom, x + 12, ly);
    fill(40, 50, 70);
    let bx = x + 110;
    let bl = largeur - 124;
    rect(bx, ly, bl, 10, 3);
    fill(c);
    let milieu = bx + bl / 2;
    rect(min(milieu, milieu + valeur * bl / 2), ly, abs(valeur) * bl / 2, 10, 3);
  });
  pop();
}

function afficherResultats() {
  let r = championnat.resultats[championnat.indexManche];
  if (!r) {
    return;
  }
  let general = championnat.classementGeneral();
  let largeur = 560;
  let x = width / 2 - largeur / 2 - 150;
  let y = 80;
  let hauteur = 70 + max(r.lignes.length, general.length) * 20;
  push();
  noStroke();
  fill(6, 12, 26, 235);
  rect(x, y, largeur, hauteur, 14);
  textAlign(LEFT, BASELINE);
  if (Vehicle.design) {
    textFont('Orbitron');
  }
  fill(255, 220, 90);
  textSize(15);
  let titre = etat === 'fini' ? `FIN DU CHAMPIONNAT — VAINQUEUR : ${general[0].nom}` : `Résultats : ${r.manche.nom}`;
  text(titre, x + 16, y + 28);
  textFont('Inter');
  textSize(11);
  fill(130, 150, 175);
  text('Manche', x + 16, y + 50);
  text('Classement général', x + 300, y + 50);
  textSize(12);
  r.lignes.forEach((l, i) => {
    let ly = y + 70 + i * 20;
    let c = fiches[l.nom].couleur;
    fill(c[0], c[1], c[2]);
    text(`${l.position}. ${l.nom}`, x + 16, ly);
    fill(200);
    text(l.arrivee ? `${nf(l.temps, 1, 1)} s` : `abandon`, x + 150, ly);
    fill(255, 220, 90);
    text(`+${l.points}`, x + 230, ly);
  });
  general.forEach((l, i) => {
    let ly = y + 70 + i * 20;
    let c = fiches[l.nom].couleur;
    fill(c[0], c[1], c[2]);
    text(`${i + 1}. ${l.nom}`, x + 300, ly);
    fill(255, 220, 90);
    text(`${l.points} pts`, x + 430, ly);
    fill(130, 150, 175);
    textSize(10);
    text(NOMS_FONCTIONS[fiches[l.nom].activation], x + 490, ly);
    textSize(12);
  });
  if (etat === 'resultats') {
    fill(130, 150, 175);
    textSize(11);
    text(reglages.enchainer ? 'Manche suivante dans quelques secondes… (N pour y aller)' : 'N : manche suivante', x + 16, y + hauteur - 10);
  }
  pop();
}

// ---------------------------------------------------------------------------
// Souris, clavier, fenêtre
// ---------------------------------------------------------------------------
function mousePressed(event) {
  if (event && event.target && event.target.closest && event.target.closest('.panneau')) {
    return;
  }
  // clic sur une ligne du classement en direct
  if (mouseX >= 16 && mouseX <= 346) {
    let ligne = lignesClassement.find((l) => mouseY >= l.y0 && mouseY < l.y1);
    if (ligne) {
      voitureChoisie = ligne.voiture;
      return;
    }
  }
  // clic sur une voiture
  let record = 25;
  let choisie = null;
  voitures.forEach((v) => {
    let d = dist(mouseX, mouseY, v.pos.x, v.pos.y);
    if (!v.dead && d < record) {
      record = d;
      choisie = v;
    }
  });
  if (choisie || mouseY < height - 290) {
    voitureChoisie = choisie;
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
    if (etat === 'course') {
      simulerUnPas();
    }
  } else if (key === 'n' || key === 'N') {
    mancheSuivante();
  } else if (key === 'r' || key === 'R') {
    lancerManche();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  lancerManche();
}
