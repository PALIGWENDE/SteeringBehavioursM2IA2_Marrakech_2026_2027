// 8-CourseVoitures : circuit et course de voitures.
// Inspiré des sketches 9 et 9b du professeur (circuits Perlin et LEGO, checkpoints)
// et de ses sketches 5-2 / 5-3 (path following de Reynolds), SANS réseau de neurones
// ni algorithme génétique : les voitures sont pilotées par les steering behaviors.
let circuit;
let voitures = [];
let panneau;
let debugCheckbox;

// réglages
let typeCircuit = 'perlin';
let largeurPiste = 110;
let complexite = 10;
let nbVoitures = 6;
let toursCourse = 3;
let vitesseMax = 5;
let forceMax = 0.5;
let poidsSuivi = 2;
let poidsSeparation = 1.2;
// 25 chez le prof (5-3) ; 60 testé en simulation : course ~3× plus rapide, moins de murs
let distancePrediction = 60;
let distanceDevant = 25;

// état de la course
let debutCourse = 0;
let dureeCompteARebours = 3000;
let ordreArrivee = [];

let couleursVoitures = ['#e63946', '#3a86ff', '#ffbe0b', '#06d6a0', '#ff006e', '#8338ec',
  '#fb5607', '#00b4d8', '#adb5bd', '#90be6d', '#f15bb5', '#fee440'];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  describe('Des voitures de course suivent un circuit avec le comportement de suivi de chemin de Reynolds.');

  circuit = new Circuit();
  genererCircuit();
  creerPanneau();
}

// ---------------------------------------------------------------------------
// Circuit et voitures
// ---------------------------------------------------------------------------
function genererCircuit() {
  if (typeCircuit === 'lego') {
    circuit.genererLego(complexite, largeurPiste);
  } else {
    circuit.genererPerlin(largeurPiste);
  }
  relancerCourse();
}

function relancerCourse() {
  voitures = [];
  for (let i = 0; i < nbVoitures; i++) {
    let place = circuit.placeDepart(i);
    let voiture = new Voiture(place.pos.x, place.pos.y, place.angle, i + 1, couleursVoitures[i % couleursVoitures.length]);
    voiture.prochainCheckpoint = circuit.indexCheckpointDepart;
    voitures.push(voiture);
  }
  appliquerReglagesVoitures();
  ordreArrivee = [];
  debutCourse = millis() + dureeCompteARebours;
}

function appliquerReglagesVoitures() {
  voitures.forEach((voiture) => {
    voiture.appliquerReglages(vitesseMax, forceMax);
    voiture.poidsSuivi = poidsSuivi;
    voiture.poidsSeparation = poidsSeparation;
    voiture.distancePrediction = distancePrediction;
    voiture.distanceDevant = distanceDevant;
  });
}

// ---------------------------------------------------------------------------
// Panneau de réglages
// ---------------------------------------------------------------------------
function creerPanneau() {
  panneau = new PanneauReglages('Réglages (cliquer pour replier)');

  panneau.ajouterGroupe('Circuit (algorithmes du prof)');
  panneau.ajouterMenuDeroulant('Type de circuit', [
    ['perlin', 'Perlin (version 9)'],
    ['lego', 'LEGO (version 9b)'],
  ], typeCircuit, (valeur) => {
    typeCircuit = valeur;
    genererCircuit();
  });
  panneau.ajouterCurseur('Largeur de piste', 50, 180, largeurPiste, 5, (valeur) => {
    largeurPiste = valeur;
    genererCircuit();
  });
  panneau.ajouterCurseur('Complexité (LEGO)', 1, 50, complexite, 1, (valeur) => {
    complexite = valeur;
    if (typeCircuit === 'lego') {
      genererCircuit();
    }
  });
  panneau.ajouterBouton('Nouveau circuit (N)', () => genererCircuit());

  panneau.ajouterGroupe('Course');
  panneau.ajouterCurseur('Nombre de voitures', 1, 12, nbVoitures, 1, (valeur) => {
    nbVoitures = valeur;
    relancerCourse();
  });
  panneau.ajouterCurseur('Tours', 1, 10, toursCourse, 1, (valeur) => {
    toursCourse = valeur;
  });
  panneau.ajouterCurseur('Vitesse max', 1, 12, vitesseMax, 0.5, (valeur) => {
    vitesseMax = valeur;
    appliquerReglagesVoitures();
  });
  panneau.ajouterCurseur('Force max (virage)', 0.05, 1.5, forceMax, 0.05, (valeur) => {
    forceMax = valeur;
    appliquerReglagesVoitures();
  });
  panneau.ajouterBouton('Relancer la course (R)', () => relancerCourse());

  panneau.ajouterGroupe('Steering behaviors (Reynolds)');
  panneau.ajouterCurseur('Poids suivi de chemin', 0, 5, poidsSuivi, 0.1, (valeur) => {
    poidsSuivi = valeur;
    appliquerReglagesVoitures();
  });
  panneau.ajouterCurseur('Poids séparation', 0, 5, poidsSeparation, 0.1, (valeur) => {
    poidsSeparation = valeur;
    appliquerReglagesVoitures();
  });
  panneau.ajouterCurseur('Prédiction (px)', 5, 80, distancePrediction, 1, (valeur) => {
    distancePrediction = valeur;
    appliquerReglagesVoitures();
  });
  panneau.ajouterCurseur('Cible devant (px)', 5, 80, distanceDevant, 1, (valeur) => {
    distanceDevant = valeur;
    appliquerReglagesVoitures();
  });

  panneau.ajouterGroupe('Affichage');
  debugCheckbox = panneau.ajouterCaseACocher('Mode debug (touche D)', Vehicle.debug, (coche) => {
    Vehicle.debug = coche;
  });
  panneau.ajouterCaseACocher('Design', Vehicle.design, (coche) => {
    Vehicle.design = coche;
    document.body.classList.toggle('sans-design', !coche);
    // le circuit pré-dessiné change d'apparence
    circuit.preparerRendu();
  });
}

// ---------------------------------------------------------------------------
// Boucle
// ---------------------------------------------------------------------------
function draw() {
  // le fond et la piste sont dans l'image pré-dessinée du circuit
  circuit.show();

  let courseLancee = millis() >= debutCourse;
  voitures.forEach((voiture) => {
    if (courseLancee) {
      voiture.applyBehaviors(circuit, voitures);
      voiture.update();
      voiture.verifierMurs(circuit);
      voiture.verifierCheckpoints(circuit);
      if (!voiture.arrivee && voiture.tours >= toursCourse) {
        voiture.arrivee = true;
        voiture.momentArrivee = millis() - debutCourse;
        ordreArrivee.push(voiture);
      }
    }
    voiture.show();
  });

  afficherClassement();
  if (!courseLancee) {
    afficherCompteARebours();
  }
  if (ordreArrivee.length > 0) {
    afficherVainqueur();
  }
  if (Vehicle.debug) {
    afficherFps();
  }
}

// ---------------------------------------------------------------------------
// Affichages
// ---------------------------------------------------------------------------

// classement : d'abord les arrivés (dans l'ordre), puis les autres selon leur progression
function classement() {
  let enCourse = voitures.filter((v) => !v.arrivee);
  enCourse.sort((a, b) => b.progression(circuit) - a.progression(circuit));
  return [...ordreArrivee, ...enCourse];
}

function formaterTemps(ms) {
  return ms === Infinity || ms === null ? '—' : `${(ms / 1000).toFixed(2)} s`;
}

function afficherClassement() {
  let liste = classement();
  let x = 16;
  let y = 16;
  let largeur = 300;
  let hauteur = 62 + liste.length * 20;
  let leader = liste[0];
  let tourLeader = leader ? min(leader.tours + 1, toursCourse) : 1;

  push();
  noStroke();
  fill(8, 14, 28, 200);
  rect(x, y, largeur, hauteur, 12);
  if (Vehicle.design) {
    textFont('Orbitron');
  }
  fill(62, 224, 255);
  textSize(14);
  text(`COURSE  ·  ${circuit.type === 'lego' ? 'LEGO' : 'PERLIN'}`, x + 14, y + 24);
  textFont('Inter');
  fill(200, 210, 225);
  textSize(12);
  text(`Tour ${tourLeader} / ${toursCourse}   ·   N : circuit  ·  R : relancer  ·  D : debug`, x + 14, y + 44);

  liste.forEach((voiture, i) => {
    let ly = y + 66 + i * 20;
    fill(voiture.couleur);
    circle(x + 22, ly - 4, 10);
    fill(255);
    textSize(13);
    textAlign(LEFT);
    let statut = voiture.arrivee ? 'arrivée' : `tour ${min(voiture.tours + 1, toursCourse)}`;
    text(`${i + 1}.  n°${voiture.numero}   ${statut}`, x + 34, ly);
    textAlign(RIGHT);
    fill(170, 185, 210);
    text(`meilleur : ${formaterTemps(voiture.meilleurTour)}`, x + largeur - 14, ly);
    textAlign(LEFT);
  });
  pop();
}

function afficherCompteARebours() {
  let reste = ceil((debutCourse - millis()) / 1000);
  push();
  textAlign(CENTER, CENTER);
  if (Vehicle.design) {
    textFont('Orbitron');
  }
  textSize(90);
  fill(255, 220, 0);
  stroke(0);
  strokeWeight(6);
  text(reste > 0 ? reste : 'GO', width / 2, height / 2);
  pop();
}

function afficherVainqueur() {
  let vainqueur = ordreArrivee[0];
  push();
  rectMode(CENTER);
  noStroke();
  fill(8, 14, 28, 210);
  rect(width / 2, 50, 420, 56, 12);
  fill(vainqueur.couleur);
  textAlign(CENTER, CENTER);
  if (Vehicle.design) {
    textFont('Orbitron');
  }
  textSize(20);
  text(`Victoire de la voiture n°${vainqueur.numero} !  (${formaterTemps(vainqueur.momentArrivee)})`, width / 2, 50);
  pop();
}

let fpsLisse = 60;
function afficherFps() {
  fpsLisse = lerp(fpsLisse, frameRate(), 0.05);
  push();
  noStroke();
  fill(0, 0, 0, 170);
  rect(5, height - 34, 140, 28, 6);
  fill(0, 255, 120);
  textSize(14);
  text(`${round(fpsLisse)} images/s`, 14, height - 15);
  pop();
}

// ---------------------------------------------------------------------------
// Clavier, fenêtre
// ---------------------------------------------------------------------------
function keyPressed() {
  if (key === 'd' || key === 'D') {
    Vehicle.debug = !Vehicle.debug;
    debugCheckbox.checked(Vehicle.debug);
  }
  if (key === 'n' || key === 'N') {
    genererCircuit();
  }
  if (key === 'r' || key === 'R') {
    relancerCourse();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  genererCircuit();
}
