let pursuer;
let targets = [];
let sliderVitesseMaxCible;

// Tâche 1 : missiles tirés par l'attaquant, leurres lancés par la cible
let missiles = [];
let leurres = [];
// temps de rechargement entre deux tirs de missile (ms)
let rechargementTir = 2000;
let prochainTir = 0;
// scores
let nbCiblesTouchees = 0;
let nbMissilesLeurres = 0;
// Évasion : nombre de fois où la cible est sortie de la zone de détection
let nbEvasionsReussies = 0;

// Tâche 2 : son d'alerte quand un missile se rapproche de la cible
let sonAlerte;

// Tâche 4 : éclats de l'explosion de la cible (des Vehicle)
let eclats = [];
let nbPixelsParExplosion = 70;

// Debug : case à cocher synchronisée avec la touche D
let debugCheckbox;

// Tâche 8 (design) : fond (dégradé + grille radar + étoiles) dessiné une seule fois
let fond;
// Tâche 20 : fond animé calculé par un shader (remplace "fond" si possible)
let fondAnime;

// Tâche 9 : menu des scènes (1 = avec design, 2 = sans design)
let menuScene;

// Tâche 10 : scénarios
//   1 : un avion, une cible (le jeu d'origine)
//   2 : plusieurs chasseurs, plusieurs cibles qui se cachent derrière des blocs
let scenario = 1;
let menuScenario;
let chasseurs = [];
let ciblesScenario2 = [];
let blocs = [];
let nbChasseurs = 3;
let nbCiblesScenario2 = 3;
let nbBlocs = 6;
let nbMissilesEcrases = 0;

// Tâche 11 : scénario 3, escadrille de chasseurs en formation
let escadrille = null;

// Tâche 22 : scénarios 4 (Alignement) et 5 (Cohésion) : un groupe d'avions
let groupeAvions = [];
let nbAvionsGroupe = 15;
let reglagesGroupe = {
  rayon: 180,
  angle: 270,
  poidsAlignement: 1,
  poidsCohesion: 0,
  poidsSeparation: 1.5,
  distanceSeparation: 50,
};
let distractionsActives = true;
let prochaineDistraction = 0;
let curseursGroupe = {};

// Tâche 12 : deux parties : 'avions' (scénarios 1 à 3) ou 'serpent'
let partie = 'avions';
let menuPartie;
let serpent;
let nbAnneauxSerpent = 20;
let espacementSerpent = 20;

// Tâche 17 : scénarios du serpent (1 = suit la souris, 2 = jeu : manger, grandir, ne pas se mordre)
let scenarioSerpent = 1;
let menuScenarioSerpent;
let nourriture = null;
let scoreSerpent = 0;
let recordSerpent = 0;
let jeuSerpentTermine = false;
let debutJeuSerpent = 0;
let nbAnneauxDepartJeu = 5;
let dureeInvincibiliteDepart = 1000;

// Tâche 18 : scénario serpent 3 = des points écrivent "MARRAKECH EMSI" ;
// ils fuient le serpent puis reviennent à leur place (arrive)
let police;
let pointsTexte = [];
let rayonFuiteTexte = 50;
let lignesTexte = ['MARRAKECH', 'EMSI'];

// Tâche 19 : scénario serpent 4 = arène (serpents ennemis, obstacles à effets, escouade de cafards)
let serpentsEnnemis = [];
let nourrituresArene = [];
let obstaclesArene = [];
let escouade = null;
let crachats = [];
let nbEnnemisArene = 3;
let nbObstaclesArene = 5;
let nbCafardsArene = 16;
let nbNourrituresArene = 6;
let arenaTerminee = false;
let scoreArene = 0;
let recordArene = 0;
let debutArene = 0;
let secousse = 0;
let prochainChocObstacle = 0;
let retoursEnnemis = [];
let palettesEnnemis = [
  { corps: [200, 60, 60], queue: [90, 20, 20], motif: [60, 10, 10] },
  { corps: [150, 80, 200], queue: [60, 30, 90], motif: [40, 15, 60] },
  { corps: [230, 140, 40], queue: [110, 60, 20], motif: [70, 35, 10] },
  { corps: [70, 130, 230], queue: [30, 60, 120], motif: [20, 35, 80] },
];

// Tâche 18 : police utilisée pour transformer le texte en points (textToPoints)
function preload() {
  police = loadFont('assets/inconsolata.otf');
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  // Tâche 20 : 1 pixel de canvas = 1 pixel CSS. Sur un écran haute résolution, p5
  // dessine sinon 2 × 2 = 4 fois plus de pixels (gros gain de vitesse)
  pixelDensity(1);
  // Tâche 8 (design) : fond radar
  creerFond();
  // Tâche 20 : shaders (fond animé + halos lumineux)
  fondAnime = new FondShader();
  Vehicle.coucheLumieres = new CoucheLumieres();

  // Poursuiveur
  // Tâche 8 (design) : dessiné comme un avion de chasse (sous-classe Avion)
  //pursuer = new Vehicle(random(width), random(height));
  pursuer = new Avion(random(width), random(height));
  // Évasion : l'attaquant va moins vite que la cible quand elle sprinte (6),
  // sinon elle ne pourrait jamais s'échapper (valeur par défaut : 10)
  pursuer.maxSpeed = 5;
  //pursuer.maxSpeed = 10;
  //pursuer.maxForce = 0.4;
  //pursuer.vel = createVector(2, 4)

  // Cible
  target = new Target(random(width), random(height));
  target.maxSpeed = 3;
  target.maxForce = 1;

  // on ajoute la cible au tableau des cibles
  targets.push(target);

  // Tâche 2 : son d'alerte de collision
  sonAlerte = new SonAlerte();

  // Tâche 12 : le serpent de la partie "Serpent"
  creerSerpent();

  // Tâche 7 : panneau de curseurs (avion, missiles, cible) + case debug
  creerPanneau();
}

// Tâche 7 : curseurs pour modifier le comportement de l'avion, des missiles et de la cible
function creerPanneau() {
  let panneau = new PanneauReglages('Réglages (cliquer pour replier)');

  // Tâche 12 : choix de la partie (avions ou serpent) + réglages du serpent
  panneau.ajouterGroupe('Partie');
  menuPartie = panneau.ajouterMenuDeroulant('Partie (touche P)', [
    ['avions', 'Avions (scénarios 1 à 3)'],
    ['serpent', 'Serpent'],
  ], partie, (valeur) => {
    changerPartie(valeur);
  });
  // Tâche 17 : scénarios du serpent
  menuScenarioSerpent = panneau.ajouterMenuDeroulant('Scénario serpent', [
    [1, '1 - Suit la souris'],
    [2, '2 - Jeu (manger, grandir)'],
    [3, '3 - Texte MARRAKECH EMSI'],
    [4, '4 - Arène (ennemis, cafards)'],
  ], scenarioSerpent, (valeur) => {
    changerScenarioSerpent(Number(valeur));
  });
  // Tâche 19 : réglages de l'arène (relancent la partie)
  panneau.ajouterCurseur('Serpents ennemis (arène)', 0, 6, nbEnnemisArene, 1, (valeur) => {
    nbEnnemisArene = valeur;
    relancerAreneSiActive();
  });
  panneau.ajouterCurseur('Obstacles (arène)', 0, 10, nbObstaclesArene, 1, (valeur) => {
    nbObstaclesArene = valeur;
    relancerAreneSiActive();
  });
  panneau.ajouterCurseur('Cafards (arène)', 0, 16, nbCafardsArene, 1, (valeur) => {
    nbCafardsArene = valeur;
    relancerAreneSiActive();
  });
  // Tâche 18 : distance à laquelle les points du texte s'écartent du serpent
  panneau.ajouterCurseur('Rayon de fuite du texte', 10, 150, rayonFuiteTexte, 5, (valeur) => {
    rayonFuiteTexte = valeur;
  });
  panneau.ajouterCurseur("Anneaux du serpent", 3, 60, nbAnneauxSerpent, 1, (valeur) => {
    nbAnneauxSerpent = valeur;
    creerSerpent();
  });
  panneau.ajouterCurseur('Espacement des anneaux', 8, 50, espacementSerpent, 1, (valeur) => {
    espacementSerpent = valeur;
    serpent.espacement = valeur;
  });
  panneau.ajouterCurseur('Vitesse de la tête', 1, 40, serpent.maxSpeed, 0.5, (valeur) => {
    serpent.maxSpeed = valeur;
  });
  // Tâche 14 : réactivité (force de virage) et zone de freinage de la tête
  panneau.ajouterCurseur('Réactivité de la tête', 0.1, 10, serpent.maxForce, 0.1, (valeur) => {
    serpent.maxForce = valeur;
  });
  panneau.ajouterCurseur('Zone de freinage (px)', 5, 200, serpent.rayonFreinage, 5, (valeur) => {
    serpent.rayonFreinage = valeur;
  });
  // Tâche 13 : vitesse des anneaux (plus elle est grande, plus le corps suit vite)
  panneau.ajouterCurseur('Vitesse des anneaux', 2, 60, serpent.vitesseAnneaux, 0.5, (valeur) => {
    serpent.appliquerVitesseAnneaux(valeur);
  });
  // Tâche 16 : ondulation latérale, comme un vrai serpent (0 = avance tout droit)
  panneau.ajouterCurseur('Ondulation (ampleur)', 0, 1.5, serpent.amplitudeOndulation, 0.05, (valeur) => {
    serpent.amplitudeOndulation = valeur;
  });
  panneau.ajouterCurseur('Ondulation (fréquence)', 0.02, 0.5, serpent.frequenceOndulation, 0.01, (valeur) => {
    serpent.frequenceOndulation = valeur;
  });

  // Tâche 9 : choix de la scène (même comportement, apparence différente)
  panneau.ajouterGroupe('Scène');
  menuScene = panneau.ajouterMenuDeroulant('Scène (touches 1 / 2)', [
    [1, 'Scène 1 - avec design'],
    [2, 'Scène 2 - sans design'],
  ], 1, (valeur) => {
    changerScene(Number(valeur));
  });

  // Tâche 10 : choix du scénario + réglages du scénario 2
  panneau.ajouterGroupe('Scénario');
  menuScenario = panneau.ajouterMenuDeroulant('Scénario', [
    [1, '1 - Un avion, une cible'],
    [2, '2 - Chasseurs et cachettes'],
    [3, '3 - Escadrille en formation'],
    [4, '4 - Alignement (groupe)'],
    [5, '5 - Cohésion (groupe)'],
  ], scenario, (valeur) => {
    changerScenario(Number(valeur));
  });
  panneau.ajouterCurseur('Chasseurs (scén. 2-3)', 1, 8, nbChasseurs, 1, (valeur) => {
    nbChasseurs = valeur;
    recreerScenarioCourant();
  });
  panneau.ajouterCurseur('Cibles (scén. 2-3)', 1, 8, nbCiblesScenario2, 1, (valeur) => {
    nbCiblesScenario2 = valeur;
    recreerScenarioCourant();
  });
  panneau.ajouterCurseur('Blocs (scén. 2)', 0, 12, nbBlocs, 1, (valeur) => {
    nbBlocs = valeur;
    recreerScenarioCourant();
  });

  // Tâche 22 : réglages du groupe d'avions (scénarios 4 et 5)
  panneau.ajouterGroupe('Groupe (scénarios 4-5)');
  panneau.ajouterCurseur('Avions du groupe', 3, 40, nbAvionsGroupe, 1, (valeur) => {
    nbAvionsGroupe = valeur;
    recreerScenarioCourant();
  });
  panneau.ajouterMenuDeroulant('Voisinage', [
    ['arc', 'Arc de cercle (angle de vue)'],
    ['cercle', 'Cercle (360°)'],
  ], 'arc', (valeur) => {
    reglagesGroupe.angle = valeur === 'cercle' ? 360 : curseursGroupe.angle.value();
  });
  curseursGroupe.rayon = panneau.ajouterCurseur('Rayon du voisinage', 30, 300, reglagesGroupe.rayon, 5, (valeur) => {
    reglagesGroupe.rayon = valeur;
  });
  curseursGroupe.angle = panneau.ajouterCurseur('Angle de vue (°)', 30, 360, reglagesGroupe.angle, 5, (valeur) => {
    reglagesGroupe.angle = valeur;
  });
  curseursGroupe.alignement = panneau.ajouterCurseur('Poids alignement', 0, 3, reglagesGroupe.poidsAlignement, 0.1, (valeur) => {
    reglagesGroupe.poidsAlignement = valeur;
  });
  curseursGroupe.cohesion = panneau.ajouterCurseur('Poids cohésion', 0, 3, reglagesGroupe.poidsCohesion, 0.1, (valeur) => {
    reglagesGroupe.poidsCohesion = valeur;
  });
  curseursGroupe.separation = panneau.ajouterCurseur('Poids séparation', 0, 3, reglagesGroupe.poidsSeparation, 0.1, (valeur) => {
    reglagesGroupe.poidsSeparation = valeur;
  });
  panneau.ajouterCaseACocher('Un avion distrait toutes les 8 s', distractionsActives, (coche) => {
    distractionsActives = coche;
  });

  // Debug : case à cocher synchronisée avec la touche D
  panneau.ajouterGroupe('Affichage');
  debugCheckbox = panneau.ajouterCaseACocher('Mode debug (touche D)', Vehicle.debug, (coche) => {
    Vehicle.debug = coche;
  });
  // Tâche 20 : halos et fond par shader (rapide) ou par le Canvas 2D (ancien rendu)
  panneau.ajouterCaseACocher('Effets par shader (rapide)', Vehicle.effetsShader, (coche) => {
    Vehicle.effetsShader = coche;
  });

  // L'avion (attaquant)
  panneau.ajouterGroupe('Avion (attaquant)');
  // (Tâche 10 : s'appliquent à l'avion du scénario 1 ET aux chasseurs du scénario 2)
  ajouterCurseurAvion(panneau, 'Vitesse max', 'maxSpeed', 0.5, 15, 0.5);
  ajouterCurseurAvion(panneau, 'Force max (virage)', 'maxForce', 0.05, 2, 0.05);
  ajouterCurseurAvion(panneau, 'Rayon de détection', 'rayonDetection', 50, 600, 10);
  panneau.ajouterCurseur('Temps entre 2 tirs (s)', 0.2, 10, rechargementTir / 1000, 0.1, (valeur) => {
    rechargementTir = valeur * 1000;
  });

  // Les missiles (réglages communs, appliqués aussi aux missiles déjà en vol)
  panneau.ajouterGroupe('Missiles');
  ajouterCurseurMissile(panneau, 'Vitesse max', 'maxSpeed', 1, 20, 0.5, 1);
  ajouterCurseurMissile(panneau, 'Force max (virage)', 'maxForce', 0.05, 2, 0.05, 1);
  ajouterCurseurMissile(panneau, 'Durée de vie (s)', 'dureeDeVie', 1, 15, 0.5, 1000);
  ajouterCurseurMissile(panneau, 'Voit les leurres à (px)', 'rayonDetection', 0, 400, 10, 1);
  ajouterCurseurMissile(panneau, 'Fonce droit à (px)', 'distanceFinale', 0, 300, 10, 1);

  // La cible
  panneau.ajouterGroupe('Cible');
  ajouterCurseurCible(panneau, 'Vitesse normale', 'vitesseNormale', 0.5, 10, 0.5);
  ajouterCurseurCible(panneau, 'Vitesse de fuite', 'vitesseFuite', 0.5, 15, 0.5);
  ajouterCurseurCible(panneau, 'Force max (virage)', 'maxForce', 0.05, 3, 0.05);
  ajouterCurseurCible(panneau, 'Rayon de fuite (px)', 'rayonDetection', 20, 400, 10);
  ajouterCurseurCible(panneau, "Poids de l'évasion", 'poidsEvasion', 0, 5, 0.1);
  panneau.ajouterCurseur("Durée d'alerte (s)", 0, 5, target.dureeAlerte / 1000, 0.1, (valeur) => {
    toutesLesCibles().forEach((cible) => {
      cible.dureeAlerte = valeur * 1000;
    });
  });
  panneau.ajouterCurseur('Temps entre 2 leurres (s)', 0.2, 10, target.rechargementLeurre / 1000, 0.1, (valeur) => {
    toutesLesCibles().forEach((cible) => {
      cible.rechargementLeurre = valeur * 1000;
    });
  });
}

// Tâche 10 : curseur qui modifie une propriété de l'avion et de tous les chasseurs
function ajouterCurseurAvion(panneau, libelle, propriete, min, max, pas) {
  panneau.ajouterCurseur(libelle, min, max, pursuer[propriete], pas, (valeur) => {
    [pursuer, ...chasseurs].forEach((avion) => {
      avion[propriete] = valeur;
      // Tâche 11 : la vitesse de base des chasseurs suit le curseur
      if (propriete === 'maxSpeed') {
        avion.vitesseBase = valeur;
      }
      if (propriete === 'maxForce') {
        avion.forceBase = valeur;
      }
    });
  });
}

// Tâche 10 : les cibles des deux scénarios (pour les curseurs)
function toutesLesCibles() {
  return [...targets, ...ciblesScenario2];
}

// Tâche 10 : cibles et blocs du scénario en cours
function ciblesActives() {
  return scenario === 1 ? targets : ciblesScenario2;
}

function blocsActifs() {
  return scenario === 2 ? blocs : [];
}

// Tâche 10 : change de scénario (menu "Scénario")
function changerScenario(numero) {
  scenario = numero;
  menuScenario.selected(String(numero));
  // les missiles et leurres en vol appartiennent à l'ancien scénario
  missiles = [];
  leurres = [];
  recreerScenarioCourant();
}

// Tâche 12 : bascule entre la partie "avions" et la partie "serpent"
function changerPartie(nouvellePartie) {
  partie = nouvellePartie;
  menuPartie.selected(partie);
}

// Tâche 12 : (re)crée le serpent à la position de sa tête (ou au centre)
function creerSerpent() {
  let x = serpent ? serpent.pos.x : width / 2;
  let y = serpent ? serpent.pos.y : height / 2;
  let ancien = serpent;
  serpent = new Snake(x, y, nbAnneauxSerpent, espacementSerpent);
  // on garde les réglages des curseurs quand on recrée le serpent
  if (ancien) {
    serpent.maxSpeed = ancien.maxSpeed;
    serpent.maxForce = ancien.maxForce;
    serpent.rayonFreinage = ancien.rayonFreinage;
    serpent.appliquerVitesseAnneaux(ancien.vitesseAnneaux);
    serpent.amplitudeOndulation = ancien.amplitudeOndulation;
    serpent.frequenceOndulation = ancien.frequenceOndulation;
    serpent.modeSimple = ancien.modeSimple;
  }
}

// Tâche 12 : partie "Serpent" : la tête suit la souris (arrive),
// chaque anneau suit le précédent (arrive)
// Tâche 17 : en scénario 2, règles d'un jeu de serpent
function mettreAJourPartieSerpent() {
  if (scenarioSerpent === 2) {
    mettreAJourJeuSerpent();
  } else if (scenarioSerpent === 3) {
    mettreAJourTexteSerpent();
  } else if (scenarioSerpent === 4) {
    mettreAJourArene();
  } else {
    serpent.applyBehaviors(createVector(mouseX, mouseY));
    serpent.update();
    serpent.show();
  }

  // éclats (nourriture mangée, serpent qui explose)
  eclats.forEach((pixel) => {
    pixel.applyBehaviors();
    pixel.update();
    pixel.show();
  });
  eclats = eclats.filter((pixel) => !pixel.mort);
}

// Tâche 17 : choix du scénario du serpent
function changerScenarioSerpent(numero) {
  scenarioSerpent = numero;
  menuScenarioSerpent.selected(String(numero));
  if (scenarioSerpent === 2) {
    demarrerJeuSerpent();
  } else {
    jeuSerpentTermine = false;
    creerSerpent();
  }
  // Tâche 18 : en scénario 3, serpent "simple" (arrive en chaîne) + texte en points
  serpent.modeSimple = scenarioSerpent === 3;
  if (scenarioSerpent === 3) {
    creerTexteEnPoints();
  }
  // Tâche 19 : arène
  if (scenarioSerpent === 4) {
    demarrerArene();
  }
}

// ---------------------------------------------------------------------------
// Tâche 19 : ARÈNE
// ---------------------------------------------------------------------------

function relancerAreneSiActive() {
  if (partie === 'serpent' && scenarioSerpent === 4) {
    demarrerArene();
  }
}

// un point au hasard dans l'écran, hors de la carte d'infos et loin des obstacles
// et des points à éviter (distanceMin)
function pointLibreArene(aEviter = [], distanceMin = 60) {
  for (let essai = 0; essai < 200; essai++) {
    let x = random(70, width - 70);
    let y = random(70, height - 70);
    let sousLaCarte = x < 380 && y < 220;
    let dansObstacle = obstaclesArene.some((bloc) => dist(x, y, bloc.pos.x, bloc.pos.y) < bloc.r + 40);
    let tropPres = aEviter.some((v) => dist(x, y, v.pos.x, v.pos.y) < distanceMin);
    if (!sousLaCarte && !dansObstacle && !tropPres) {
      return createVector(x, y);
    }
  }
  return createVector(width / 2, height / 2);
}

function demarrerArene() {
  // le joueur : un serpent de 8 anneaux (les réglages des curseurs sont conservés)
  let nbAnneaux = nbAnneauxSerpent;
  nbAnneauxSerpent = 8;
  creerSerpent();
  nbAnneauxSerpent = nbAnneaux;
  serpent.modeSimple = false;
  serpent.pos = createVector(width * 0.3, height * 0.5);
  // trace droite derrière la tête (sinon les anneaux se regrouperaient sur elle)
  serpent.trace = [];
  for (let k = 0; k <= (serpent.anneaux.length + 2) * serpent.espacement; k += 4) {
    serpent.trace.push(createVector(serpent.pos.x - k, serpent.pos.y));
  }
  serpent.anneaux.forEach((anneau, i) => {
    anneau.pos = createVector(serpent.pos.x - (i + 1) * serpent.espacement, serpent.pos.y);
  });

  obstaclesArene = [];
  for (let i = 0; i < nbObstaclesArene; i++) {
    let point = pointLibreArene([serpent, ...obstaclesArene], 160);
    obstaclesArene.push(new Bloc(point.x, point.y, random(30, 50)));
  }

  nourrituresArene = [];
  for (let i = 0; i < nbNourrituresArene; i++) {
    let point = pointLibreArene(nourrituresArene, 80);
    nourrituresArene.push(new Nourriture(point.x, point.y));
  }

  serpentsEnnemis = [];
  for (let i = 0; i < nbEnnemisArene; i++) {
    serpentsEnnemis.push(creerSerpentEnnemi(i));
  }
  retoursEnnemis = [];

  escouade = new EscouadeCafards(nbCafardsArene);
  crachats = [];
  scoreArene = 0;
  arenaTerminee = false;
  debutArene = millis();
  secousse = 0;
}

// un ennemi, loin du joueur, plus court ou plus long que lui au départ
function creerSerpentEnnemi(numero) {
  let point = pointLibreArene([serpent], 300);
  // entre 3 et 10 anneaux : certains plus petits que le joueur (9 au départ), d'autres un peu plus grands
  let longueur = floor(random(3, 11));
  return new SerpentEnnemi(point.x, point.y, longueur, espacementSerpent,
    palettesEnnemis[numero % palettesEnnemis.length]);
}

// tous les serpents vivants (le joueur d'abord, s'il est encore en vie)
function serpentsVivants() {
  return arenaTerminee ? [...serpentsEnnemis] : [serpent, ...serpentsEnnemis];
}

function jouerSon(frequences, ecart) {
  if (sonAlerte.actif && sonAlerte.jouerSequence) {
    sonAlerte.jouerSequence(frequences, ecart);
  }
}

function mettreAJourArene() {
  push();
  // effet spécial : l'écran tremble après un choc
  if (secousse > 0) {
    translate(random(-secousse, secousse) * 0.5, random(-secousse, secousse) * 0.5);
    secousse -= 1;
  }

  obstaclesArene.forEach((bloc) => bloc.show());
  nourrituresArene.forEach((nourriture) => nourriture.show());

  // le joueur
  if (!arenaTerminee) {
    serpent.applyBehaviors(createVector(mouseX, mouseY));
    serpent.update();
    gererChocsObstacles();
  }

  // les serpents ennemis
  serpentsEnnemis.forEach((ennemi) => {
    let autres = serpentsVivants().filter((s) => s !== ennemi);
    ennemi.applyBehaviorsIA(nourrituresArene, autres, obstaclesArene);
    ennemi.update();
    ennemi.sortirDesBlocs(obstaclesArene);
    ennemi.contraindreDansEcran();
  });
  gererRetoursEnnemis();

  gererNourrituresArene();
  gererRencontresSerpents();
  gererCafards();
  gererCrachats();

  serpentsEnnemis.forEach((ennemi) => ennemi.show());
  if (!arenaTerminee) {
    serpent.show();
  }
  if (escouade !== null) {
    escouade.show();
  }
  crachats.forEach((crachat) => crachat.show());
  pop();

  if (arenaTerminee) {
    afficherFinJeuSerpent(scoreArene, recordArene);
  }
}

// le joueur percute un obstacle : il est repoussé, perd un anneau, effets spéciaux
function gererChocsObstacles() {
  obstaclesArene.forEach((bloc) => {
    if (p5.Vector.dist(serpent.pos, bloc.pos) < bloc.r + serpent.r * 0.8) {
      serpent.sortirDesBlocs([bloc]);
      if (millis() >= prochainChocObstacle) {
        prochainChocObstacle = millis() + 800;
        bloc.impact();
        serpent.perdreAnneau();
        creerExplosion(serpent.pos, 25, ['#ff7a3c', '#ffd23f', '#ffffff']);
        secousse = 12;
        jouerSon([180, 120], 70);
        verifierMortJoueur();
      }
    }
  });
}

// chaque serpent qui touche une nourriture la mange et grandit
function gererNourrituresArene() {
  nourrituresArene.forEach((nourriture, index) => {
    let mangeur = serpentsVivants().find((s) => p5.Vector.dist(s.pos, nourriture.pos) < s.r + nourriture.r);
    if (mangeur) {
      mangeur.ajouterAnneau();
      if (mangeur === serpent) {
        scoreArene += 1;
        recordArene = max(recordArene, scoreArene);
        jouerSon([900, 1200], 70);
      }
      creerExplosion(nourriture.pos, 12, ['#ffd23f', '#ffffff']);
      let point = pointLibreArene([...serpentsVivants(), ...nourrituresArene], 60);
      nourrituresArene[index] = new Nourriture(point.x, point.y);
    }
  });
}

// deux serpents se rencontrent (la tête de l'un touche le corps ou la tête de l'autre) :
// le plus long (le mieux nourri) avale l'autre ; à longueur égale, rien ne se passe
function gererRencontresSerpents() {
  let vivants = serpentsVivants();
  for (let i = 0; i < vivants.length; i++) {
    for (let j = 0; j < vivants.length; j++) {
      let a = vivants[i];
      let b = vivants[j];
      if (a === b || a.mortArene || b.mortArene) {
        continue;
      }
      let contact = b.parties().some((partie) => p5.Vector.dist(a.pos, partie.pos) < (a.r + partie.r) * 0.6);
      if (contact && a.longueur() !== b.longueur()) {
        let gagnant = a.longueur() > b.longueur() ? a : b;
        let perdant = gagnant === a ? b : a;
        // le joueur est invincible pendant les 3 premières secondes
        if (perdant === serpent && millis() - debutArene < 3000) {
          continue;
        }
        avaler(gagnant, perdant);
      }
    }
  }
  serpentsEnnemis = serpentsEnnemis.filter((ennemi) => !ennemi.mortArene);
}

function avaler(gagnant, perdant) {
  perdant.mortArene = true;
  let gain = ceil(perdant.anneaux.length / 2);
  gagnant.ajouterAnneaux(gain);
  perdant.parties().forEach((partie) => {
    creerExplosion(partie.pos, 4, ['#ffffff', '#ff5a5a', '#ffd23f']);
  });
  if (gagnant === serpent) {
    scoreArene += gain;
    recordArene = max(recordArene, scoreArene);
    jouerSon([600, 800, 1000, 1300], 80);
  }
  if (perdant === serpent) {
    terminerArene();
  } else {
    // un nouvel ennemi arrivera dans 4 s
    retoursEnnemis.push(millis() + 4000);
  }
}

function gererRetoursEnnemis() {
  let maintenant = millis();
  let prets = retoursEnnemis.filter((moment) => moment <= maintenant);
  retoursEnnemis = retoursEnnemis.filter((moment) => moment > maintenant);
  prets.forEach(() => {
    if (serpentsEnnemis.length < nbEnnemisArene) {
      serpentsEnnemis.push(creerSerpentEnnemi(floor(random(palettesEnnemis.length))));
    }
  });
}

// l'escouade bouge ; sur ordre du chef, chaque soldat crache sur un anneau du joueur ;
// le joueur peut manger les cafards
function gererCafards() {
  if (escouade === null) {
    return;
  }
  let tete = arenaTerminee ? null : serpent;
  let tireurs = escouade.mettreAJour(tete, obstaclesArene);
  if (tete !== null && tireurs.length > 0) {
    tireurs.forEach((soldat) => {
      let cible = random(serpent.parties());
      crachats.push(new CrachatCafard(soldat.pos.x, soldat.pos.y, cible));
    });
    jouerSon([500, 400], 60);
  }

  if (tete !== null) {
    escouade.tous().forEach((cafard) => {
      if (p5.Vector.dist(serpent.pos, cafard.pos) < serpent.r + cafard.r) {
        escouade.manger(cafard);
        serpent.ajouterAnneau();
        scoreArene += 1;
        recordArene = max(recordArene, scoreArene);
        creerExplosion(cafard.pos, 10, ['#6b3a1a', '#3c2310', '#ffd23f']);
        jouerSon([300, 700], 50);
      }
    });
  }
}

// les crachats : ils s'écrasent sur les obstacles ; s'ils touchent le joueur,
// il perd l'anneau touché (2 anneaux si c'est la tête)
function gererCrachats() {
  crachats.forEach((crachat) => {
    crachat.applyBehaviors();
    crachat.update();

    let bloc = obstaclesArene.find((b) => p5.Vector.dist(crachat.pos, b.pos) < b.r);
    if (bloc) {
      bloc.impact();
      creerExplosion(crachat.pos, 6, ['#bef03c', '#ffffff']);
      crachat.mort = true;
      return;
    }

    if (!arenaTerminee) {
      let parties = serpent.parties();
      let index = parties.findIndex((partie) => p5.Vector.dist(crachat.pos, partie.pos) < partie.r + crachat.r);
      if (index >= 0) {
        crachat.mort = true;
        creerExplosion(crachat.pos, 14, ['#bef03c', '#ff5a5a', '#ffffff']);
        if (index === 0) {
          serpent.perdreAnneau();
          serpent.perdreAnneau();
        } else {
          serpent.perdreAnneau(index - 1);
        }
        secousse = 6;
        jouerSon([250], 60);
        verifierMortJoueur();
      }
    }
  });
  crachats = crachats.filter((crachat) => !crachat.mort);
}

// moins de 3 anneaux : le joueur a perdu
function verifierMortJoueur() {
  if (!arenaTerminee && serpent.anneaux.length < 3) {
    terminerArene();
  }
}

function terminerArene() {
  arenaTerminee = true;
  recordArene = max(recordArene, scoreArene);
  serpent.parties().forEach((partie) => {
    creerExplosion(partie.pos, 6, ['#46be64', '#1e5e33', '#ffffff']);
  });
  secousse = 20;
  jouerSon([500, 350, 200, 120], 120);
}

// Tâche 18 : transforme "MARRAKECH" / "EMSI" en points (un PointTexte par point),
// centrés dans la zone à gauche du panneau de réglages
function creerTexteEnPoints() {
  pointsTexte = [];
  let largeurZone = width > 900 ? width - 420 : width;
  let centreX = largeurZone / 2;
  let reference = police.textBounds(lignesTexte[0], 0, 0, 100);
  let taille = min(100 * (largeurZone * 0.85) / reference.w, height * 0.32);
  let interligne = taille * 1.05;
  let hauteurTotale = interligne * (lignesTexte.length - 1);

  lignesTexte.forEach((ligne, index) => {
    let bornes = police.textBounds(ligne, 0, 0, taille);
    let x = centreX - bornes.w / 2 - bornes.x;
    let ligneDeBase = height / 2 - hauteurTotale / 2 + index * interligne + bornes.h / 2;
    let points = police.textToPoints(ligne, x, ligneDeBase, taille, { sampleFactor: 0.12 });
    points.forEach((point) => {
      pointsTexte.push(new PointTexte(point.x, point.y));
    });
  });
}

// Tâche 18 : le serpent (simple) suit la souris ; les points du texte le fuient
// puis reviennent à leur place
function mettreAJourTexteSerpent() {
  serpent.applyBehaviors(createVector(mouseX, mouseY));
  serpent.update();

  let partiesDuSerpent = [serpent, ...serpent.anneaux];
  pointsTexte.forEach((point) => {
    point.applyBehaviors(partiesDuSerpent, rayonFuiteTexte);
    point.update();
  });
  // Tâche 20 : dessin groupé (un seul remplissage pour tous les points à leur place)
  PointTexte.dessinerTous(pointsTexte);

  serpent.show();
}

// Tâche 17 : nouvelle partie : petit serpent, score à 0, une nourriture
function demarrerJeuSerpent() {
  // serpent court au départ (les réglages des curseurs sont conservés par creerSerpent)
  let nbAnneaux = nbAnneauxSerpent;
  nbAnneauxSerpent = nbAnneauxDepartJeu;
  creerSerpent();
  nbAnneauxSerpent = nbAnneaux;
  scoreSerpent = 0;
  jeuSerpentTermine = false;
  debutJeuSerpent = millis();
  placerNourriture();
}

// Tâche 17 : la nourriture apparaît au hasard, loin du serpent et hors de la carte d'infos
function placerNourriture() {
  let corps = [serpent, ...serpent.anneaux];
  for (let essai = 0; essai < 100; essai++) {
    let x = random(60, width - 60);
    let y = random(60, height - 60);
    let sousLaCarte = x < 380 && y < 200;
    let surLeSerpent = corps.some((partie) => dist(x, y, partie.pos.x, partie.pos.y) < 50);
    if (!sousLaCarte && !surLeSerpent) {
      nourriture = new Nourriture(x, y);
      return;
    }
  }
  nourriture = new Nourriture(width / 2, height / 2);
}

// Tâche 17 : une image du jeu
function mettreAJourJeuSerpent() {
  if (jeuSerpentTermine) {
    // le serpent a explosé : on ne montre que la nourriture et l'écran de fin
    nourriture.show();
    afficherFinJeuSerpent();
    return;
  }

  serpent.applyBehaviors(createVector(mouseX, mouseY));
  serpent.update();

  // la tête touche la nourriture : le serpent la mange et grandit
  if (p5.Vector.dist(serpent.pos, nourriture.pos) < serpent.r + nourriture.r) {
    scoreSerpent += 1;
    recordSerpent = max(recordSerpent, scoreSerpent);
    serpent.ajouterAnneau();
    creerExplosion(nourriture.pos, 25, ['#ffd23f', '#ff8c28', '#ffffff']);
    if (sonAlerte.actif && sonAlerte.bip) {
      sonAlerte.bip(1200);
    }
    placerNourriture();
  }

  // la tête touche son propre corps : perdu (après une courte invincibilité au départ)
  if (millis() - debutJeuSerpent > dureeInvincibiliteDepart && serpent.toucheSonCorps()) {
    jeuSerpentTermine = true;
    [serpent, ...serpent.anneaux].forEach((partie) => {
      creerExplosion(partie.pos, 6, ['#46be64', '#1e5e33', '#ffffff']);
    });
    if (sonAlerte.actif && sonAlerte.bip) {
      sonAlerte.bip(200);
    }
    return;
  }

  nourriture.show();
  serpent.show();
}

// Tâche 17 : écran de fin de partie (Tâche 19 : score et record en paramètres, pour l'arène)
function afficherFinJeuSerpent(score = scoreSerpent, record = recordSerpent) {
  push();
  rectMode(CENTER);
  noStroke();
  fill(8, 14, 28, 220);
  rect(width / 2, height / 2, 380, 180, 14);
  textAlign(CENTER, CENTER);
  if (Vehicle.design) {
    textFont('Orbitron');
  }
  fill(255, 90, 90);
  textSize(24);
  text('PARTIE TERMINÉE', width / 2, height / 2 - 50);
  textFont('Inter');
  fill(230);
  textSize(18);
  text(`Score : ${score}     Record : ${record}`, width / 2, height / 2);
  fill(160, 175, 200);
  textSize(14);
  text('Espace ou clic pour rejouer', width / 2, height / 2 + 45);
  pop();
}

// Tâche 11 : recrée les véhicules du scénario en cours (après un changement de curseur)
function recreerScenarioCourant() {
  if (scenario === 2) {
    creerScenario2();
  } else if (scenario === 3) {
    creerScenario3();
  } else if (scenario === 4 || scenario === 5) {
    creerGroupeAvions();
  }
}

// Tâche 22 : le groupe d'avions des scénarios 4 et 5.
// Réglages de départ : scénario 4 = alignement seul (+ séparation) ;
// scénario 5 = alignement + cohésion + séparation.
function creerGroupeAvions() {
  groupeAvions = [];
  for (let i = 0; i < nbAvionsGroupe; i++) {
    groupeAvions.push(new AvionGroupe(random(width * 0.2, width * 0.6), random(height * 0.25, height * 0.75)));
  }
  let poidsCohesion = scenario === 5 ? 1 : 0;
  reglagesGroupe.poidsCohesion = poidsCohesion;
  if (curseursGroupe.cohesion) {
    curseursGroupe.cohesion.value(poidsCohesion);
    curseursGroupe.cohesion.elt.dispatchEvent(new Event('input'));
  }
  prochaineDistraction = millis() + 4000;
}

// Tâche 22 : une image des scénarios 4 et 5
function mettreAJourScenarioGroupe() {
  // toutes les 8 s, un avion au hasard est distrait 1,5 s et quitte le groupe
  if (distractionsActives && millis() > prochaineDistraction && groupeAvions.length > 0) {
    random(groupeAvions).distraire(1500);
    prochaineDistraction = millis() + 8000;
  }
  groupeAvions.forEach((avion) => {
    avion.applyBehaviors(groupeAvions, reglagesGroupe);
  });
  groupeAvions.forEach((avion) => {
    avion.update();
    avion.contraindreDansEcran();
    avion.show(reglagesGroupe);
  });
}

// Tâche 11 : scénario 3 = mêmes chasseurs et cibles que le scénario 2, sans blocs,
// regroupés dans une escadrille qui vole en formation
function creerScenario3() {
  creerScenario2();
  blocs = [];
  ciblesScenario2.forEach((cible) => {
    cible.reapparaitre([]);
    // les cibles avancent tant qu'elles ne sont pas découvertes
    cible.vel = p5.Vector.random2D().mult(cible.vitesseNormale);
  });
  escadrille = new Escadrille(chasseurs);
}

// Tâche 10 : (re)crée les blocs, les chasseurs et les cibles du scénario 2.
// Les nouveaux véhicules reprennent les réglages actuels des curseurs
// (lus sur l'avion "pursuer" et la cible "target" du scénario 1).
function creerScenario2() {
  if (scenario >= 2) {
    missiles = [];
    leurres = [];
  }
  blocs = [];
  chasseurs = [];
  ciblesScenario2 = [];

  // blocs : sans se chevaucher, hors de la carte des scores (en haut à gauche)
  // et hors du panneau de réglages (à droite)
  let xMax = width - 440;
  for (let essai = 0; blocs.length < nbBlocs && essai < 500; essai++) {
    let r = random(35, 55);
    let x = random(80, max(120, xMax));
    let y = random(80, height - 80);
    let sousLaCarte = x < 380 && y < 220;
    let chevauche = blocs.some((bloc) => dist(x, y, bloc.pos.x, bloc.pos.y) < bloc.r + r + 60);
    if (!sousLaCarte && !chevauche) {
      blocs.push(new Bloc(x, y, r));
    }
  }

  for (let i = 0; i < nbChasseurs; i++) {
    let chasseur = new Chasseur(random(width * 0.1, width * 0.6), random(height));
    chasseur.maxSpeed = pursuer.maxSpeed;
    chasseur.maxForce = pursuer.maxForce;
    // Tâche 11 : vitesse et force "normales" (modifiées en formation)
    chasseur.vitesseBase = pursuer.maxSpeed;
    chasseur.forceBase = pursuer.maxForce;
    chasseur.rayonDetection = pursuer.rayonDetection;
    chasseur.vel = p5.Vector.random2D();
    chasseurs.push(chasseur);
  }

  for (let i = 0; i < nbCiblesScenario2; i++) {
    let cible = new Target(0, 0);
    ['vitesseNormale', 'vitesseFuite', 'maxForce', 'rayonDetection', 'poidsEvasion',
      'dureeAlerte', 'rechargementLeurre'].forEach((propriete) => {
      cible[propriete] = target[propriete];
    });
    cible.maxSpeed = cible.vitesseNormale;
    cible.reapparaitre(blocs);
    ciblesScenario2.push(cible);
  }
}

// curseur qui modifie un réglage commun des missiles ; "facteur" convertit
// la valeur affichée (ex. secondes) en valeur stockée (ex. millisecondes)
function ajouterCurseurMissile(panneau, libelle, propriete, min, max, pas, facteur) {
  panneau.ajouterCurseur(libelle, min, max, Missile.reglages[propriete] / facteur, pas, (valeur) => {
    Missile.reglages[propriete] = valeur * facteur;
    missiles.forEach((missile) => {
      missile.appliquerReglages();
    });
  });
}

// curseur qui modifie une propriété de toutes les cibles (des deux scénarios)
function ajouterCurseurCible(panneau, libelle, propriete, min, max, pas) {
  panneau.ajouterCurseur(libelle, min, max, target[propriete], pas, (valeur) => {
    toutesLesCibles().forEach((cible) => {
      cible[propriete] = valeur;
    });
  });
}

// Tâche 9 : scène 1 = avec design, scène 2 = sans design.
// Le menu, les touches 1/2 et le style du panneau restent synchronisés.
function changerScene(numero) {
  Vehicle.design = numero === 1;
  menuScene.selected(String(numero));
  document.body.classList.toggle('sans-design', !Vehicle.design);
}

// Debug : bascule le mode debug et synchronise la case à cocher
function basculerDebug() {
  Vehicle.debug = !Vehicle.debug;
  debugCheckbox.checked(Vehicle.debug);
}

let oldMousePos;

function draw() {
  // Tâche 8 (design) : fond radar au lieu du noir
  // Tâche 9 : scène 2 (sans design) -> fond noir d'origine
  if (Vehicle.design) {
    // Tâche 20 : fond animé par shader si possible, sinon l'image fixe
    if (Vehicle.effetsShader && fondAnime.disponible) {
      fondAnime.show();
    } else {
      image(fond, 0, 0);
    }
  } else {
    background(0);
  }

  // Tâche 12 : partie "Serpent" : plus d'avions, seulement le serpent
  if (partie === 'serpent') {
    mettreAJourPartieSerpent();
    // Tâche 20 : tous les halos de l'image, en un seul passage de shader
    Vehicle.coucheLumieres.show();
    afficherScores();
    if (Vehicle.debug) {
      dessinerMargeEcran();
      afficherFps();
    }
    return;
  }

  // Tâche 10 : avion + cible (scénario 1) ou chasseurs + cibles + blocs (scénario 2)
  if (scenario === 1) {
    mettreAJourScenario1();
  } else if (scenario === 2) {
    mettreAJourScenario2();
  } else if (scenario === 3) {
    mettreAJourScenario3();
  } else {
    mettreAJourScenarioGroupe();
  }

  // Tâche 1 : les leurres
  leurres.forEach((leurre) => {
    leurre.applyBehaviors();
    leurre.update();
    leurre.show();
  });

  // Tâche 1 : les missiles
  missiles.forEach((missile) => {
    missile.applyBehaviors(leurres);
    missile.update();

    // Tâche 10 : un missile qui touche un bloc s'y écrase
    let blocTouche = blocsActifs().find((bloc) => p5.Vector.dist(missile.pos, bloc.pos) < bloc.r + missile.r);
    if (!missile.mort && blocTouche) {
      creerExplosion(missile.pos, 20, ['#9aa7bd', '#ff8c28', '#ffffff']);
      nbMissilesEcrases += 1;
      missile.mort = true;
    }

    if (!missile.mort && missile.touche()) {
      if (missile.cible instanceof Leurre) {
        // le missile a été trompé : il explose sur le leurre
        missile.cible.mort = true;
        nbMissilesLeurres += 1;
      } else {
        // la cible est touchée : elle explose en pixels (Tâche 4)
        // puis réapparaît ailleurs (Tâche 10 : pas dans un bloc)
        creerExplosion(missile.cible.pos);
        missile.cible.reapparaitre(blocsActifs());
        nbCiblesTouchees += 1;
      }
      missile.mort = true;
    }
    missile.show();
  });

  // Tâche 4 : les éclats de l'explosion
  eclats.forEach((pixel) => {
    pixel.applyBehaviors();
    pixel.update();
    pixel.show();
  });

  // on retire les missiles, leurres et pixels terminés
  missiles = missiles.filter((missile) => !missile.mort);
  leurres = leurres.filter((leurre) => !leurre.mort);
  eclats = eclats.filter((pixel) => !pixel.mort);

  // Tâche 2 : bips de plus en plus rapides quand un missile se rapproche d'une cible
  let distanceAlerte = Infinity;
  ciblesActives().forEach((cible) => {
    distanceAlerte = min(distanceAlerte, distanceMissileLePlusProche(cible));
  });
  sonAlerte.mettreAJour(distanceAlerte);

  // Tâche 20 : tous les halos de l'image, en un seul passage de shader
  Vehicle.coucheLumieres.show();
  afficherScores();

  if (Vehicle.debug) {
    if (scenario === 1) {
      dessinerDebugSon(target, distanceAlerte);
    }
    dessinerMargeEcran();
    afficherInfosDebug();
  }
}

// Tâche 10 : lance un leurre si un missile qui vise cette cible s'approche
function lancerLeurreSiMissileProche(cible) {
  let missileProche = missiles.some((missile) => missile.cible === cible
    && p5.Vector.dist(missile.pos, cible.pos) < cible.rayonDetection);
  if (missileProche && cible.peutLancerLeurre()) {
    leurres.push(cible.lancerLeurre());
  }
}

// Tâche 10 : scénario 2 = plusieurs chasseurs, cibles qui se cachent derrière des blocs
function mettreAJourScenario2() {
  blocs.forEach((bloc) => {
    bloc.show();
  });

  // les chasseurs patrouillent, poursuivent les cibles visibles et tirent
  chasseurs.forEach((chasseur) => {
    chasseur.applyBehaviors(ciblesScenario2, blocs);
    chasseur.update();
    chasseur.sortirDesBlocs(blocs);
    chasseur.contraindreDansEcran();
    chasseur.show();
    let missile = chasseur.tirer(rechargementTir);
    if (missile !== null) {
      missiles.push(missile);
    }
  });

  // les cibles se cachent ; découvertes, elles fuient
  ciblesScenario2.forEach((cible) => {
    let decouverte = chasseurs.some((chasseur) => chasseur.cibleVisee === cible);
    if (cible.mettreAJourDetection(decouverte)) {
      nbEvasionsReussies += 1;
    }
    cible.applyBehaviorsScenario2(chasseurs, missiles, blocs);
    lancerLeurreSiMissileProche(cible);
    cible.update();
    cible.sortirDesBlocs(blocs);
    cible.contraindreDansEcran();
    cible.show();
  });
}

// Tâche 11 : scénario 3 = escadrille. Dès qu'un chasseur trouve une cible, il devient
// le leader et la poursuit ; les autres se mettent en formation (arrive) et tous tirent.
function mettreAJourScenario3() {
  escadrille.mettreAJour(ciblesScenario2);
  escadrille.appliquerComportements();

  chasseurs.forEach((chasseur) => {
    chasseur.update();
    chasseur.contraindreDansEcran();
    chasseur.show();
    let missile = chasseur.tirer(rechargementTir);
    if (missile !== null) {
      missiles.push(missile);
    }
  });

  if (Vehicle.debug) {
    escadrille.dessinerDebug();
  }

  // les cibles : découvertes, elles fuient (pas de blocs pour se cacher)
  ciblesScenario2.forEach((cible) => {
    let decouverte = chasseurs.some((chasseur) => chasseur.cibleVisee === cible);
    if (cible.mettreAJourDetection(decouverte)) {
      nbEvasionsReussies += 1;
    }
    cible.applyBehaviorsScenario2(chasseurs, missiles, []);
    lancerLeurreSiMissileProche(cible);
    cible.update();
    cible.contraindreDansEcran();
    cible.show();
  });
}

// Scénario 1 (le jeu d'origine) : un avion poursuit une cible
function mettreAJourScenario1() {
  // pursuer = le véhicule poursuiveur, il vise un point devant la cible
  target = cibleLaPlusProche(pursuer, targets);

  // poursuite parfaite (loi des sinus) à la place de pursue()
  let force = pursuer.pursuePerfect(target);
  //let force = pursuer.pursue(target);
  pursuer.applyForce(force);

  // Tâche 6 : l'attaquant reste dans l'écran (containment)
  let forceBords = pursuer.boundaries();
  forceBords.mult(3);
  pursuer.applyForce(forceBords);

  // déplacement et dessin du véhicule et de la target
  pursuer.update();
  // Tâche 6 : on reste dans l'écran au lieu de réapparaître de l'autre côté
  //pursuer.edges();
  pursuer.contraindreDansEcran();
  pursuer.show();

  // Tâche 1 : détection de la cible par l'attaquant -> tir d'un missile
  let cibleDetectee = pursuer.detecte(target);
  if (Vehicle.debug) {
    dessinerDetection(pursuer, target, cibleDetectee);
  }

  // Évasion : la cible "voit" qu'elle est détectée. Si elle reste hors de la
  // zone de détection pendant toute sa durée d'alerte, l'évasion est réussie.
  if (target.mettreAJourDetection(cibleDetectee)) {
    nbEvasionsReussies += 1;
  }
  if (cibleDetectee && millis() >= prochainTir) {
    missiles.push(new Missile(pursuer.pos.x, pursuer.pos.y, target));
    prochainTir = millis() + rechargementTir;
  }

  // on déplace et on dessine toutes les targets
  targets.forEach(target => {
    // lorsque la target atteint un bord du canvas elle ré-apparait de l'autre côté
    // Tâche 6 : remplacé par boundaries() (dans applyBehaviors) + contraindreDansEcran()
    //target.edges();

    // Tâche 1 (ancien TODO) : si le poursuiveur ou un missile est à moins de
    // target.rayonDetection, la target s'évade (evade = fuite avec prédiction)
    // Évasion : si elle se sait détectée, elle sprinte et s'évade de l'attaquant
    target.applyBehaviors([pursuer, ...missiles], pursuer);

    // Tâche 1 : si un missile qui la vise s'approche, la cible lance un leurre
    let missileProche = missiles.some((missile) => missile.cible === target
      && p5.Vector.dist(missile.pos, target.pos) < target.rayonDetection);
    if (missileProche && target.peutLancerLeurre()) {
      leurres.push(target.lancerLeurre());
    }

    // mettre en commentaire la ligne suivante
    // si cible controlée à la souris
    target.update();
    target.contraindreDansEcran();
    target.show();
  });
}

// Tâche 20 : images par seconde (moyenne lissée) et mode de rendu, pour comparer
// "Effets par shader" coché / décoché sur sa propre machine
let fpsLisse = 60;
function afficherFps() {
  fpsLisse = lerp(fpsLisse, frameRate(), 0.05);
  let mode = Vehicle.effetsShader ? 'shaders' : 'Canvas 2D (shadowBlur)';
  push();
  noStroke();
  fill(0, 0, 0, 170);
  rect(5, height - 34, 300, 28, 6);
  fill(fpsLisse >= 50 ? color(0, 255, 120) : fpsLisse >= 30 ? color(255, 200, 0) : color(255, 80, 80));
  textSize(14);
  text(`${round(fpsLisse)} images/s   ·   rendu : ${mode}`, 14, height - 15);
  pop();
}

// Debug (Tâche 6) : rectangle intérieur à partir duquel boundaries() ramène les véhicules
function dessinerMargeEcran() {
  let marge = pursuer.margeEcran;
  push();
  noFill();
  stroke(255, 0, 0, 90);
  drawingContext.setLineDash([8, 8]);
  rect(marge, marge, width - 2 * marge, height - 2 * marge);
  drawingContext.setLineDash([]);
  pop();
}

// Debug : zone d'alerte sonore autour de la cible + distance du missile le plus proche
function dessinerDebugSon(cible, distance) {
  push();
  noFill();
  stroke(0, 200, 255, 80);
  drawingContext.setLineDash([6, 6]);
  circle(cible.pos.x, cible.pos.y, sonAlerte.distanceAlerte * 2);
  drawingContext.setLineDash([]);
  if (distance < sonAlerte.distanceAlerte) {
    noStroke();
    fill(0, 200, 255);
    textAlign(CENTER, BOTTOM);
    textSize(12);
    text(`missile à ${round(distance)} px`, cible.pos.x, cible.pos.y - cible.r - 30);
  }
  pop();
}

// Debug : panneau d'informations en bas à gauche
function afficherInfosDebug() {
  let resteTir = max(0, (prochainTir - millis()) / 1000);
  let resteLeurre = max(0, (target.prochainLeurre - millis()) / 1000);
  let lignes = (scenario === 4 || scenario === 5) ? [
    // Tâche 22 : infos du groupe d'avions
    `FPS : ${round(frameRate())}`,
    `Avions : ${groupeAvions.length}   voisinage : ${reglagesGroupe.angle >= 360 ? 'cercle' : `arc ${reglagesGroupe.angle}°`}, rayon ${reglagesGroupe.rayon} px`,
    `Poids : alignement ${reglagesGroupe.poidsAlignement}   cohésion ${reglagesGroupe.poidsCohesion}   séparation ${reglagesGroupe.poidsSeparation}`,
    `Distrait : ${groupeAvions.filter((a) => a.distrait).length}   prochaine distraction dans ${max(0, (prochaineDistraction - millis()) / 1000).toFixed(1)} s`,
  ] : scenario === 3 ? [
    // Tâche 11 : infos du scénario 3
    `FPS : ${round(frameRate())}`,
    `Missiles : ${missiles.length}   Leurres : ${leurres.length}   Éclats : ${eclats.length}`,
    `Escadrille : ${escadrille.enFormation() ? 'EN FORMATION' : 'en patrouille'}   chasseurs : ${chasseurs.length}`,
    `Cibles : ${ciblesScenario2.length}   découvertes : ${ciblesScenario2.filter((c) => c.detectee).length}`,
  ] : scenario === 2 ? [
    // Tâche 10 : infos du scénario 2
    `FPS : ${round(frameRate())}`,
    `Missiles : ${missiles.length}   Leurres : ${leurres.length}   Éclats : ${eclats.length}`,
    `Chasseurs : ${chasseurs.length}   dont en poursuite : ${chasseurs.filter((c) => c.cibleVisee !== null).length}`,
    `Cibles : ${ciblesScenario2.length}   découvertes : ${ciblesScenario2.filter((c) => c.detectee).length}`
      + `   en alerte : ${ciblesScenario2.filter((c) => c.enAlerte()).length}`,
    `Blocs : ${blocs.length}   missiles écrasés : ${nbMissilesEcrases}`,
  ] : [
    `FPS : ${round(frameRate())}`,
    `Missiles : ${missiles.length}   Leurres : ${leurres.length}   Éclats : ${eclats.length}`,
    `Attaquant : vitesse ${pursuer.vel.mag().toFixed(1)} / ${pursuer.maxSpeed}   détection ${pursuer.rayonDetection} px`,
    `Prochain tir dans : ${resteTir.toFixed(1)} s`,
    `Cible : ${target.detectee ? 'DÉTECTÉE' : (target.enAlerte() ? 'en alerte' : 'tranquille')}   vitesse ${target.vel.mag().toFixed(1)} / ${target.maxSpeed}`,
    `Prochain leurre possible dans : ${resteLeurre.toFixed(1)} s`,
  ];
  push();
  noStroke();
  fill(0, 0, 0, 170);
  rect(5, height - 20 * lignes.length - 15, 470, 20 * lignes.length + 10, 6);
  fill(0, 255, 120);
  textSize(13);
  lignes.forEach((ligne, index) => {
    text(ligne, 12, height - 20 * (lignes.length - index) - 2);
  });
  pop();
}

// Tâche 1 : cercle de détection de l'attaquant, trait rouge si la cible est détectée
function dessinerDetection(attaquant, cible, detectee) {
  push();
  noFill();
  stroke(detectee ? color(255, 0, 0, 160) : color(255, 255, 255, 60));
  circle(attaquant.pos.x, attaquant.pos.y, attaquant.rayonDetection * 2);
  if (detectee) {
    stroke(255, 0, 0, 160);
    line(attaquant.pos.x, attaquant.pos.y, cible.pos.x, cible.pos.y);
  }
  pop();
}

// Tâche 4 : la cible explose en pixels aux couleurs de la cible
// Tâche 10 : nombre de pixels et couleurs optionnels (missile écrasé sur un bloc)
function creerExplosion(position, nombre = nbPixelsParExplosion, couleursImposees = null) {
  // Tâche 8 (design) : couleurs de la cible (cyan, orange) + blanc et jaune
  // Tâche 9 : scène 2 (sans design) -> couleurs d'origine (rose, orange)
  let couleurs = Vehicle.design
    ? ['#3ee0ff', '#ff9f1c', '#ffffff', '#ffe066']
    : ['pink', 'orange', 'white', '#ff4d6d'];
  if (couleursImposees !== null) {
    couleurs = couleursImposees;
  }
  for (let i = 0; i < nombre; i++) {
    eclats.push(new Pixel(position.x, position.y, random(couleurs)));
  }
}

// Tâche 2 : distance entre la cible et le missile le plus proche qui la vise
// (Infinity s'il n'y en a pas)
function distanceMissileLePlusProche(cible) {
  let distanceMin = Infinity;
  missiles.forEach((missile) => {
    if (missile.cible === cible) {
      distanceMin = min(distanceMin, p5.Vector.dist(missile.pos, cible.pos));
    }
  });
  return distanceMin;
}

// Tâche 8 (design) : fond dégradé bleu nuit + grille radar + étoiles fixes,
// dessiné une seule fois dans une image (p5.Graphics) pour les performances
function creerFond() {
  fond = createGraphics(width, height);
  let contexte = fond.drawingContext;
  let degrade = contexte.createRadialGradient(
    width / 2, height / 2, 0,
    width / 2, height / 2, max(width, height) * 0.75,
  );
  degrade.addColorStop(0, '#0f2038');
  degrade.addColorStop(1, '#03060d');
  contexte.fillStyle = degrade;
  contexte.fillRect(0, 0, width, height);

  // grille radar (une ligne plus visible toutes les 5)
  let pas = 40;
  for (let x = 0; x < width; x += pas) {
    fond.stroke(62, 224, 255, x % (pas * 5) === 0 ? 28 : 12);
    fond.line(x, 0, x, height);
  }
  for (let y = 0; y < height; y += pas) {
    fond.stroke(62, 224, 255, y % (pas * 5) === 0 ? 28 : 12);
    fond.line(0, y, width, y);
  }

  // étoiles fixes
  fond.noStroke();
  for (let i = 0; i < 160; i++) {
    fond.fill(255, random(40, 160));
    fond.circle(random(width), random(height), random(0.6, 2));
  }
}

// Tâche 9 : scène 2 (sans design) -> scores en texte simple, comme avant
function afficherScoresSansDesign() {
  push();
  noStroke();
  fill(255);
  textSize(16);
  text(`Cibles touchées : ${nbCiblesTouchees}`, 10, 24);
  text(`Missiles trompés par un leurre : ${nbMissilesLeurres}`, 10, 46);
  text(`Évasions réussies : ${nbEvasionsReussies}`, 10, 68);
  text(`Missiles en vol : ${missiles.length}   |   L : lancer un leurre   |   clic : déplacer l'attaquant`, 10, 90);
  text(`S : son ${sonAlerte.actif ? 'activé' : 'coupé'}   |   D : debug   |   1 / 2 : scène`, 10, 112);
  if (scenario === 2) {
    text(`Missiles écrasés sur un bloc : ${nbMissilesEcrases}   |   clic : ajouter un bloc`, 10, 134);
  }
  pop();
}

// Tâche 12 : informations de la partie "Serpent" (avec ou sans design)
function afficherScoresSerpent() {
  let lignes = scenarioSerpent === 4 ? [
    // Tâche 19 : informations de l'arène
    `Score : ${scoreArene}   ·   record : ${recordArene}   ·   longueur : ${serpent.longueur()}`,
    `Ennemis : ${serpentsEnnemis.length}   ·   cafards : ${escouade ? escouade.tous().length : 0}`,
    'Le plus long avale l\'autre. Évite crachats et blocs !',
  ] : scenarioSerpent === 3 ? [
    // Tâche 18 : informations du scénario texte
    `${pointsTexte.length} points écrivent MARRAKECH EMSI`,
    'Ils fuient le serpent (flee)',
    'puis reviennent à leur place (arrive)',
  ] : scenarioSerpent === 2 ? [
    // Tâche 17 : informations du jeu
    `Score : ${scoreSerpent}   ·   record : ${recordSerpent}`,
    `Longueur : ${serpent.anneaux.length} anneaux`,
    'Mange les boules, ne te mords pas la queue !',
  ] : [
    `Anneaux : ${serpent.anneaux.length}   ·   espacement : ${serpent.espacement} px`,
    'La tête suit la souris en ondulant (arrive)',
    'Le corps suit le chemin de la tête (arrive)',
  ];
  let aide = 'P : partie avions / serpent  ·  D : debug  ·  1/2 : scène';
  push();
  noStroke();
  if (!Vehicle.design) {
    fill(255);
    textSize(16);
    lignes.forEach((ligne, index) => {
      text(ligne, 10, 24 + index * 22);
    });
    text(aide, 10, 24 + lignes.length * 22);
    pop();
    return;
  }
  let x = 16;
  let y = 16;
  let largeur = 330;
  let hauteur = 140;
  fill(8, 14, 28, 190);
  rect(x, y, largeur, hauteur, 12);
  stroke(80, 255, 160, 80);
  noFill();
  rect(x, y, largeur, hauteur, 12);
  noStroke();
  textFont('Orbitron');
  textSize(15);
  fill(90, 255, 170);
  let titresSerpent = { 1: 'SERPENT  ·  ARRIVAL', 2: 'SERPENT  ·  JEU', 3: 'SERPENT  ·  MARRAKECH EMSI', 4: 'SERPENT  ·  ARÈNE' };
  text(titresSerpent[scenarioSerpent], x + 16, y + 28);
  textFont('Inter');
  textSize(14);
  fill(220, 230, 245);
  lignes.forEach((ligne, index) => {
    text(ligne, x + 16, y + 56 + index * 22);
  });
  textSize(11);
  fill(150, 165, 190);
  text(aide, x + 16, y + hauteur - 14);
  pop();
}

// Tâche 8 (design) : carte "HUD" pour les scores et les commandes
function afficherScores() {
  if (partie === 'serpent') {
    afficherScoresSerpent();
    return;
  }
  if (!Vehicle.design) {
    afficherScoresSansDesign();
    return;
  }
  let x = 16;
  let y = 16;
  let largeur = 330;
  // Tâche 10 : une ligne de plus en scénario 2 (missiles écrasés)
  let hauteur = scenario === 2 ? 190 : 168;

  push();
  // carte translucide
  noStroke();
  fill(8, 14, 28, 190);
  rect(x, y, largeur, hauteur, 12);
  stroke(62, 224, 255, 70);
  noFill();
  rect(x, y, largeur, hauteur, 12);

  // titre
  noStroke();
  textFont('Orbitron');
  textSize(15);
  fill(62, 224, 255);
  let titres = { 1: 'PURSUIT  ·  EVASION', 2: 'CHASSEURS  ·  CACHETTES', 3: 'ESCADRILLE  ·  FORMATION',
    4: 'GROUPE  ·  ALIGNEMENT', 5: 'GROUPE  ·  COHÉSION' };
  text(titres[scenario], x + 16, y + 28);

  // compteurs (pastille de couleur + libellé + valeur)
  textFont('Inter');
  textSize(14);
  let lignes = [
    { couleur: color(255, 159, 28), libelle: 'Cibles touchées', valeur: nbCiblesTouchees },
    { couleur: color(255, 230, 120), libelle: 'Missiles trompés par un leurre', valeur: nbMissilesLeurres },
    { couleur: color(62, 224, 255), libelle: 'Évasions réussies', valeur: nbEvasionsReussies },
    { couleur: color(255, 70, 90), libelle: 'Missiles en vol', valeur: missiles.length },
  ];
  if (scenario === 2) {
    lignes.push({ couleur: color(154, 167, 189), libelle: 'Missiles écrasés sur un bloc', valeur: nbMissilesEcrases });
  }
  // Tâche 22 : informations du groupe d'avions
  if (scenario === 4 || scenario === 5) {
    let voisinsMoyens = groupeAvions.length > 0
      ? groupeAvions.reduce((s, a) => s + a.derniersVoisins.length, 0) / groupeAvions.length : 0;
    let distrait = groupeAvions.find((a) => a.distrait);
    lignes = [
      { couleur: color(62, 224, 255), libelle: 'Avions du groupe', valeur: groupeAvions.length },
      { couleur: color(255, 230, 120), libelle: 'Voisins en moyenne', valeur: voisinsMoyens.toFixed(1) },
      { couleur: color(255, 90, 90), libelle: 'Avion distrait', valeur: distrait ? 'oui' : 'non' },
      { couleur: color(160, 175, 200), libelle: reglagesGroupe.angle >= 360 ? 'Voisinage : cercle' : `Voisinage : arc ${reglagesGroupe.angle}°`, valeur: '' },
    ];
  }
  lignes.forEach((ligne, index) => {
    let ly = y + 56 + index * 22;
    fill(ligne.couleur);
    circle(x + 22, ly - 5, 8);
    fill(220, 230, 245);
    textAlign(LEFT);
    text(ligne.libelle, x + 34, ly);
    textAlign(RIGHT);
    textStyle(BOLD);
    text(ligne.valeur, x + largeur - 16, ly);
    textStyle(NORMAL);
  });

  // commandes
  textAlign(LEFT);
  textSize(11);
  fill(150, 165, 190);
  text(`L : leurre  ·  S : son ${sonAlerte.actif ? 'on' : 'off'}  ·  D : debug  ·  1/2 : scène  ·  clic : avion`,
    x + 16, y + hauteur - 14);
  pop();
}

// Tâche 8 (design) : on redessine le fond si la fenêtre change de taille
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  creerFond();
  // Tâche 20 : les couches des shaders suivent la taille de la fenêtre
  fondAnime.redimensionner();
  Vehicle.coucheLumieres.redimensionner();
  // Tâche 18 : le texte se recentre si la fenêtre change de taille
  if (scenarioSerpent === 3) {
    creerTexteEnPoints();
  }
}

// Tâche 1 : touche L = la cible lance un leurre (si le rechargement est terminé)
// Tâche 2 : touche S = son d'alerte activé / coupé
function keyPressed() {
  // les navigateurs bloquent le son tant que l'utilisateur n'a pas interagi
  userStartAudio();

  // Tâche 10 : en scénario 2, la première cible qui peut lance un leurre
  if (key === 'l' || key === 'L') {
    let lanceuse = ciblesActives().find((cible) => cible.peutLancerLeurre());
    if (lanceuse) {
      leurres.push(lanceuse.lancerLeurre());
    }
  }
  if (key === 's' || key === 'S') {
    sonAlerte.actif = !sonAlerte.actif;
  }
  // Debug : touche D = mode debug on/off (synchronisé avec la case à cocher)
  if (key === 'd' || key === 'D') {
    basculerDebug();
  }
  // Tâche 9 : touches 1 / 2 = scène avec / sans design
  if (key === '1' || key === '2') {
    changerScene(Number(key));
  }
  // Tâche 12 : touche P = partie avions / serpent
  if (key === 'p' || key === 'P') {
    changerPartie(partie === 'avions' ? 'serpent' : 'avions');
  }
  // Tâche 17 : Espace = rejouer après une partie terminée
  if (key === ' ' && partie === 'serpent' && scenarioSerpent === 2 && jeuSerpentTermine) {
    demarrerJeuSerpent();
  }
  // Tâche 19 : Espace = rejouer dans l'arène
  if (key === ' ' && partie === 'serpent' && scenarioSerpent === 4 && arenaTerminee) {
    demarrerArene();
  }
}

function cibleLaPlusProche(vehicle, targets) {
  let cibleProche = null;
  let distanceMin = Infinity;

  targets.forEach(target => {
    let d = p5.Vector.dist(vehicle.pos, target.pos);
    if (d < distanceMin) {
      distanceMin = d;
      cibleProche = target;
    }
  });

  return cibleProche;
}

// detection click souris
function mouseClicked(event) {
  // Tâche 2 : un clic autorise le son dans le navigateur
  userStartAudio();
  // Debug : un clic sur la case à cocher ne doit pas déplacer l'attaquant
  if (event && event.target && event.target.tagName !== 'CANVAS') {
    return;
  }
  // Tâche 10 : en scénario 2, un clic ajoute un bloc
  // Tâche 12 : dans la partie serpent, le clic ne fait rien
  // (Tâche 17 : sauf rejouer quand la partie de jeu est terminée)
  if (partie === 'serpent') {
    if (scenarioSerpent === 2 && jeuSerpentTermine) {
      demarrerJeuSerpent();
    }
    if (scenarioSerpent === 4 && arenaTerminee) {
      demarrerArene();
    }
    return;
  }
  // (Tâche 11 : en scénario 3, le clic ne fait rien)
  if (scenario >= 2) {
    if (scenario === 2) {
      blocs.push(new Bloc(mouseX, mouseY, random(35, 55)));
    }
    return;
  }
 // on déplace le poursuiveur à la position de la souris
  pursuer.pos = createVector(mouseX, mouseY);
}
