// 7-Specification : basé sur 1-Seek, voir 1-Specification.md
let vehicles = [];
let targets = [];
let degrade;
let panneau;
let debugCheckbox;
// musique jouée quand une cible est atteinte
let sonCapture;

// réglages courants (appliqués aussi aux nouveaux vaisseaux)
let nbVaisseaux = 20;
let vitesseMax = 4;
let accelerationMax = 0.1;
// Tâche 3 : une seule cible par défaut
let nbCibles = 1;
// les cibles peuvent fuir les vaisseaux
let ciblesFuient = true;
let distancePanique = 120;
let vitesseMaxCibles = 3.5;
let forceFuiteCibles = 0.2;

// Scénarios (menu déroulant)
//   1 : les vaisseaux suivent la souris
//   2 : chaque vaisseau se déplace au hasard (direction changée toutes les 4 s) ;
//       dès qu'UN vaisseau voit une cible, TOUS foncent vers cette même cible
//   3 : chaque vaisseau se déplace au hasard et suit SA propre cible quand il en voit une
let scenario = 1;
// cible commune poursuivie par tous les vaisseaux (scénario 2), null sinon
let cibleCommune = null;
let rayonVision = 200;
let angleVision = 120;
let dureeChangementDirection = 4;

function setup() {
  createCanvas(windowWidth, windowHeight);
  describe('Des triangles bleus suivent la souris ou errent et foncent sur des cercles rouges qui rebondissent, selon le scénario choisi.');

  ajusterNombreDeCibles(nbCibles);
  degrade = new DegradeArcEnCiel(width / 2, height / 2);
  sonCapture = new SonCapture();
  ajusterNombreDeVaisseaux(nbVaisseaux);

  creerPanneau();
}

function creerPanneau() {
  panneau = new PanneauReglages('Réglages (cliquer pour replier)');

  // Menu déroulant des scénarios
  panneau.ajouterGroupe('Scénario');
  panneau.ajouterMenuDeroulant('Scénario', [
    [1, '1 - Les vaisseaux suivent la souris'],
    [2, '2 - Aléatoire, puis tous vers la cible vue'],
    [3, '3 - Aléatoire, chaque vaisseau suit sa cible'],
  ], scenario, (valeur) => {
    scenario = Number(valeur);
    cibleCommune = null;
    vehicles.forEach((vehicle) => {
      vehicle.cibleSuivie = null;
    });
  });
  panneau.ajouterCurseur('Distance de vision', 20, 600, rayonVision, 10, (valeur) => {
    rayonVision = valeur;
    vehicles.forEach((vehicle) => {
      vehicle.rayonVision = rayonVision;
    });
  });
  panneau.ajouterCurseur('Angle de vision (°)', 10, 360, angleVision, 5, (valeur) => {
    angleVision = valeur;
    vehicles.forEach((vehicle) => {
      vehicle.angleVision = angleVision;
    });
  });
  panneau.ajouterCurseur('Changement direction (s)', 0.5, 10, dureeChangementDirection, 0.5, (valeur) => {
    dureeChangementDirection = valeur;
    vehicles.forEach((vehicle) => {
      vehicle.dureeChangementDirection = dureeChangementDirection;
    });
  });

  panneau.ajouterGroupe('Vaisseaux');
  panneau.ajouterCurseur('Nombre de vaisseaux', 1, 200, nbVaisseaux, 1, (valeur) => {
    nbVaisseaux = valeur;
    ajusterNombreDeVaisseaux(nbVaisseaux);
  });
  panneau.ajouterCurseur('Vitesse max', 0, 20, vitesseMax, 0.01, (valeur) => {
    vitesseMax = valeur;
    vehicles.forEach((vehicle) => {
      vehicle.maxSpeed = vitesseMax;
    });
  });
  panneau.ajouterCurseur('Accélération max', 0, 10, accelerationMax, 0.01, (valeur) => {
    accelerationMax = valeur;
    vehicles.forEach((vehicle) => {
      vehicle.maxForce = accelerationMax;
    });
  });

  // Tâche 3 : nombre de cibles qui rebondissent
  panneau.ajouterCurseur('Nombre de cibles', 1, 20, nbCibles, 1, (valeur) => {
    nbCibles = valeur;
    ajusterNombreDeCibles(nbCibles);
  });

  // checkbox synchronisée avec la touche D
  debugCheckbox = panneau.ajouterCaseACocher('Mode debug (touche D)', Vehicle.debug, (coche) => {
    Vehicle.debug = coche;
  });

  // Les cibles peuvent fuir les vaisseaux
  panneau.ajouterGroupe('Cibles');
  panneau.ajouterCaseACocher('Les cibles fuient les vaisseaux', ciblesFuient, (coche) => {
    ciblesFuient = coche;
  });
  panneau.ajouterCurseur('Distance de panique', 20, 400, distancePanique, 10, (valeur) => {
    distancePanique = valeur;
    targets.forEach((cible) => {
      cible.distancePanique = distancePanique;
    });
  });
  panneau.ajouterCurseur('Vitesse max cibles', 0.5, 15, vitesseMaxCibles, 0.5, (valeur) => {
    vitesseMaxCibles = valeur;
    targets.forEach((cible) => {
      cible.maxSpeed = vitesseMaxCibles;
    });
  });
  panneau.ajouterCurseur('Force de fuite', 0.01, 1, forceFuiteCibles, 0.01, (valeur) => {
    forceFuiteCibles = valeur;
    targets.forEach((cible) => {
      cible.maxForce = forceFuiteCibles;
    });
  });

  // musique quand une cible est atteinte
  panneau.ajouterCaseACocher('Musique quand une cible est atteinte', sonCapture.actif, (coche) => {
    sonCapture.actif = coche;
    userStartAudio();
  });
  panneau.ajouterCurseur('Volume', 0, 1, sonCapture.volume, 0.05, (valeur) => {
    sonCapture.volume = valeur;
  });

  // Tâche 2 : réglages du dégradé arc-en-ciel
  panneau.ajouterGroupe('Dégradé arc-en-ciel');
  panneau.ajouterCurseur('Rayon', 50, 1200, degrade.rayon, 10, (valeur) => {
    degrade.rayon = valeur;
  });
  panneau.ajouterCurseur('Nombre de couleurs', 2, 14, degrade.nbCouleurs, 1, (valeur) => {
    degrade.nbCouleurs = valeur;
  });
  panneau.ajouterCurseur('Vitesse des couleurs', 0, 10, degrade.vitesseCouleurs, 0.1, (valeur) => {
    degrade.vitesseCouleurs = valeur;
  });
  panneau.ajouterCurseur('Pulsation (ampleur)', 0, 0.5, degrade.amplitudePulsation, 0.01, (valeur) => {
    degrade.amplitudePulsation = valeur;
  });
  panneau.ajouterCurseur('Pulsation (vitesse)', 0, 10, degrade.vitessePulsation, 0.1, (valeur) => {
    degrade.vitessePulsation = valeur;
  });
  panneau.ajouterCurseur('Opacité', 0, 1, degrade.opacite, 0.01, (valeur) => {
    degrade.opacite = valeur;
  });
  panneau.ajouterCurseur('Réactivité (suivi)', 1, 40, degrade.maxSpeed, 1, (valeur) => {
    degrade.maxSpeed = valeur;
  });
}

// ajoute ou retire des vaisseaux pour en avoir exactement "nombre"
function ajusterNombreDeVaisseaux(nombre) {
  while (vehicles.length < nombre) {
    let vehicle = new Vaisseau(random(width), random(height));
    vehicle.maxSpeed = vitesseMax;
    vehicle.maxForce = accelerationMax;
    vehicle.rayonVision = rayonVision;
    vehicle.angleVision = angleVision;
    vehicle.dureeChangementDirection = dureeChangementDirection;
    vehicles.push(vehicle);
  }
  if (vehicles.length > nombre) {
    vehicles.splice(nombre);
  }
}

// ajoute ou retire des cibles pour en avoir exactement "nombre"
function ajusterNombreDeCibles(nombre) {
  while (targets.length < nombre) {
    let cible = new Target(random(50, width - 50), random(50, height - 50));
    cible.distancePanique = distancePanique;
    cible.maxSpeed = vitesseMaxCibles;
    cible.maxForce = forceFuiteCibles;
    targets.push(cible);
  }
  if (targets.length > nombre) {
    targets.splice(nombre);
  }
}

// Scénarios 2 et 3 : une cible touchée par un vaisseau disparaît et réapparaît ailleurs.
// Les vaisseaux qui la poursuivaient la "perdent" et recommencent à errer.
function gererCiblesTouchees() {
  targets.forEach((cible) => {
    if (vehicles.some((vehicle) => vehicle.touche(cible))) {
      sonCapture.jouer();
      cible.reapparaitre();
      if (cible === cibleCommune) {
        cibleCommune = null;
      }
      vehicles.forEach((vehicle) => {
        if (vehicle.cibleSuivie === cible) {
          vehicle.cibleSuivie = null;
        }
      });
    }
  });
}

// Scénario 2 (couche "action selection" du groupe) : choisit la cible commune.
// Si aucune cible commune, la première cible vue par un vaisseau le devient.
function mettreAJourCibleCommune() {
  // la cible a pu être supprimée avec le curseur
  if (cibleCommune !== null && !targets.includes(cibleCommune)) {
    cibleCommune = null;
  }

  if (cibleCommune === null) {
    let vaisseauQuiVoit = vehicles.find((vehicle) => vehicle.cibleVisibleLaPlusProche(targets) !== null);
    if (vaisseauQuiVoit) {
      cibleCommune = vaisseauQuiVoit.cibleVisibleLaPlusProche(targets);
    }
  }
}

// anneau orange autour de la cible commune
function dessinerCibleCommune() {
  if (cibleCommune === null) {
    return;
  }
  push();
  noFill();
  stroke('orange');
  strokeWeight(3);
  circle(cibleCommune.pos.x, cibleCommune.pos.y, cibleCommune.r * 2 + 14);
  pop();
}

function basculerDebug() {
  Vehicle.debug = !Vehicle.debug;
  debugCheckbox.checked(Vehicle.debug);
}

// appelée 60 fois par seconde
function draw() {
  background('black');

  // Tâche 2 : le dégradé (en fond) rejoint la souris
  degrade.applyBehaviors(createVector(mouseX, mouseY));
  degrade.update();
  degrade.show();

  // Tâche 3 : les cibles rebondissent sur les bords
  // et peuvent fuir les vaisseaux proches
  targets.forEach((cible) => {
    cible.applyBehaviors(vehicles, ciblesFuient);
    cible.update();
    cible.show();
  });

  // scénario 2 : choix de la cible commune à tous les vaisseaux
  if (scenario >= 2) {
    gererCiblesTouchees();
  }
  if (scenario === 2) {
    mettreAJourCibleCommune();
    dessinerCibleCommune();
  }

  // le comportement des vaisseaux dépend du scénario choisi
  let positionSouris = createVector(mouseX, mouseY);
  vehicles.forEach((vehicle) => {
    vehicle.applyBehaviors(scenario, positionSouris, cibleCommune, targets);
    vehicle.update();
    vehicle.edges();
    vehicle.show(scenario);
  });
}

// les navigateurs bloquent le son tant que l'utilisateur n'a pas interagi :
// un clic ou une touche active l'audio
function mousePressed() {
  userStartAudio();
}

function keyPressed() {
  userStartAudio();

  // touche D (minuscule ou majuscule) : toggle du mode debug
  if (key === 'd' || key === 'D') {
    basculerDebug();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
