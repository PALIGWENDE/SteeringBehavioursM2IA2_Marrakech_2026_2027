// 10-Boids : le flocking de Craig Reynolds (séparation, alignement, cohésion),
// inspiré du sketch 7-Boids du professeur (banc de poissons, requin, obstacles,
// souris = obstacle). Trois scénarios :
//   1. Banc libre   : flocking + confinement + évitement d'obstacles ; la souris fait peur
//   2. Requin       : un ou plusieurs requins chassent le banc (wander + seek, comme le prof)
//   3. Suivre       : le banc suit la souris (arrive) tout en restant groupé
let poissons = [];
let requins = [];
let obstacles = [];
let bulles = [];
let obstacleSouris;
let bruitages;
let fond;
let panneau;
let debugCheckbox;
let menuScenario;

// réglages (valeurs par défaut du prof en 7-Boids quand elles existent)
let scenario = '1';
let nbPoissons = 150;
let nbRequins = 1;
let nbManges = 0;
let reglages = {
  perception: 40,
  angle: 360,
  poidsAlignement: 1.5,
  poidsCohesion: 1,
  poidsSeparation: 3,
  poidsBords: 10,
  poidsEvitement: 15,
  poidsFuite: 5,
  margeFuite: 70,
  poidsSuivi: 0.6,
};
let reglagesRequin = {
  rayonDetection: 70,
  vitesse: 7,
};

let couleursPoissons = ['#ffbe0b', '#fb5607', '#ff006e', '#3a86ff', '#06d6a0', '#f15bb5', '#00b4d8', '#fee440'];

// clic sans glisser = obstacle ; glisser = des poissons (comme le prof)
let aGlisse = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  describe('Un banc de poissons nage en groupe (boids de Reynolds), évite les rochers et fuit un requin.');

  bruitages = new Bruitages();
  creerFond();
  obstacleSouris = new Obstacle(width / 2, height / 2, 30, true);
  for (let i = 0; i < 40; i++) {
    bulles.push(new Bulle());
  }
  recommencer();
  creerPanneau();
}

// ---------------------------------------------------------------------------
// Population
// ---------------------------------------------------------------------------
function recommencer() {
  poissons = [];
  for (let i = 0; i < nbPoissons; i++) {
    ajouterPoisson(random(60, width - 60), random(60, height - 60));
  }
  requins = [];
  if (scenario === '2') {
    for (let i = 0; i < nbRequins; i++) {
      ajouterRequin();
    }
  }
  nbManges = 0;
}

function ajouterPoisson(x, y) {
  poissons.push(new Poisson(x, y, random(couleursPoissons)));
}

function ajouterRequin() {
  let requin = new Requin(random(width), random(height));
  requin.rayonDetection = reglagesRequin.rayonDetection;
  requin.maxSpeed = reglagesRequin.vitesse;
  requins.push(requin);
}

function changerScenario(valeur) {
  scenario = valeur;
  menuScenario.selected(valeur);
  recommencer();
}

// ---------------------------------------------------------------------------
// Panneau
// ---------------------------------------------------------------------------
function creerPanneau() {
  panneau = new PanneauReglages('Réglages (cliquer pour replier)');

  panneau.ajouterGroupe('Scénario');
  menuScenario = panneau.ajouterMenuDeroulant('Scénario', [
    ['1', '1 · Banc libre'],
    ['2', '2 · Requin (prédateur)'],
    ['3', '3 · Le banc suit la souris'],
  ], scenario, (valeur) => changerScenario(valeur));
  panneau.ajouterCurseur('Nombre de poissons', 10, 400, nbPoissons, 10, (valeur) => {
    nbPoissons = valeur;
    recommencer();
  });
  panneau.ajouterCurseur('Requins (scénario 2)', 1, 4, nbRequins, 1, (valeur) => {
    nbRequins = valeur;
    if (scenario === '2') {
      recommencer();
    }
  });
  panneau.ajouterBouton('Recommencer (N)', () => recommencer());
  panneau.ajouterBouton('Effacer les rochers (C)', () => {
    obstacles = [];
  });

  panneau.ajouterGroupe('Boids (Reynolds)');
  panneau.ajouterMenuDeroulant('Voisinage', [
    ['cercle', 'Cercle (360°)'],
    ['arc', 'Arc de cercle (270°)'],
  ], 'cercle', (valeur) => {
    reglages.angle = valeur === 'cercle' ? 360 : 270;
  });
  panneau.ajouterCurseur('Rayon de perception', 15, 100, reglages.perception, 1, (valeur) => {
    reglages.perception = valeur;
  });
  panneau.ajouterCurseur('Poids alignement', 0, 4, reglages.poidsAlignement, 0.1, (valeur) => {
    reglages.poidsAlignement = valeur;
  });
  panneau.ajouterCurseur('Poids cohésion', 0, 4, reglages.poidsCohesion, 0.1, (valeur) => {
    reglages.poidsCohesion = valeur;
  });
  panneau.ajouterCurseur('Poids séparation', 0, 15, reglages.poidsSeparation, 0.1, (valeur) => {
    reglages.poidsSeparation = valeur;
  });
  panneau.ajouterCurseur('Poids bords', 0, 15, reglages.poidsBords, 1, (valeur) => {
    reglages.poidsBords = valeur;
  });
  panneau.ajouterCurseur('Poids évitement rochers', 0, 30, reglages.poidsEvitement, 1, (valeur) => {
    reglages.poidsEvitement = valeur;
  });
  panneau.ajouterCurseur('Vitesse max poissons', 1, 10, 5, 0.5, (valeur) => {
    poissons.forEach((p) => {
      p.maxSpeed = valeur;
    });
  });

  panneau.ajouterGroupe('Fuite, requin, souris');
  panneau.ajouterCurseur('Poids fuite', 0, 20, reglages.poidsFuite, 0.5, (valeur) => {
    reglages.poidsFuite = valeur;
  });
  panneau.ajouterCurseur('Marge de fuite (px)', 0, 150, reglages.margeFuite, 5, (valeur) => {
    reglages.margeFuite = valeur;
  });
  panneau.ajouterCurseur('Détection du requin', 30, 250, reglagesRequin.rayonDetection, 5, (valeur) => {
    reglagesRequin.rayonDetection = valeur;
    requins.forEach((r) => {
      r.rayonDetection = valeur;
    });
  });
  panneau.ajouterCurseur('Vitesse du requin', 2, 12, reglagesRequin.vitesse, 0.5, (valeur) => {
    reglagesRequin.vitesse = valeur;
    requins.forEach((r) => {
      r.maxSpeed = valeur;
    });
  });
  panneau.ajouterCurseur('Poids suivi souris (sc. 3)', 0, 3, reglages.poidsSuivi, 0.1, (valeur) => {
    reglages.poidsSuivi = valeur;
  });

  panneau.ajouterGroupe('Affichage');
  debugCheckbox = panneau.ajouterCaseACocher('Mode debug (touche D)', Vehicle.debug, (coche) => {
    Vehicle.debug = coche;
  });
  panneau.ajouterCaseACocher('Design', Vehicle.design, (coche) => {
    Vehicle.design = coche;
    document.body.classList.toggle('sans-design', !coche);
  });
  panneau.ajouterCaseACocher('Sons', bruitages.actif, (coche) => {
    bruitages.actif = coche;
  });
}

// ---------------------------------------------------------------------------
// Boucle
// ---------------------------------------------------------------------------
function draw() {
  if (Vehicle.design) {
    image(fond, 0, 0);
    bulles.forEach((b) => {
      b.applyBehaviors();
      b.update();
      b.show();
    });
  } else {
    background(0);
  }

  // l'obstacle souris suit le pointeur (scénarios 1 et 2)
  let sourisActive = scenario !== '3' && sourisDansCanvas();
  obstacleSouris.applyBehaviors(createVector(mouseX, mouseY));
  obstacleSouris.update();

  // menaces que les poissons fuient : requins + main (souris)
  let menaces = [...requins];
  if (sourisActive) {
    menaces.push(obstacleSouris);
  }
  let obstaclesEvites = sourisActive ? [...obstacles, obstacleSouris] : obstacles;
  let cibleSouris = scenario === '3' && sourisDansCanvas() ? createVector(mouseX, mouseY) : null;

  obstacles.forEach((o) => o.show());

  // toutes les forces d'abord, puis tous les déplacements (tous voient la même image)
  poissons.forEach((p) => p.applyBehaviors(poissons, obstaclesEvites, menaces, cibleSouris, reglages));
  requins.forEach((r) => {
    if (r.applyBehaviors(poissons, bruitages) !== null) {
      nbManges += 1;
    }
  });
  poissons = poissons.filter((p) => !p.mort);

  poissons.forEach((p) => p.update());
  requins.forEach((r) => {
    r.update();
    r.edges();
  });

  if (Vehicle.debug && poissons.length > 0) {
    // voisinage d'un seul poisson (le premier), sinon l'écran est illisible
    let p = poissons[0];
    p.dessinerVoisinage(reglages.perception * 2, reglages.angle, color(255, 255, 0, 25));
    p.dessinerVoisinage(reglages.perception, reglages.angle, color(0, 255, 255, 40));
  }
  poissons.forEach((p) => p.show());
  requins.forEach((r) => r.show());
  if (sourisActive) {
    obstacleSouris.show();
  }

  afficherInfos();
}

function sourisDansCanvas() {
  return mouseX > 0 && mouseX < width && mouseY > 0 && mouseY < height;
}

// ---------------------------------------------------------------------------
// Affichage
// ---------------------------------------------------------------------------

// fond marin dessiné une seule fois : dégradé + rayons de lumière + sable
function creerFond() {
  fond = createGraphics(width, height);
  fond.pixelDensity(1);
  let haut = color(18, 110, 160);
  let bas = color(4, 24, 52);
  for (let y = 0; y < height; y += 2) {
    fond.stroke(lerpColor(haut, bas, y / height));
    fond.strokeWeight(2);
    fond.line(0, y, width, y);
  }
  fond.noStroke();
  for (let i = 0; i < 7; i++) {
    let x = random(width);
    fond.fill(255, 255, 255, 10);
    fond.quad(x, 0, x + random(60, 140), 0, x + random(200, 400), height, x + random(-100, 80), height);
  }
  fond.fill(40, 36, 30, 160);
  fond.beginShape();
  fond.vertex(0, height);
  for (let x = 0; x <= width; x += 40) {
    fond.vertex(x, height - 18 - noise(x * 0.01) * 30);
  }
  fond.vertex(width, height);
  fond.endShape(CLOSE);
}

function afficherInfos() {
  let x = 16;
  let y = 16;
  let titres = { 1: 'BANC LIBRE', 2: 'REQUIN', 3: 'LE BANC SUIT LA SOURIS' };
  let aides = {
    1: 'La main (souris) fait peur au banc.',
    2: 'Le requin erre (wander) et fonce (seek) sur le poisson le plus proche.',
    3: 'Chaque poisson fait arrive vers la souris en restant groupé.',
  };
  push();
  noStroke();
  fill(4, 16, 34, 200);
  rect(x, y, 450, 104, 12);
  if (Vehicle.design) {
    textFont('Orbitron');
  }
  fill(120, 230, 255);
  textSize(14);
  text(`BOIDS  ·  ${titres[scenario]}`, x + 14, y + 24);
  textFont('Inter');
  textSize(12);
  fill(220);
  let ligne = `Poissons : ${poissons.length}`;
  if (scenario === '2') {
    ligne += `   ·   mangés : ${nbManges}   ·   requins : ${requins.length}`;
  }
  text(ligne, x + 14, y + 46);
  fill(170, 200, 225);
  text(aides[scenario], x + 14, y + 66);
  text('Clic : rocher · glisser : poissons · 1/2/3 · D · N · C · T', x + 14, y + 86);
  pop();

  if (Vehicle.debug) {
    push();
    noStroke();
    fill(0, 0, 0, 170);
    rect(5, height - 34, 140, 28, 6);
    fill(0, 255, 120);
    textSize(14);
    text(`${round(frameRate())} images/s`, 14, height - 15);
    pop();
  }
}

// ---------------------------------------------------------------------------
// Souris, clavier, fenêtre
// ---------------------------------------------------------------------------
function surLePanneau(event) {
  return event && event.target && event.target.closest && event.target.closest('.panneau');
}

function mousePressed(event) {
  aGlisse = false;
}

function mouseDragged(event) {
  if (surLePanneau(event) || !sourisDansCanvas()) {
    return;
  }
  aGlisse = true;
  ajouterPoisson(mouseX + random(-5, 5), mouseY + random(-5, 5));
}

function mouseReleased(event) {
  if (aGlisse || surLePanneau(event) || !sourisDansCanvas()) {
    return;
  }
  // un rocher de taille aléatoire (TODO du prof : random(20, 100))
  obstacles.push(new Obstacle(mouseX, mouseY, random(20, 60)));
}

function keyPressed() {
  if (key === 'd' || key === 'D') {
    Vehicle.debug = !Vehicle.debug;
    debugCheckbox.checked(Vehicle.debug);
  } else if (key === 'n' || key === 'N') {
    recommencer();
  } else if (key === 'c' || key === 'C') {
    obstacles = [];
  } else if (key === 't' || key === 'T') {
    // tailles au hasard (touche r du prof)
    poissons.forEach((p) => {
      p.r = random(6, 14);
    });
  } else if (key === '1' || key === '2' || key === '3') {
    changerScenario(key);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  creerFond();
}
