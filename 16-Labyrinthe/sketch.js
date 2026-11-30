// 16-Labyrinthe — « Le Casse » : jeu de voleurs et policiers en 3D dans un labyrinthe.
// Tu es le voleur : départ au hasard, il faut rejoindre le fourgon de fuite sans te faire
// arrêter. Chaque niveau = un nouveau labyrinthe tiré au hasard, plus grand, avec plus de
// policiers, plus rapides, plus d'obstacles, et la nuit à partir du niveau 5.
// Toute la simulation se fait en 2D sur le sol (steering behaviors de vehicle.js) ; la 3D
// n'est que le rendu (p5 WEBGL : sol = plan (x, y), z vers le haut).
// Aucune classe ici : elles sont toutes dans leurs fichiers (sous-classes de Vehicle).

const TAILLE_CASE = 60;
const HAUTEUR_MUR = 48;
const DUREE_COMPTE = 150;

let etat = 'menu'; // menu | compte | jeu | arrete | gagne | perdu
let enPause = false;
let niveau = 1;
let vies = 3;
let score = 0;
let meilleurScore = 0;
let parametres;
let labyrinthe;
let voleur;
let fourgon;
let policiers = [];
let obstacles = [];
let complices = [];
let champJoueur = null;
let champSortie = null;
let caseJoueur = '';
let minuteur = 0;
let framesNiveau = 0;
let bilan = [];
let modeCamera = 'poursuite';
let oeil;
let visee;
let capCamera = 0;
let hud;
// décor vivant et effets spéciaux
const NB_OISEAUX = 24;
let oiseaux = [];
let faucons = [];
let perchoirsVille = [];
let arbres = [];
let lampadaires = [];
let particules = [];
let secousse = 0;
let flashArrestation = 0;
let flashBlanc = 0;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  oeil = createVector(0, 0, 800);
  visee = createVector(0, 0, 0);
  meilleurScore = lireMeilleurScore();
  creerHud();
  construireNiveau();
}

// l'interface (textes, mini-carte) est une image 2D posée par-dessus la 3D
function creerHud() {
  if (hud) {
    hud.remove();
  }
  hud = createGraphics(windowWidth, windowHeight);
  hud.elt.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;display:block;z-index:5;' +
    'width:' + windowWidth + 'px;height:' + windowHeight + 'px';
  hud.textFont('Inter');
}

// --- niveaux ---

function parametresNiveau(n) {
  return {
    cellulesX: min(7 + n, 18),
    cellulesY: min(4 + ceil(n * 0.5), 12),
    style: n % 2 === 1 ? 'avenues' : 'quartiers',
    tressage: 0.75,
    boucles: 0.12,
    routes: 3,
    salles: min(1 + floor(n / 2), 5),
    radios: min(1 + floor((n - 1) / 3), 4),
    patrouilles: min(floor((n + 1) / 2), 4),
    gardien: n >= 3,
    vitessePoliciers: min(0.55 + 0.05 * n, 0.95),
    plots: min(2 + n, 14),
    drones: n >= 2 ? min(n - 1, 7) : 0,
    complices: min(1 + floor(n / 3), 3),
    nuit: n >= 5,
  };
}

function construireNiveau() {
  parametres = parametresNiveau(niveau);
  let cols = parametres.cellulesX * 2 + 1;
  let rows = parametres.cellulesY * 2 + 1;
  labyrinthe = new Labyrinthe(parametres.cellulesX, parametres.cellulesY,
    { x: 0, y: 0, w: cols * TAILLE_CASE, h: rows * TAILLE_CASE },
    { style: parametres.style, tressage: parametres.tressage, boucles: parametres.boucles, salles: parametres.salles, tailleMax: TAILLE_CASE });
  labyrinthe.calculerBlocs(HAUTEUR_MUR);
  labyrinthe.preparerRendu();
  labyrinthe.preparerCarte(tailleCaseCarte());
  placerPersonnages();
  creerDecor();
  creerVolee();
}

// arbres (parcs + ceinture verte) et lampadaires, d'après la ville
function creerDecor() {
  let t = labyrinthe.taille;
  arbres = labyrinthe.positionsArbres.map((p) => new Arbre(p.x, p.y, t));
  lampadaires = labyrinthe.positionsLampadaires().map((p) => new Lampadaire(p.x, p.y, t));
  perchoirsVille = labyrinthe.perchoirs();
}

// pigeons (la moitié posés sur les places) et un faucon
function creerVolee() {
  let zone = zoneCiel();
  oiseaux = [];
  for (let i = 0; i < NB_OISEAUX; i++) {
    if (perchoirsVille.length > 0 && i % 2 === 0) {
      let perchoir = random(perchoirsVille).copy().add(random(-12, 12), random(-12, 12));
      oiseaux.push(new Oiseau(perchoir.x, perchoir.y, perchoir));
    } else {
      oiseaux.push(new Oiseau(zone.x + random(zone.w), zone.y + random(zone.h), null));
    }
  }
  faucons = [new Faucon(zone.x + random(zone.w), zone.y + random(zone.h))];
}

// zone où volent les oiseaux : la ville et un peu autour
function zoneCiel() {
  let t = labyrinthe.taille;
  return { x: labyrinthe.x0 - t * 2, y: labyrinthe.y0 - t * 2, w: (labyrinthe.cols + 4) * t, h: (labyrinthe.rows + 4) * t };
}

function centreVille() {
  return createVector(labyrinthe.x0 + labyrinthe.cols * labyrinthe.taille / 2, labyrinthe.y0 + labyrinthe.rows * labyrinthe.taille / 2);
}

function ajouterParticules(x, y, z, type, nombre) {
  for (let i = 0; i < nombre && particules.length < 500; i++) {
    particules.push(new Particule(x, y, z, type));
  }
}

function mettreAJourDecor() {
  let zone = zoneCiel();
  let personnages = [voleur].concat(policiers, complices);
  oiseaux.forEach((o) => {
    o.applyBehaviors(oiseaux, faucons, personnages, zone, perchoirsVille);
    o.update();
  });
  faucons.forEach((f) => {
    let proie = f.applyBehaviors(oiseaux, zone);
    f.update();
    if (proie !== null) {
      ajouterParticules(proie.pos.x, proie.pos.y, proie.z, 'plume', 14);
    }
  });
  oiseaux = oiseaux.filter((o) => !o.mort);
  // un nouveau pigeon arrive de temps en temps
  if (frameCount % 300 === 0 && oiseaux.length < NB_OISEAUX) {
    oiseaux.push(new Oiseau(zone.x + random(zone.w), zone.y, null));
  }
  lampadaires.forEach((l) => l.update());
  particules.forEach((p) => {
    p.applyBehaviors();
    p.update();
  });
  particules = particules.filter((p) => !p.morte());
  secousse = secousse > 0.3 ? secousse * 0.88 : 0;
  flashArrestation = max(0, flashArrestation - 1);
  flashBlanc = max(0, flashBlanc - 1);
}

function tailleCaseCarte() {
  return max(3, floor(min(min(300, width * 0.28) / labyrinthe.cols, min(220, height * 0.3) / labyrinthe.rows)));
}

// départ au hasard ; sortie parmi les cases les plus loin (en chemin réel) ; policiers loin
// du départ. Le labyrinthe est gardé quand on se fait arrêter, mais tout est replacé.
function placerPersonnages() {
  let lab = labyrinthe;
  let t = lab.taille;
  let rues = lab.libres.filter(({ c, r }) => !lab.dansInterieurSalle(c, r));
  // départ et fourgon sur des carrefours (au moins 3 directions) : sinon un couloir à
  // 2 sorties limiterait le nombre de routes indépendantes à 2
  let carrefour = (k) => lab.nbVoisinesLibres(k.c, k.r) >= 3;
  let depart = random(rues.some(carrefour) ? rues.filter(carrefour) : rues);
  let champDepart = lab.champ(depart.c, depart.r);
  let distance = (k) => lab.distanceChamp(champDepart, k.c, k.r);
  let distanceMax = max(rues.map(distance));
  let candidatesSortie = rues.filter((k) => distance(k) >= distanceMax * 0.7);
  let arrivee = random(candidatesSortie.some(carrefour) ? candidatesSortie.filter(carrefour) : candidatesSortie);
  // au moins 3 routes différentes vers le fourgon : si on a dû ouvrir des murs, on
  // recalcule le rendu, la carte et les distances
  if (lab.garantirRoutes(depart, arrivee, parametres.routes)) {
    lab.calculerBlocs(HAUTEUR_MUR);
    if (arbres.length > 0) {
      creerDecor();
    }
    lab.preparerRendu();
    lab.preparerCarte(tailleCaseCarte());
    rues = lab.libres.filter(({ c, r }) => !lab.dansInterieurSalle(c, r));
    champDepart = lab.champ(depart.c, depart.r);
    distanceMax = max(rues.map(distance));
  }

  voleur = new Voleur(lab.centre(depart.c, depart.r).x, lab.centre(depart.c, depart.r).y, t);
  voleur.cap = angleVersCaseLibre(depart);
  capCamera = voleur.cap;
  voleur.invincible = 90;
  let posSortie = lab.centre(arrivee.c, arrivee.r);
  fourgon = new Fourgon(posSortie.x, posSortie.y, t, angleVersCaseLibre(arrivee));
  champSortie = lab.champ(arrivee.c, arrivee.r);
  champJoueur = champDepart;
  caseJoueur = depart.c + ',' + depart.r;

  // plots fixes à l'intérieur des places (jamais sur le pourtour : le passage reste libre)
  obstacles = [];
  let interieurs = shuffle(lab.salles.flatMap((s) => s.interieur));
  interieurs.slice(0, parametres.plots).forEach((k) => {
    let p = lab.centre(k.c, k.r).add(random(-0.15, 0.15) * t, random(-0.15, 0.15) * t);
    obstacles.push(new Obstacle(p.x, p.y, t * 0.3, color(255, 120, 20)));
  });
  // drones : la moitié dans les places, les autres dans les rues (loin du départ)
  let loinDuDepart = shuffle(rues.filter((k) => distance(k) >= 4 && k !== arrivee));
  for (let i = 0; i < parametres.drones; i++) {
    let salle = lab.salles.length > 0 && i % 2 === 0 ? random(lab.salles) : null;
    let k = salle !== null ? { c: salle.c0, r: salle.r0 } : loinDuDepart[i % loinDuDepart.length];
    let p = lab.centre(k.c, k.r);
    let drone = new Obstacle(p.x, p.y, t * 0.22, color(50, 55, 65));
    drone.rendreMobile(true, t, salle);
    obstacles.push(drone);
  }

  // policiers
  policiers = [];
  let lointaines = shuffle(rues.filter((k) => distance(k) >= distanceMax * 0.45 && k !== arrivee));
  let vitesse = voleur.vitesseNormale * parametres.vitessePoliciers;
  let indice = 0;
  let prochaineCase = () => {
    let k = lointaines[indice % lointaines.length];
    indice += 1;
    return lab.centre(k.c, k.r);
  };
  for (let i = 0; i < parametres.radios; i++) {
    let p = prochaineCase();
    policiers.push(new PolicierRadio(p.x, p.y, t, vitesse * 0.92));
  }
  for (let i = 0; i < parametres.patrouilles; i++) {
    let p = prochaineCase();
    policiers.push(new PolicierPatrouille(p.x, p.y, t, vitesse));
  }
  if (parametres.gardien) {
    policiers.push(new PolicierGardien(posSortie.x, posSortie.y, t, vitesse * 0.95, posSortie));
  }

  // complices cachés dans les rues
  complices = [];
  let cachettes = shuffle(rues.filter((k) => distance(k) >= distanceMax * 0.3 && k !== arrivee));
  cachettes.slice(0, parametres.complices).forEach((k) => {
    let p = lab.centre(k.c, k.r);
    complices.push(new Complice(p.x, p.y, t, voleur.vitesseNormale));
  });

  framesNiveau = 0;
}

// angle vers une case libre voisine (pour que la caméra regarde dans une rue au départ)
function angleVersCaseLibre(k) {
  let voisines = [[1, 0], [0, 1], [-1, 0], [0, -1]].filter(([dc, dr]) => !labyrinthe.estMur(k.c + dc, k.r + dr));
  let [dc, dr] = voisines.length > 0 ? random(voisines) : [1, 0];
  return atan2(dr, dc);
}

// --- boucle principale ---

function draw() {
  let nuit = parametres.nuit;
  background(nuit ? color(8, 10, 22) : color(140, 180, 220));
  mettreAJourCamera();
  // sans éclairage : le ciel, et la nuit les façades (fenêtres allumées qui brillent)
  noLights();
  dessinerCiel(oeil, nuit);
  if (nuit) {
    labyrinthe.dessinerFacades(true);
  }
  allumerLumieres();
  dessinerCampagne(centreVille(), nuit);
  if (!nuit) {
    labyrinthe.dessinerFacades(false);
  }
  labyrinthe.dessinerSolEtToits();
  if (!enPause) {
    mettreAJourDecor();
  }

  if (etat === 'jeu' && !enPause) {
    mettreAJourJeu();
  } else if (etat === 'compte') {
    minuteur -= 1;
    if (minuteur <= 0) {
      etat = 'jeu';
    }
  } else if (etat === 'arrete' || etat === 'gagne') {
    if (etat === 'gagne') {
      // le fourgon démarre (arrive vers sa nouvelle ancre) en fumant
      fourgon.applyBehaviors();
      fourgon.update();
      if (frameCount % 3 === 0) {
        let arriere = p5.Vector.fromAngle(fourgon.angle).mult(-fourgon.taille * 0.4).add(fourgon.pos);
        ajouterParticules(arriere.x, arriere.y, 6, 'poussiere', 1);
      }
    }
    minuteur -= 1;
    if (minuteur <= 0) {
      finDeSequence();
    }
  }

  if (Vehicle.debug) {
    labyrinthe.dessinerChamp(champJoueur);
  }
  dessinerPersonnages();
  dessinerHud();
}

function mettreAJourJeu() {
  framesNiveau += 1;
  // champ de flux recalculé seulement quand le voleur change de case
  let k = labyrinthe.caseDe(voleur.pos);
  let cle = k.c + ',' + k.r;
  if (cle !== caseJoueur && !labyrinthe.estMur(k.c, k.r)) {
    caseJoueur = cle;
    champJoueur = labyrinthe.champ(k.c, k.r);
  }

  voleur.applyBehaviors(lireCommande(), labyrinthe, policiers);
  voleur.update(labyrinthe, obstacles);
  // poussière sous les pas (beaucoup plus en sprint)
  if ((voleur.sprint > 0 && frameCount % 2 === 0) || (voleur.vel.mag() > voleur.vitesseNormale * 0.8 && frameCount % 14 === 0)) {
    ajouterParticules(voleur.pos.x, voleur.pos.y, 2, 'poussiere', 1);
  }
  fourgon.applyBehaviors();
  fourgon.update();
  obstacles.forEach((o) => {
    o.applyBehaviors(labyrinthe, obstacles);
    o.update(labyrinthe);
  });
  let contexte = { joueur: voleur, labyrinthe, champJoueur, champSortie, policiers, obstacles };
  policiers.forEach((p) => {
    p.applyBehaviors(contexte);
    p.update(labyrinthe, obstacles);
    if (p.chasse && frameCount % 12 === 0) {
      ajouterParticules(p.pos.x, p.pos.y, 2, 'poussiere', 1);
    }
  });
  complices.forEach((c) => {
    c.applyBehaviors(contexte, complices);
    c.update(labyrinthe, obstacles);
  });

  // drones : éblouissent le voleur
  obstacles.forEach((o) => {
    if (o.mobile && p5.Vector.dist(o.pos, voleur.pos) < o.r + voleur.r && voleur.etourdir(o)) {
      ajouterParticules(voleur.pos.x, voleur.pos.y, voleur.r * 2.5, 'etincelle', 30);
      secousse = 7;
      flashBlanc = 10;
    }
  });
  // complices : trouvés au contact, arrêtés si un policier les touche
  complices.forEach((c) => {
    if (!c.suit && p5.Vector.dist(c.pos, voleur.pos) < voleur.r + c.r + labyrinthe.taille * 0.15) {
      c.suit = true;
      ajouterParticules(c.pos.x, c.pos.y, c.r * 2, 'etincelle', 15);
    }
    policiers.forEach((p) => {
      if (c.suit && p5.Vector.dist(c.pos, p.pos) < c.r + p.r) {
        c.mort = true;
      }
    });
  });
  complices = complices.filter((c) => !c.mort);
  // arrestation du voleur
  if (voleur.invincible === 0) {
    let policier = policiers.find((p) => p5.Vector.dist(p.pos, voleur.pos) < p.r + voleur.r * 0.8);
    if (policier) {
      arreter(policier);
      return;
    }
  }
  // fuite réussie
  if (p5.Vector.dist(fourgon.pos, voleur.pos) < fourgon.r + voleur.r) {
    gagnerNiveau();
  }
}

function arreter(policier) {
  ajouterParticules(voleur.pos.x, voleur.pos.y, voleur.r * 2, 'gyrophare', 40);
  secousse = 14;
  flashArrestation = 60;
  vies -= 1;
  etat = 'arrete';
  minuteur = 100;
  bilan = ['ARRÊTÉ !', 'Par le policier « ' + policier.nomType + ' »',
    vies > 0 ? 'Il te reste ' + vies + (vies > 1 ? ' vies' : ' vie') : 'Plus de vies…'];
}

function gagnerNiveau() {
  let secondes = framesNiveau / 60;
  let sauves = complices.filter((c) => c.suit).length;
  let bonusTemps = max(0, round((25 + 8 * niveau - secondes) * 20));
  let gain = 500 * niveau + bonusTemps + 300 * sauves;
  score += gain;
  // le voleur monte dans le fourgon, les billets s'envolent, le fourgon démarre
  ajouterParticules(voleur.pos.x, voleur.pos.y, voleur.r * 2, 'billet', 70);
  voleur.cache = true;
  fourgon.demarrer();
  etat = 'gagne';
  minuteur = 160;
  bilan = ['FUITE RÉUSSIE !', 'Niveau ' + niveau + ' en ' + nf(secondes, 1, 1) + ' s',
    '+' + gain + ' points (dont ' + bonusTemps + ' de rapidité, ' + sauves + ' complice(s) × 300)'];
}

function finDeSequence() {
  if (etat === 'gagne') {
    niveau += 1;
    construireNiveau();
    lancerCompte();
  } else if (vies <= 0) {
    etat = 'perdu';
    enregistrerMeilleurScore();
  } else {
    placerPersonnages();
    lancerCompte();
  }
}

function lancerCompte() {
  etat = 'compte';
  minuteur = DUREE_COMPTE;
}

function nouvellePartie() {
  niveau = 1;
  vies = 3;
  score = 0;
  construireNiveau();
  lancerCompte();
}

function lireCommande() {
  let x = (keyIsDown(RIGHT_ARROW) ? 1 : 0) - (keyIsDown(LEFT_ARROW) ? 1 : 0);
  let y = (keyIsDown(DOWN_ARROW) ? 1 : 0) - (keyIsDown(UP_ARROW) ? 1 : 0);
  if (modeCamera === 'poursuite') {
    return { tourner: x, avancer: -y, absolue: null };
  }
  return { absolue: createVector(x, y) };
}

// --- caméra et lumières ---

function vueEnsemble() {
  let l = labyrinthe.cols * labyrinthe.taille;
  let h = labyrinthe.rows * labyrinthe.taille;
  let recul = max(l, h * width / height) * 0.75;
  return { oeil: createVector(l / 2, h / 2 + recul * 0.55, recul), visee: createVector(l / 2, h / 2, 0) };
}

function vueJeu() {
  let t = labyrinthe.taille;
  if (modeCamera === 'poursuite') {
    let ecart = voleur.cap - capCamera;
    capCamera += atan2(sin(ecart), cos(ecart)) * 0.08;
    let d = p5.Vector.fromAngle(capCamera);
    // la caméra recule jusqu'à 1,9 case derrière le voleur, mais reste au-dessus d'une rue
    // qu'il voit (sinon un immeuble se mettrait entre elle et lui)
    let recul = t * 1.9;
    while (recul > t * 0.3) {
      let point = p5.Vector.sub(voleur.pos, p5.Vector.mult(d, recul));
      if (!labyrinthe.estMur(labyrinthe.caseDe(point).c, labyrinthe.caseDe(point).r) && labyrinthe.voit(voleur.pos, point)) {
        break;
      }
      recul -= t * 0.1;
    }
    return {
      oeil: createVector(voleur.pos.x - d.x * recul, voleur.pos.y - d.y * recul, t * 2.1),
      visee: createVector(voleur.pos.x + d.x * t * 1.2, voleur.pos.y + d.y * t * 1.2, 0),
    };
  }
  return {
    oeil: createVector(voleur.pos.x, voleur.pos.y + t * 3.5, t * 6.5),
    visee: createVector(voleur.pos.x, voleur.pos.y - t * 0.3, 0),
  };
}

function mettreAJourCamera() {
  let cible;
  if (etat === 'menu' || etat === 'perdu') {
    let l = labyrinthe.cols * labyrinthe.taille;
    let h = labyrinthe.rows * labyrinthe.taille;
    let a = frameCount * 0.003;
    let rayon = max(l, h) * 0.75;
    cible = { oeil: createVector(l / 2 + cos(a) * rayon, h / 2 + sin(a) * rayon, rayon * 0.7), visee: createVector(l / 2, h / 2, 0) };
    oeil = cible.oeil;
    visee = cible.visee;
  } else if (etat === 'compte') {
    // présentation du nouveau labyrinthe vu d'en haut, puis descente derrière le voleur
    let p = constrain(1 - minuteur / DUREE_COMPTE, 0, 1);
    let e = p < 0.35 ? 0 : easeInOut((p - 0.35) / 0.65);
    let haut = vueEnsemble();
    let bas = vueJeu();
    oeil = p5.Vector.lerp(haut.oeil, bas.oeil, e);
    visee = p5.Vector.lerp(haut.visee, bas.visee, e);
  } else if (etat === 'gagne') {
    let haut = vueEnsemble();
    oeil.lerp(p5.Vector.lerp(haut.oeil, createVector(fourgon.pos.x, fourgon.pos.y + 200, 260), 0.6), 0.025);
    visee.lerp(createVector(fourgon.pos.x, fourgon.pos.y, 0), 0.06);
  } else {
    cible = vueJeu();
    oeil.lerp(cible.oeil, 0.15);
    visee.lerp(cible.visee, 0.2);
  }
  perspective(PI / 3, width / height, 5, 20000);
  let tremblement = p5.Vector.random3D().mult(secousse);
  camera(oeil.x + tremblement.x, oeil.y + tremblement.y, oeil.z + tremblement.z, visee.x, visee.y, visee.z, 0, 0, -1);
}

function easeInOut(x) {
  return x < 0.5 ? 2 * x * x : 1 - pow(-2 * x + 2, 2) / 2;
}

function allumerLumieres() {
  let t = labyrinthe.taille;
  if (parametres.nuit) {
    ambientLight(60, 60, 85);
    directionalLight(40, 40, 70, 0.3, 0.5, -1);
    lightFalloff(1, 0.0, 0.00007);
    pointLight(255, 225, 170, voleur.pos.x, voleur.pos.y, t * 1.3);
    pointLight(80, 255, 140, fourgon.pos.x, fourgon.pos.y, t * 1.2);
    // gyrophares des deux policiers en chasse les plus proches
    policiers.filter((p) => p.chasse)
      .sort((a, b) => p5.Vector.dist(a.pos, voleur.pos) - p5.Vector.dist(b.pos, voleur.pos))
      .slice(0, 2)
      .forEach((p) => {
        let rouge = floor(frameCount / 8) % 2 === 0;
        pointLight(rouge ? 255 : 40, 40, rouge ? 40 : 255, p.pos.x, p.pos.y, t * 0.9);
      });
  } else {
    ambientLight(130, 130, 135);
    directionalLight(200, 195, 180, 0.4, 0.6, -1);
    directionalLight(60, 60, 80, -0.5, -0.3, -0.4);
  }
}

function dessinerPersonnages() {
  arbres.forEach((a) => a.show3D());
  lampadaires.forEach((l) => l.show3D(parametres.nuit));
  fourgon.show3D();
  obstacles.forEach((o) => o.show3D());
  policiers.concat(complices).forEach((p) => p.dessinerOmbre3D(p.r));
  if (!voleur.cache) {
    voleur.dessinerOmbre3D(voleur.r);
  }
  complices.forEach((c) => c.show3D());
  policiers.forEach((p) => p.show3D());
  voleur.show3D();
  oiseaux.forEach((o) => o.show3D());
  faucons.forEach((f) => f.show3D());
  particules.forEach((p) => p.show3D());
  fourgon.dessinerFaisceau();
}

// --- interface (dessinée dans hud, une image 2D par-dessus la 3D) ---

function dessinerHud() {
  hud.clear();
  // flash rouge / bleu des gyrophares à l'arrestation, flash blanc quand un drone éblouit
  if (flashArrestation > 0) {
    let rouge = floor(flashArrestation / 6) % 2 === 0;
    hud.noStroke();
    hud.fill(rouge ? color(255, 0, 0, flashArrestation * 1.6) : color(0, 60, 255, flashArrestation * 1.6));
    hud.rect(0, 0, hud.width, hud.height);
  }
  if (flashBlanc > 0) {
    hud.noStroke();
    hud.fill(255, 255, 255, flashBlanc * 18);
    hud.rect(0, 0, hud.width, hud.height);
  }
  if (etat === 'menu') {
    dessinerMenu();
    return;
  }
  dessinerBandeau();
  dessinerCarte();
  if (etat === 'compte') {
    let restant = ceil(minuteur / (DUREE_COMPTE / 3));
    panneauCentre(['NIVEAU ' + niveau, nouveautesNiveau(), restant > 0 ? String(restant) : 'GO !'], 0.45);
  } else if (etat === 'arrete') {
    panneauCentre(bilan, 0.6, color(255, 70, 70));
  } else if (etat === 'gagne') {
    panneauCentre(bilan, 0.6, color(90, 255, 140));
  } else if (etat === 'perdu') {
    panneauCentre(['FIN DE LA CAVALE', 'Score : ' + score + '   ·   Niveau atteint : ' + niveau,
      'Meilleur score : ' + meilleurScore, 'Entrée ou clic pour rejouer'], 0.7, color(255, 200, 80));
  } else if (enPause) {
    panneauCentre(['PAUSE', 'P pour reprendre'], 0.5);
  }
}

function nouveautesNiveau() {
  let p = parametres;
  let morceaux = [p.radios + ' radio', p.patrouilles + ' patrouille(s)'];
  if (p.gardien) {
    morceaux.push('1 gardien');
  }
  if (p.drones > 0) {
    morceaux.push(p.drones + ' drone(s)');
  }
  if (p.nuit) {
    morceaux.push('LA NUIT');
  }
  return 'Ville ' + p.cellulesX + ' × ' + p.cellulesY + ' (' + p.style + ', ' + labyrinthe.routes.length + ' routes vers le fourgon) · ' + morceaux.join(' · ');
}

function dessinerBandeau() {
  let g = hud;
  g.push();
  g.noStroke();
  g.fill(0, 0, 0, 150);
  g.rect(0, 0, g.width, 46);
  g.textSize(16);
  g.textAlign(LEFT, CENTER);
  g.fill(255);
  g.textStyle(BOLD);
  g.text('NIVEAU ' + niveau, 16, 23);
  g.textStyle(NORMAL);
  g.fill(255, 80, 80);
  g.text('♥'.repeat(max(0, vies)) + '♡'.repeat(max(0, 3 - vies)), 120, 23);
  g.fill(255);
  g.text('Score ' + score, 200, 23);
  g.text('Temps ' + nf(framesNiveau / 60, 1, 1) + ' s', 330, 23);
  let trouves = complices.filter((c) => c.suit).length;
  g.fill(255, 215, 80);
  g.text('Complices ' + trouves + '/' + complices.length, 460, 23);
  // jauge de sprint
  g.fill(255);
  g.text('Sprint', 600, 23);
  g.fill(255, 255, 255, 50);
  g.rect(655, 17, 80, 12, 6);
  g.fill(voleur.rechargeSprint === 0 ? color(90, 220, 255) : color(120));
  g.rect(655, 17, 80 * (1 - voleur.rechargeSprint / 180), 12, 6);
  // alerte : policier le plus proche, en cases réelles (champ de flux)
  let plusPres = Infinity;
  policiers.forEach((p) => {
    let k = labyrinthe.caseDe(p.pos);
    let d = labyrinthe.distanceChamp(champJoueur, k.c, k.r);
    if (d >= 0 && d < plusPres) {
      plusPres = d;
    }
  });
  if (plusPres <= 5) {
    g.fill(255, 70, 70);
    g.textStyle(BOLD);
    g.text('⚠ Policier à ' + plusPres + ' case' + (plusPres > 1 ? 's' : '') + ' !', 760, 23);
    g.textStyle(NORMAL);
  }
  g.textAlign(RIGHT, CENTER);
  g.fill(200);
  g.textSize(12);
  if (Vehicle.debug) {
    g.text('DEBUG · ' + round(frameRate()) + ' images/s', g.width - 16, 62);
  }
  g.text('Flèches : bouger · Espace : sprint · C : caméra (' + (modeCamera === 'poursuite' ? 'poursuite' : 'dessus') +
    ') · P : pause · D : debug', g.width - 16, 23);
  g.pop();
}

function dessinerCarte() {
  let g = hud;
  let lab = labyrinthe;
  let k = lab.pixelsCarte;
  let largeur = lab.carte.width;
  let hauteur = lab.carte.height;
  let x0 = g.width - largeur - 16;
  let y0 = g.height - hauteur - 16;
  let versCarte = (pos) => ({ x: x0 + (pos.x - lab.x0) / lab.taille * k, y: y0 + (pos.y - lab.y0) / lab.taille * k });

  g.push();
  g.noStroke();
  g.fill(0, 0, 0, 160);
  g.rect(x0 - 8, y0 - 28, largeur + 16, hauteur + 36, 10);
  g.fill(255);
  g.textSize(12);
  g.textAlign(LEFT, CENTER);
  g.text('CARTE — où sont les policiers', x0, y0 - 14);
  g.image(lab.carte, x0, y0);

  // routes différentes vers le fourgon (pendant le compte à rebours et en debug)
  if (etat === 'compte' || Vehicle.debug) {
    const couleursRoutes = [color(90, 255, 140), color(80, 200, 255), color(255, 180, 60), color(255, 120, 220)];
    lab.routes.forEach((route, i) => {
      g.noFill();
      g.stroke(couleursRoutes[i % couleursRoutes.length]);
      g.strokeWeight(max(1.5, k * 0.3));
      g.beginShape();
      route.forEach((kc) => g.vertex(x0 + (kc.c + 0.5) * k, y0 + (kc.r + 0.5) * k));
      g.endShape();
    });
    g.noStroke();
  }
  // fourgon
  let f = versCarte(fourgon.pos);
  g.fill(60, 255, 120);
  g.rect(f.x - k * 0.5, f.y - k * 0.35, k, k * 0.7, 2);
  // obstacles
  obstacles.forEach((o) => {
    let p = versCarte(o.pos);
    g.fill(o.mobile ? color(255, 60, 60) : color(255, 140, 30));
    g.circle(p.x, p.y, max(3, k * 0.45));
  });
  // complices
  complices.forEach((c) => {
    let p = versCarte(c.pos);
    g.fill(255, 215, 80);
    g.circle(p.x, p.y, max(3, k * 0.5));
  });
  // policiers : chemin vers le voleur pour ceux qui le chassent (en suivant le champ de flux)
  policiers.forEach((pol) => {
    let p = versCarte(pol.pos);
    if (pol.chasse) {
      g.stroke(255, 60, 60, 160);
      g.strokeWeight(max(1, k * 0.2));
      g.noFill();
      let ici = lab.caseDe(pol.pos);
      g.beginShape();
      g.vertex(p.x, p.y);
      for (let i = 0; i < 14; i++) {
        let suivante = lab.prochaineCase(champJoueur, ici.c, ici.r);
        if (suivante === null) {
          break;
        }
        ici = suivante;
        g.vertex(x0 + (ici.c + 0.5) * k, y0 + (ici.r + 0.5) * k);
      }
      g.endShape();
      g.noStroke();
      let pulsation = 1 + 0.4 * sin(frameCount * 0.3);
      g.fill(255, 50, 50, 90);
      g.circle(p.x, p.y, k * 1.6 * pulsation);
    }
    g.fill(pol.couleurCarte);
    g.circle(p.x, p.y, max(4, k * 0.8));
  });
  // voleur : triangle dans la direction de son cap
  let v = versCarte(voleur.pos);
  g.push();
  g.translate(v.x, v.y);
  g.rotate(voleur.cap);
  g.fill(255);
  g.stroke(0);
  g.strokeWeight(1);
  let s = max(5, k * 0.9);
  g.triangle(s, 0, -s * 0.6, -s * 0.6, -s * 0.6, s * 0.6);
  g.pop();
  // légende
  g.noStroke();
  g.textSize(11);
  let legende = [[color(255), 'toi'], [color(60, 120, 255), 'radio'], [color(80, 220, 255), 'patrouille'],
    [color(190, 90, 255), 'gardien'], [color(60, 255, 120), 'fourgon'], [color(255, 215, 80), 'complice']];
  let lx = x0;
  legende.forEach(([couleur, nom]) => {
    g.fill(couleur);
    g.circle(lx + 4, y0 + hauteur + 2, 7);
    g.fill(220);
    g.text(nom, lx + 10, y0 + hauteur + 2);
    lx += g.textWidth(nom) + 22;
  });
  g.pop();
}

function panneauCentre(lignes, opacite, couleurTitre = color(255)) {
  let g = hud;
  g.push();
  g.noStroke();
  g.fill(0, 0, 0, 255 * opacite * 0.6);
  let h = 70 + lignes.length * 34;
  g.rect(g.width / 2 - 330, g.height / 2 - h / 2, 660, h, 16);
  g.textAlign(CENTER, CENTER);
  lignes.forEach((ligne, i) => {
    g.fill(i === 0 ? couleurTitre : color(235));
    g.textSize(i === 0 ? 40 : (lignes.length === 3 && i === 2 && etat === 'compte' ? 46 : 18));
    g.textStyle(i === 0 ? BOLD : NORMAL);
    g.text(ligne, g.width / 2, g.height / 2 - h / 2 + 50 + i * 40);
  });
  g.pop();
}

function dessinerMenu() {
  let g = hud;
  g.push();
  g.noStroke();
  g.fill(0, 0, 0, 170);
  g.rect(0, 0, g.width, g.height);
  g.textAlign(CENTER, TOP);
  let x = g.width / 2;
  let y = max(30, g.height / 2 - 300);
  g.fill(255, 210, 60);
  g.textStyle(BOLD);
  g.textSize(54);
  g.text('LE CASSE', x, y);
  g.textSize(18);
  g.fill(230);
  g.text('Voleurs et policiers dans un labyrinthe 3D — steering behaviors de Craig Reynolds', x, y + 70);
  g.textStyle(NORMAL);
  g.textSize(15);
  let lignes = [
    'Tu es le voleur 🦹. Tu pars d\'un endroit au hasard : rejoins le fourgon de fuite (colonne de lumière verte).',
    'À chaque niveau, un nouveau labyrinthe au hasard, plus grand, plus de policiers, plus rapides… et la nuit à partir du niveau 5.',
    '',
    '🔵 Radio : connaît ta position (champ de flux) et te poursuit dès qu\'il te voit (pursue).',
    '🔦 Patrouille : fait sa ronde (wander) ; te repère dans le faisceau de sa lampe, puis te piste 4 s.',
    '🟣 Gardien : garde le fourgon (arrive) et te poursuit si tu entres dans sa zone.',
    '🟠 Plots : bloquent le passage (les policiers les évitent : avoid). 🔴 Drones : se promènent et t\'éblouissent.',
    '🟡 Complices : touche-les, ils te suivent (arrive + séparation) et fuient la police (evade) : +300 chacun.',
    '',
    'Flèches : ↑ avancer, ↓ reculer, ← → tourner · Espace : sprint · C : vue de dessus (flèches absolues)',
    'P : pause · D : debug (champ de flux, vecteurs, zones de vision)',
    '🐦 Au-dessus de la ville : des pigeons en volée (boids) chassés par un faucon (comme le requin de 10-Boids).',
  ];
  lignes.forEach((ligne, i) => g.text(ligne, x, y + 120 + i * 26));
  g.textStyle(BOLD);
  g.textSize(22);
  g.fill(90, 255, 140);
  g.text(floor(frameCount / 30) % 2 === 0 ? 'Entrée ou clic pour commencer' : '', x, y + 120 + lignes.length * 26 + 20);
  g.textStyle(NORMAL);
  g.textSize(14);
  g.fill(200);
  g.text('Meilleur score : ' + meilleurScore, x, y + 120 + lignes.length * 26 + 60);
  g.pop();
}

// --- clavier, souris, fenêtre ---

function keyPressed() {
  if (keyCode === ENTER && (etat === 'menu' || etat === 'perdu')) {
    nouvellePartie();
  } else if (key === ' ' && etat === 'jeu') {
    voleur.sprinter();
  } else if (key === 'p' || key === 'P') {
    enPause = !enPause;
  } else if (key === 'd' || key === 'D') {
    Vehicle.debug = !Vehicle.debug;
  } else if (key === 'c' || key === 'C') {
    modeCamera = modeCamera === 'poursuite' ? 'dessus' : 'poursuite';
  } else if ((key === 'n' || key === 'N') && etat === 'jeu') {
    // raccourci pour la démo / la vidéo : niveau suivant
    gagnerNiveau();
  }
  if ([LEFT_ARROW, RIGHT_ARROW, UP_ARROW, DOWN_ARROW].includes(keyCode) || key === ' ') {
    return false;
  }
}

function mousePressed() {
  if (etat === 'menu' || etat === 'perdu') {
    nouvellePartie();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  creerHud();
  labyrinthe.preparerCarte(tailleCaseCarte());
}

// meilleur score gardé dans le navigateur (si le stockage est disponible)
function lireMeilleurScore() {
  try {
    return parseInt(localStorage.getItem('leCasse.meilleurScore') || '0', 10);
  } catch (e) {
    return 0;
  }
}

function enregistrerMeilleurScore() {
  meilleurScore = max(meilleurScore, score);
  try {
    localStorage.setItem('leCasse.meilleurScore', String(meilleurScore));
  } catch (e) {
    // stockage indisponible : tant pis
  }
}
