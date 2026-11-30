// 11-VoituresNeurones : des voitures pilotées par des RÉSEAUX DE NEURONES (TensorFlow.js)
// qui apprennent un circuit par ALGORITHME GÉNÉTIQUE, comme chez le professeur
// (9-VoitureSuitCircuit genetic algo et 9b - Voiture suit circuit version 2).
// Le réseau ne déplace jamais la voiture : il donne une vitesse souhaitée, et la voiture
// applique le STEERING de Reynolds (force = souhaitée - vitesse, limitée, applyForce).
//
// Recommandations de l'utilisateur, toutes réglables :
// - nombre de rayons, angle de vue et distance de vue (capteurs, Daniel Shiffman) ;
// - topologie : nombre de couches cachées, neurones par couche, activation ;
// - circuits plus ou moins complexes ; circuits ratés gardés avec zones de crash et mesures ;
// - meilleurs cerveaux nommés (noms de joueurs) et duel entre deux cerveaux nommés.

let circuit;
let cars = [];
let savedCars = [];
let garage;
let panneau;
let debugCheckbox;

// mode : 'entrainement' (algorithme génétique) ou 'duel' (deux cerveaux nommés)
let mode = 'entrainement';
let enPause = false;

// réglages (valeurs par défaut du prof en 9b)
let reglagesCircuit = { type: 'lego', complexite: 10, largeur: 100, nouveauAChaqueGeneration: false };
let capteurs = { nbRayons: 5, angleVue: 120, distanceVue: 150, vitesse: true };
let reseau = { nbCouches: 1, neurones: 20, activation: 'sigmoid' };
let reglagesGA = { population: 50, selection: 'tournoi', tauxMutation: 0.15, ecartMutation: 0.1, objectif: 60, poidsVitesse: 1 };
// pilotage : 'pedales' (accélérer / freiner, comportements de Vehicle) ou 'prof' (9b)
let conduite = { vitesseMax: 6, forceMax: 0.5, cycles: 1, pilotage: 'pedales' };

// entraînement
let generation = 0;
let entrainementTermine = false;
let historique = [];
let meilleur = null;

// circuit courant : graine (pour le rejouer) et statistiques
let graineCircuit = 0;
let statsCircuit = null;
let mesuresCircuit = null;
let circuitsGardes = [];
let afficherCrashs = true;
let afficherCerveau = true;

// VOIR l'apprentissage : trajets des meilleures de chaque génération, bilan de la
// dernière génération, progression (meilleur % du tour), voiture cliquée
let tracesGenerations = [];
let meilleursProgres = [];
let bilanGeneration = null;
let momentBilan = -100000;
let voitureChoisie = null;
let afficherTraces = true;
let afficherBilan = true;
let infoBilan;

// PROGRAMME D'ENTRAÎNEMENT DES CATÉGORIES (visible) : une catégorie = un nombre de
// neurones + une fonction d'activation. Chaque catégorie apprend sur 4 circuits de plus
// en plus complexes (on passe au suivant quand 80 % arrivent, ou après 30 générations),
// puis son champion est nommé ("Relu-8"…) et rangé dans le garage (pour le championnat 12).
// Circuits de plus en plus complexes ET de plus en plus étroits, puis des circuits Perlin
// (virages anguleux du prof v9), pour mieux généraliser.
const PHASES_PROGRAMME = [
  { type: 'lego', complexite: 6, largeur: 110, graine: 101 },
  { type: 'lego', complexite: 14, largeur: 100, graine: 202 },
  { type: 'lego', complexite: 24, largeur: 95, graine: 303 },
  { type: 'lego', complexite: 34, largeur: 90, graine: 404 },
  { type: 'lego', complexite: 46, largeur: 80, graine: 505 },
  { type: 'perlin', complexite: 0, largeur: 110, graine: 606 },
  { type: 'perlin', complexite: 0, largeur: 95, graine: 707 },
];
const CATEGORIES = [];
['sigmoid', 'relu', 'tanh'].forEach((activation) => {
  [[4], [8], [16], [8, 8]].forEach((couches) => CATEGORIES.push({ activation: activation, couches: couches }));
});
const NOMS_ACTIVATION = { sigmoid: 'Sigma', relu: 'Relu', tanh: 'Tanh' };
let programme = null;
let menuCategorie;
let infoProgramme;

function nomCategorie(cat) {
  return `${NOMS_ACTIVATION[cat.activation]}-${cat.couches.join('x')}`;
}

// duel
let duel = { joueur1: '', joueur2: '', tours: 1, resultats: null, sauvegardeEntrainement: null };

// éléments du panneau mis à jour en cours de route
let infoTopologie;
let infoCircuit;
let infoGarage;
let infoDuel;
let champNom;
let menuJoueur1;
let menuJoueur2;
let menuCircuits;

let couleursVoitures = [[255, 190, 11], [58, 134, 255], [255, 0, 110], [6, 214, 160], [131, 56, 236],
  [251, 86, 7], [0, 180, 216], [241, 91, 181], [254, 228, 64], [144, 190, 109]];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  describe('Des voitures pilotées par des réseaux de neurones apprennent à faire le tour d\'un circuit.');
  // TensorFlow sur le processeur, comme le prof
  tf.setBackend('cpu');

  garage = new Garage();
  circuitsGardes = lireCircuitsGardes();
  circuit = new Circuit();
  genererCircuit(nouvelleGraine());
  nouvellePopulation();
  creerPanneau();
}

// ---------------------------------------------------------------------------
// Circuit
// ---------------------------------------------------------------------------
function nouvelleGraine() {
  return floor(Math.random() * 1000000);
}

// la graine rend le circuit reproductible (pour le rejouer plus tard)
function genererCircuit(graine) {
  graineCircuit = graine;
  circuit.distanceVue = distanceVueMax();
  randomSeed(graine);
  noiseSeed(graine);
  if (reglagesCircuit.type === 'lego') {
    circuit.genererLego(reglagesCircuit.complexite, reglagesCircuit.largeur);
  } else {
    circuit.genererPerlin(reglagesCircuit.largeur);
  }
  randomSeed(nouvelleGraine());
  statsCircuit = { crashs: [], generations: 0, meilleurTaux: 0, causes: {} };
  // les trajets dessinés appartenaient à l'ancien circuit
  tracesGenerations = [];
  mesuresCircuit = circuit.mesures();
  mettreAJourInfos();
}

// les rayons les plus longs déterminent les murs à regarder
function distanceVueMax() {
  let d = capteurs.distanceVue;
  cars.forEach((car) => {
    d = max(d, car.capteurs.distanceVue);
  });
  return d;
}

// ---------------------------------------------------------------------------
// Population (entraînement)
// ---------------------------------------------------------------------------
function couchesCachees() {
  return new Array(reseau.nbCouches).fill(reseau.neurones);
}

function nbEntrees() {
  return capteurs.nbRayons + (capteurs.vitesse ? 1 : 0);
}

// une voiture sur la ligne de départ ; cerveau = NeuralNetwork à copier, ou null (aléatoire)
function creerVoiture(cerveau, capteursVoiture = capteurs, numeroPlace = 0, pilotageVoiture = conduite.pilotage) {
  let place = circuit.placeDepart(numeroPlace);
  let definition = cerveau || { couches: couchesCachees(), activation: reseau.activation };
  let voiture = new VoitureNeurones(place.pos.x, place.pos.y, place.angle, capteursVoiture, definition,
    conduite.vitesseMax, conduite.forceMax);
  voiture.pilotage = pilotageVoiture;
  voiture.checkpointIndex = circuit.indexCheckpointDepart;
  voiture.couleur = random(couleursVoitures);
  return voiture;
}

function libererTout() {
  voitureChoisie = null;
  cars.forEach((car) => car.dispose());
  savedCars.forEach((car) => car.dispose());
  cars = [];
  savedCars = [];
}

// population de cerveaux aléatoires (topologie ou capteurs changés)
function nouvellePopulation() {
  libererTout();
  if (meilleur) {
    meilleur.brain.dispose();
    meilleur = null;
  }
  generation = 0;
  historique = [];
  meilleursProgres = [];
  tracesGenerations = [];
  bilanGeneration = null;
  entrainementTermine = false;
  circuit.distanceVue = capteurs.distanceVue;
  circuit.calculerFenetres();
  for (let i = 0; i < reglagesGA.population; i++) {
    cars.push(creerVoiture(null));
  }
  mettreAJourInfos();
}

// remet toute la génération courante au départ (même cerveaux), ex. après un nouveau circuit
function relancerGeneration() {
  let tous = [...cars, ...savedCars];
  let nouvelles = tous.map((car) => {
    let v = creerVoiture(car.brain, car.capteurs, 0, car.pilotage);
    v.nom = car.nom;
    v.toursAFaire = car.toursAFaire;
    v.couleur = car.couleur;
    v.parentId = car.parentId;
    v.parentScore = car.parentScore;
    v.nbMutations = car.nbMutations;
    v.generationNaissance = car.generationNaissance;
    return v;
  });
  libererTout();
  cars = nouvelles;
}

// ---------------------------------------------------------------------------
// Simulation
// ---------------------------------------------------------------------------
function simulerUnPas() {
  for (let car of cars) {
    car.applyBehaviors(circuit);
    car.update();
    car.checkCheckpoints(circuit.checkpoints, circuit.indexCheckpointDepart);
    car.checkCollisions(circuit);
  }
  for (let i = cars.length - 1; i >= 0; i--) {
    let car = cars[i];
    if (car.dead) {
      if (!car.finished) {
        statsCircuit.causes[car.causeMort] = (statsCircuit.causes[car.causeMort] || 0) + 1;
        if ((car.causeMort === 'mur' || car.causeMort === 'hors écran') && statsCircuit.crashs.length < 600) {
          statsCircuit.crashs.push([round(car.pos.x), round(car.pos.y)]);
        }
      }
      savedCars.push(cars.splice(i, 1)[0]);
    }
  }
  if (cars.length === 0) {
    if (mode === 'duel') {
      finDuel();
    } else {
      finDeGeneration();
    }
  }
}

function finDeGeneration() {
  let arrivees = savedCars.filter((c) => c.finished).length;
  let taux = arrivees / savedCars.length;
  historique.push(taux);
  if (historique.length > 200) {
    historique.shift();
  }
  statsCircuit.generations++;
  statsCircuit.meilleurTaux = max(statsCircuit.meilleurTaux, taux);

  // meilleur cerveau depuis le début (celui qu'on pourra nommer)
  let champion = savedCars.reduce((a, b) => (b.score > a.score ? b : a));
  if (meilleur === null || champion.score >= meilleur.score) {
    if (meilleur) {
      meilleur.brain.dispose();
    }
    meilleur = {
      brain: champion.brain.copy(),
      capteurs: { ...champion.capteurs },
      pilotage: champion.pilotage,
      score: champion.score,
      generation: generation,
      taux: taux,
    };
  }

  // objectif du prof : assez de voitures à l'arrivée -> on arrête de muter
  if (taux * 100 >= reglagesGA.objectif) {
    entrainementTermine = true;
  }

  // circuit raté : gardé automatiquement pour l'étudier
  let circuitRate = reglagesCircuit.nouveauAChaqueGeneration ? taux === 0 && generation > 0
    : statsCircuit.generations === 10 && statsCircuit.meilleurTaux === 0;
  if (circuitRate) {
    garderCircuit('raté automatiquement');
  }

  // pour VOIR l'apprentissage : trajet de la voiture allée le plus loin, progression,
  // causes des morts de cette génération
  let plusLoin = savedCars.reduce((a, b) => (b.checkpointsPasses > a.checkpointsPasses ? b : a));
  let progres = min(1, plusLoin.checkpointsPasses / circuit.checkpoints.length);
  meilleursProgres.push(progres);
  if (meilleursProgres.length > 200) {
    meilleursProgres.shift();
  }
  tracesGenerations.push({ generation: generation, trace: plusLoin.trace, progres: progres });
  if (tracesGenerations.length > 12) {
    tracesGenerations.shift();
  }
  let causes = {};
  savedCars.forEach((c) => {
    causes[c.causeMort] = (causes[c.causeMort] || 0) + 1;
  });
  voitureChoisie = null;
  if (programme) {
    noterChampionProgramme();
  }

  // prof (version 9) : un nouveau circuit à chaque génération
  if (reglagesCircuit.nouveauAChaqueGeneration) {
    genererCircuit(nouvelleGraine());
  }
  let selection = nextGeneration();
  bilanGeneration = {
    ...selection,
    generation: generation,
    arrivees: round(taux * 100),
    progres: round(progres * 100),
    causes: causes,
  };
  momentBilan = millis();
  generation++;
  mettreAJourInfos();
  if (programme) {
    avancerProgramme(taux);
  }
}

// texte du bilan de la dernière génération (bannière et panneau)
function texteBilan() {
  if (!bilanGeneration) {
    return ['La première génération roule : des cerveaux tirés au hasard.'];
  }
  let b = bilanGeneration;
  let causes = Object.entries(b.causes).map(([c, n]) => `${n} ${c}`).join(', ');
  return [
    `Génération ${b.generation} terminée : la meilleure a fait ${b.progres} % du tour, ${b.arrivees} % sont arrivées.`,
    `Fin des voitures : ${causes}.`,
    `Sélection : ${b.nbParents} parents différents ; la voiture n°${b.favoriId} (${b.favoriCp} checkpoints) a eu ${b.nbFavori} enfants.`,
    entrainementTermine ? 'Objectif atteint : les enfants sont des copies exactes (plus de mutation).'
      : `Mutation : en moyenne ${nf(b.mutationsMoyennes, 1, 1)} poids modifiés sur ${b.parametres} par enfant.`,
  ];
}

// ---------------------------------------------------------------------------
// Programme d'entraînement des catégories
// ---------------------------------------------------------------------------
function lancerProgramme(categories) {
  if (mode === 'duel') {
    retourEntrainement();
  }
  arreterProgramme();
  programme = { file: categories.slice(), faites: [], categorie: null };
  categorieSuivante();
}

function arreterProgramme() {
  if (programme && programme.champion) {
    programme.champion.brain.dispose();
  }
  programme = null;
}

function categorieSuivante() {
  if (programme.file.length === 0) {
    let faites = programme.faites;
    arreterProgramme();
    infoProgramme.html(`Programme terminé : <b>${faites.join(', ')}</b> rangés dans le garage. ` +
      'Va dans la rubrique 🏆 Championnat pour les faire courir.');
    remplirMenusJoueurs();
    return;
  }
  let cat = programme.file.shift();
  programme.categorie = cat;
  programme.phase = 0;
  programme.genPhase = 0;
  programme.journal = [];
  programme.champion = null;
  programme.cleChampion = -1;
  // réglages de la catégorie (les mêmes pour toutes : la comparaison est juste)
  reseau.nbCouches = cat.couches.length;
  reseau.neurones = cat.couches[0];
  reseau.activation = cat.activation;
  conduite.pilotage = 'pedales';
  reglagesGA.population = 40;
  reglagesGA.objectif = 101;
  reglagesGA.poidsVitesse = 1;
  reglagesCircuit.nouveauAChaqueGeneration = false;
  appliquerPhase(PHASES_PROGRAMME[0]);
  nouvellePopulation();
  mettreAJourInfoProgramme();
}

// un circuit du programme (type, complexité, largeur, graine)
function appliquerPhase(phase) {
  reglagesCircuit.type = phase.type;
  reglagesCircuit.complexite = phase.complexite;
  reglagesCircuit.largeur = phase.largeur;
  genererCircuit(phase.graine);
}

function nomPhase(phase) {
  return phase.type === 'lego' ? `LEGO c${phase.complexite} l${phase.largeur}` : `Perlin l${phase.largeur}`;
}

// avant la nouvelle génération : le champion de la catégorie = la meilleure voiture
// (circuit le plus difficile atteint, arrivée, score × vitesse)
function noterChampionProgramme() {
  savedCars.forEach((c) => {
    let vitesse = min(1, c.distanceParcourue / max(1, c.frameCount) / c.maxSpeed);
    let cle = programme.phase * 1e6 + (c.finished ? 5e5 : 0) + c.score * (1 + vitesse);
    if (cle > programme.cleChampion) {
      programme.cleChampion = cle;
      if (programme.champion) {
        programme.champion.brain.dispose();
      }
      programme.champion = { brain: c.brain.copy(), capteurs: { ...c.capteurs }, generation: generation, phase: programme.phase };
    }
  });
}

// après la nouvelle génération : circuit suivant, ou catégorie terminée
function avancerProgramme(taux) {
  programme.genPhase++;
  let assez = taux >= 0.8 || programme.genPhase >= 30;
  if (!assez) {
    mettreAJourInfoProgramme();
    return;
  }
  programme.journal.push(`${nomPhase(PHASES_PROGRAMME[programme.phase])} : ${programme.genPhase} gén., ${round(taux * 100)} %`);
  programme.phase++;
  programme.genPhase = 0;
  if (programme.phase < PHASES_PROGRAMME.length) {
    appliquerPhase(PHASES_PROGRAMME[programme.phase]);
    relancerGeneration();
    mettreAJourInfoProgramme();
    return;
  }
  // catégorie terminée : on nomme et on range le champion (avec sa distance de vue)
  let nom = `${nomCategorie(programme.categorie)} vue${programme.champion.capteurs.distanceVue}`;
  garage.garder(nom, programme.champion.brain, programme.champion.capteurs, {
    generation: programme.champion.generation,
    programme: programme.journal.join(' · '),
    circuit: `programme ${PHASES_PROGRAMME.length} circuits (LEGO c6 → c46, puis Perlin)`,
  }, 'pedales');
  programme.faites.push(nom);
  remplirMenusJoueurs();
  categorieSuivante();
}

function mettreAJourInfoProgramme() {
  if (!infoProgramme) {
    return;
  }
  if (!programme) {
    infoProgramme.html('Aucun programme en cours.');
    return;
  }
  let phase = PHASES_PROGRAMME[min(programme.phase, PHASES_PROGRAMME.length - 1)];
  infoProgramme.html(`Catégorie <b>${nomCategorie(programme.categorie)}</b> (vue ${capteurs.distanceVue} px) · circuit ${programme.phase + 1} / ` +
    `${PHASES_PROGRAMME.length} (${nomPhase(phase)}) · génération ${programme.genPhase + 1} sur ce circuit` +
    `${programme.journal.length ? '<br>Fait : ' + programme.journal.join(' · ') : ''}` +
    `${programme.faites.length ? '<br>Champions rangés : ' + programme.faites.join(', ') : ''}` +
    `${programme.file.length ? '<br>Ensuite : ' + programme.file.map(nomCategorie).join(', ') : ''}`);
}

// ---------------------------------------------------------------------------
// Circuits gardés (pour comprendre pourquoi certains circuits sont difficiles)
// ---------------------------------------------------------------------------
function lireCircuitsGardes() {
  try {
    return JSON.parse(localStorage.getItem('voituresNeurones.circuits')) || [];
  } catch (erreur) {
    return [];
  }
}

function enregistrerCircuitsGardes() {
  try {
    localStorage.setItem('voituresNeurones.circuits', JSON.stringify(circuitsGardes));
  } catch (erreur) {
    // stockage indisponible : la liste reste en mémoire
  }
}

function garderCircuit(raison) {
  let deja = circuitsGardes.find((c) => c.graine === graineCircuit && c.type === reglagesCircuit.type);
  let fiche = {
    nom: `${reglagesCircuit.type === 'lego' ? 'LEGO' : 'Perlin'} c${reglagesCircuit.complexite} · ${raison} · #${graineCircuit % 1000}`,
    type: reglagesCircuit.type,
    complexite: reglagesCircuit.complexite,
    largeur: reglagesCircuit.largeur,
    graine: graineCircuit,
    ecran: [width, height],
    generations: statsCircuit.generations,
    meilleurTaux: statsCircuit.meilleurTaux,
    causes: { ...statsCircuit.causes },
    crashs: statsCircuit.crashs.slice(0, 300),
    mesures: { longueur: mesuresCircuit.longueur, rayonMin: mesuresCircuit.rayonMin, nbViragesSerres: mesuresCircuit.nbViragesSerres },
  };
  if (deja) {
    Object.assign(deja, fiche);
  } else {
    circuitsGardes.push(fiche);
    if (circuitsGardes.length > 30) {
      circuitsGardes.shift();
    }
  }
  enregistrerCircuitsGardes();
  remplirMenuCircuits();
}

function rejouerCircuit(index) {
  let fiche = circuitsGardes[index];
  if (!fiche) {
    return;
  }
  reglagesCircuit.type = fiche.type;
  reglagesCircuit.complexite = fiche.complexite;
  reglagesCircuit.largeur = fiche.largeur;
  reglagesCircuit.nouveauAChaqueGeneration = false;
  genererCircuit(fiche.graine);
  // on remet les zones de crash mémorisées pour les revoir
  statsCircuit.crashs = fiche.crashs.slice();
  relancerGeneration();
  mettreAJourInfos();
}

// ---------------------------------------------------------------------------
// Cerveaux nommés et duel
// ---------------------------------------------------------------------------
function garderMeilleurCerveau() {
  let nom = champNom.value().trim();
  if (nom === '') {
    infoGarage.html('Donne d\'abord un nom (ex. le nom du joueur).');
    return;
  }
  let source = meilleur;
  if (source === null) {
    let enTete = voitureEnTete();
    if (!enTete) {
      return;
    }
    source = { brain: enTete.brain, capteurs: enTete.capteurs, pilotage: enTete.pilotage, score: enTete.score, generation: generation, taux: 0 };
  }
  garage.garder(nom, source.brain, source.capteurs, {
    generation: source.generation,
    score: round(source.score),
    tauxReussite: round(source.taux * 100),
    circuit: `${reglagesCircuit.type} c${reglagesCircuit.complexite} l${reglagesCircuit.largeur}`,
  }, source.pilotage);
  infoGarage.html(`Cerveau <b>${nom}</b> gardé : ${garage.description(nom)}`);
  remplirMenusJoueurs();
}

function lancerDuel() {
  let noms = [menuJoueur1.value(), menuJoueur2.value()].filter((n) => n && garage.cerveaux[n]);
  if (noms.length === 0) {
    infoDuel.html('Garde d\'abord au moins un cerveau nommé.');
    return;
  }
  // on met l'entraînement de côté (il reprendra au retour)
  if (mode === 'entrainement') {
    duel.sauvegardeEntrainement = { cars: cars, savedCars: savedCars };
    cars = [];
    savedCars = [];
  } else {
    libererTout();
  }
  mode = 'duel';
  duel.resultats = null;
  let couleurs = [[62, 255, 139], [255, 120, 60]];
  noms.forEach((nom, i) => {
    let cerveau = garage.reseau(nom);
    let v = creerVoiture(cerveau, garage.cerveaux[nom].capteurs, i, garage.cerveaux[nom].pilotage || 'prof');
    cerveau.dispose();
    v.nom = nom;
    v.toursAFaire = duel.tours;
    v.couleur = couleurs[i];
    cars.push(v);
  });
  circuit.distanceVue = distanceVueMax();
  circuit.calculerFenetres();
  infoDuel.html(`Duel en cours : <b>${noms.join('</b> contre <b>')}</b> (${duel.tours} tour${duel.tours > 1 ? 's' : ''}).`);
}

function finDuel() {
  duel.resultats = savedCars.map((car) => ({
    nom: car.nom,
    arrivee: car.finished,
    cause: car.causeMort,
    tours: car.laps,
    checkpoints: car.checkpointsPasses,
    temps: car.frameCount / 60,
    couleur: car.couleur,
  }));
  // classement : arrivées d'abord (plus rapide), puis plus de checkpoints
  duel.resultats.sort((a, b) => {
    if (a.arrivee !== b.arrivee) {
      return a.arrivee ? -1 : 1;
    }
    if (a.arrivee) {
      return a.temps - b.temps;
    }
    return b.checkpoints - a.checkpoints;
  });
  voitureChoisie = null;
  savedCars.forEach((car) => car.dispose());
  savedCars = [];
  let premier = duel.resultats[0];
  infoDuel.html(`Duel terminé : <b>${premier.nom}</b> gagne (${premier.arrivee ? 'arrivée en ' + nf(premier.temps, 1, 1) + ' s' : premier.checkpoints + ' checkpoints'}).`);
}

function retourEntrainement() {
  if (mode !== 'duel') {
    return;
  }
  libererTout();
  mode = 'entrainement';
  duel.resultats = null;
  if (duel.sauvegardeEntrainement) {
    cars = duel.sauvegardeEntrainement.cars;
    savedCars = duel.sauvegardeEntrainement.savedCars;
    duel.sauvegardeEntrainement = null;
    relancerGeneration();
  } else {
    nouvellePopulation();
  }
  circuit.distanceVue = distanceVueMax();
  circuit.calculerFenetres();
  infoDuel.html('');
}

// ---------------------------------------------------------------------------
// Panneau
// ---------------------------------------------------------------------------

// exécute fn un peu plus tard (une seule fois) : évite de recréer 50 réseaux à chaque
// petit mouvement d'un curseur
let minuteries = {};
function plusTard(cle, fn) {
  clearTimeout(minuteries[cle]);
  minuteries[cle] = setTimeout(fn, 350);
}

function remplirMenu(menu, options, valeur) {
  menu.elt.innerHTML = '';
  options.forEach(([v, texte]) => menu.option(texte, v));
  if (valeur !== undefined && options.some(([v]) => v === valeur)) {
    menu.selected(valeur);
  }
}

function remplirMenusJoueurs() {
  let noms = garage.noms();
  let options = noms.length > 0 ? noms.map((n) => [n, n]) : [['', '(aucun cerveau nommé)']];
  remplirMenu(menuJoueur1, options, menuJoueur1.value() || noms[0]);
  remplirMenu(menuJoueur2, options, menuJoueur2.value() || noms[1] || noms[0]);
}

function remplirMenuCircuits() {
  let options = circuitsGardes.length > 0
    ? circuitsGardes.map((c, i) => [String(i), c.nom]).reverse()
    : [['', '(aucun circuit gardé)']];
  remplirMenu(menuCircuits, options);
}

function creerPanneau() {
  panneau = new PanneauReglages('Réglages (cliquer pour replier)');

  // --- voir l'apprentissage
  panneau.ajouterGroupe('Voir comment elles apprennent');
  panneau.ajouterTexte(
    '<b>1.</b> Chaque voiture regarde avec ses rayons (jaunes). ' +
    '<b>2.</b> Son réseau de neurones transforme ce qu\'elle voit en virage + poussée. ' +
    '<b>3.</b> Le steering applique la force (souhaitée − vitesse). ' +
    '<b>4.</b> Quand toutes sont arrêtées, les meilleures deviennent parents : ' +
    'leurs enfants reçoivent une copie du cerveau avec quelques poids mutés.<br>' +
    'Clique sur une voiture pour voir son cerveau, ses capteurs et sa famille.');
  panneau.ajouterCaseACocher('Trajets des meilleures (rouge = anciennes, vert = récentes)', afficherTraces, (coche) => {
    afficherTraces = coche;
  });
  panneau.ajouterCaseACocher('Bilan à chaque fin de génération', afficherBilan, (coche) => {
    afficherBilan = coche;
  });
  panneau.ajouterBouton('Pause / reprise (P)', () => {
    enPause = !enPause;
  });
  panneau.ajouterBouton('Un pas (S)', () => {
    enPause = true;
    simulerUnPas();
  });
  infoBilan = panneau.ajouterTexte('');

  // --- programme des catégories
  panneau.ajouterGroupe('Entraîner les catégories (pour le championnat)');
  panneau.ajouterTexte('Une catégorie = un nombre de neurones + une fonction d\'activation. Elle apprend sur ' +
    `${PHASES_PROGRAMME.length} circuits de plus en plus complexes et étroits (LEGO, puis Perlin), puis son champion ` +
    'est nommé (ex. « Tanh-4 vue250 ») et rangé dans le garage. La <b>distance de vue</b> utilisée est celle du ' +
    'groupe Capteurs. Monte l\'accélération pour aller plus vite.');
  menuCategorie = panneau.ajouterMenuDeroulant('Catégorie', CATEGORIES.map((c, i) => [String(i), nomCategorie(c)]), '5', () => {});
  panneau.ajouterBouton('Entraîner cette catégorie', () => lancerProgramme([CATEGORIES[int(menuCategorie.value())]]));
  panneau.ajouterBouton('Entraîner les 12 catégories', () => lancerProgramme(CATEGORIES));
  panneau.ajouterBouton('Arrêter le programme', () => {
    arreterProgramme();
    mettreAJourInfoProgramme();
  });
  infoProgramme = panneau.ajouterTexte('Aucun programme en cours.');

  // --- circuit
  panneau.ajouterGroupe('Circuit (algorithmes du prof)');
  panneau.ajouterMenuDeroulant('Type de circuit', [
    ['lego', 'LEGO (version 9b)'],
    ['perlin', 'Perlin (version 9)'],
  ], reglagesCircuit.type, (valeur) => {
    reglagesCircuit.type = valeur;
    genererCircuit(nouvelleGraine());
    relancerGeneration();
  });
  panneau.ajouterCurseur('Complexité (LEGO)', 1, 50, reglagesCircuit.complexite, 1, (valeur) => {
    reglagesCircuit.complexite = valeur;
    plusTard('circuit', () => {
      genererCircuit(nouvelleGraine());
      relancerGeneration();
    });
  });
  panneau.ajouterCurseur('Largeur de piste', 40, 160, reglagesCircuit.largeur, 5, (valeur) => {
    reglagesCircuit.largeur = valeur;
    plusTard('circuit', () => {
      genererCircuit(nouvelleGraine());
      relancerGeneration();
    });
  });
  panneau.ajouterCaseACocher('Nouveau circuit à chaque génération (prof v9)', reglagesCircuit.nouveauAChaqueGeneration, (coche) => {
    reglagesCircuit.nouveauAChaqueGeneration = coche;
  });
  panneau.ajouterBouton('Nouveau circuit (N)', () => {
    genererCircuit(nouvelleGraine());
    relancerGeneration();
  });
  panneau.ajouterBouton('Garder ce circuit', () => garderCircuit('gardé'));
  menuCircuits = panneau.ajouterMenuDeroulant('Circuits gardés', [['', '(aucun circuit gardé)']], '', () => {});
  panneau.ajouterBouton('Rejouer ce circuit', () => rejouerCircuit(int(menuCircuits.value())));
  panneau.ajouterCaseACocher('Zones de crash et virage le plus serré', afficherCrashs, (coche) => {
    afficherCrashs = coche;
  });
  infoCircuit = panneau.ajouterTexte('');

  // --- capteurs
  panneau.ajouterGroupe('Capteurs (rayons, Daniel Shiffman)');
  panneau.ajouterCurseur('Nombre de rayons', 1, 15, capteurs.nbRayons, 1, (valeur) => {
    capteurs.nbRayons = valeur;
    plusTard('population', nouvellePopulation);
  });
  panneau.ajouterCurseur('Angle de vue (°)', 10, 360, capteurs.angleVue, 5, (valeur) => {
    capteurs.angleVue = valeur;
    plusTard('population', nouvellePopulation);
  });
  panneau.ajouterCurseur('Distance de vue (px)', 30, 400, capteurs.distanceVue, 10, (valeur) => {
    capteurs.distanceVue = valeur;
    plusTard('population', nouvellePopulation);
  });
  panneau.ajouterCaseACocher('Entrée vitesse (prof 9b)', capteurs.vitesse, (coche) => {
    capteurs.vitesse = coche;
    nouvellePopulation();
  });

  // --- réseau
  panneau.ajouterGroupe('Réseau de neurones (topologie)');
  panneau.ajouterCurseur('Couches cachées', 0, 4, reseau.nbCouches, 1, (valeur) => {
    reseau.nbCouches = valeur;
    plusTard('population', nouvellePopulation);
  });
  panneau.ajouterCurseur('Neurones par couche', 1, 40, reseau.neurones, 1, (valeur) => {
    reseau.neurones = valeur;
    plusTard('population', nouvellePopulation);
  });
  panneau.ajouterMenuDeroulant('Activation', [
    ['sigmoid', 'sigmoïde (prof)'],
    ['relu', 'ReLU'],
    ['tanh', 'tanh'],
  ], reseau.activation, (valeur) => {
    reseau.activation = valeur;
    nouvellePopulation();
  });
  infoTopologie = panneau.ajouterTexte('');
  panneau.ajouterBouton('Nouvelle population (R)', () => nouvellePopulation());

  // --- génétique
  panneau.ajouterGroupe('Algorithme génétique');
  panneau.ajouterCurseur('Voitures par génération', 10, 150, reglagesGA.population, 10, (valeur) => {
    reglagesGA.population = valeur;
    plusTard('population', nouvellePopulation);
  });
  panneau.ajouterMenuDeroulant('Sélection', [
    ['tournoi', 'Tournoi de 5 (prof 9b)'],
    ['roulette', 'Roulette (prof 9)'],
  ], reglagesGA.selection, (valeur) => {
    reglagesGA.selection = valeur;
  });
  panneau.ajouterCurseur('Taux de mutation', 0, 0.5, reglagesGA.tauxMutation, 0.01, (valeur) => {
    reglagesGA.tauxMutation = valeur;
  });
  panneau.ajouterCurseur('Amplitude de mutation', 0.01, 1, reglagesGA.ecartMutation, 0.01, (valeur) => {
    reglagesGA.ecartMutation = valeur;
  });
  panneau.ajouterCurseur('Récompense de la vitesse', 0, 3, reglagesGA.poidsVitesse, 0.1, (valeur) => {
    reglagesGA.poidsVitesse = valeur;
  });
  panneau.ajouterCurseur('Objectif (% à l\'arrivée)', 10, 100, reglagesGA.objectif, 5, (valeur) => {
    reglagesGA.objectif = valeur;
    entrainementTermine = false;
  });

  // --- conduite
  panneau.ajouterGroupe('Conduite (steering)');
  panneau.ajouterCurseur('Vitesse max', 2, 12, conduite.vitesseMax, 0.5, (valeur) => {
    conduite.vitesseMax = valeur;
    [...cars, ...savedCars].forEach((c) => {
      c.maxSpeed = valeur;
    });
  });
  panneau.ajouterCurseur('Force max (virage)', 0.1, 1.5, conduite.forceMax, 0.05, (valeur) => {
    conduite.forceMax = valeur;
    [...cars, ...savedCars].forEach((c) => {
      c.maxForce = valeur;
    });
  });
  panneau.ajouterCurseur('Accélération (cycles / image)', 1, 20, conduite.cycles, 1, (valeur) => {
    conduite.cycles = valeur;
  });
  panneau.ajouterMenuDeroulant('Pilotage', [
    ['pedales', 'Volant + accélérateur / frein'],
    ['prof', 'Volant + poussée (prof 9b)'],
  ], conduite.pilotage, (valeur) => {
    conduite.pilotage = valeur;
    nouvellePopulation();
  });
  panneau.ajouterCaseACocher('Anti-camping (pas de voiture qui traîne)', VoitureNeurones.antiCamping.actif, (coche) => {
    VoitureNeurones.antiCamping.actif = coche;
  });
  panneau.ajouterCurseur('Délai max sans checkpoint (s)', 1, 20, VoitureNeurones.antiCamping.delaiCheckpoint / 60, 0.5, (valeur) => {
    VoitureNeurones.antiCamping.delaiCheckpoint = valeur * 60;
  });
  panneau.ajouterCurseur('Vitesse moyenne min (% de la max)', 0, 60, VoitureNeurones.antiCamping.vitesseMin * 100, 5, (valeur) => {
    VoitureNeurones.antiCamping.vitesseMin = valeur / 100;
  });

  // --- cerveaux nommés et duel
  panneau.ajouterGroupe('Cerveaux nommés et duel');
  champNom = panneau.ajouterChampTexte('Nom du joueur', '');
  panneau.ajouterBouton('Nommer et garder le meilleur', () => garderMeilleurCerveau());
  infoGarage = panneau.ajouterTexte('Le meilleur cerveau depuis le début de l\'entraînement reçoit le nom.');
  menuJoueur1 = panneau.ajouterMenuDeroulant('Joueur 1', [['', '']], '', () => {});
  menuJoueur2 = panneau.ajouterMenuDeroulant('Joueur 2', [['', '']], '', () => {});
  panneau.ajouterCurseur('Tours du duel', 1, 5, duel.tours, 1, (valeur) => {
    duel.tours = valeur;
  });
  panneau.ajouterBouton('Lancer le duel', () => lancerDuel());
  panneau.ajouterBouton('Retour à l\'entraînement', () => retourEntrainement());
  panneau.ajouterBouton('Supprimer le joueur 1', () => {
    if (menuJoueur1.value()) {
      garage.supprimer(menuJoueur1.value());
      remplirMenusJoueurs();
    }
  });
  panneau.ajouterBouton('Exporter (JSON)', () => garage.exporter());
  panneau.ajouterBouton('Importer (JSON)', () => garage.importer((ok) => {
    infoGarage.html(ok ? 'Cerveaux importés.' : 'Fichier invalide.');
    remplirMenusJoueurs();
  }));
  infoDuel = panneau.ajouterTexte('');

  // --- affichage
  panneau.ajouterGroupe('Affichage');
  debugCheckbox = panneau.ajouterCaseACocher('Mode debug (touche D)', Vehicle.debug, (coche) => {
    Vehicle.debug = coche;
  });
  panneau.ajouterCaseACocher('Cerveau de la voiture en tête', afficherCerveau, (coche) => {
    afficherCerveau = coche;
  });
  panneau.ajouterCaseACocher('Design', Vehicle.design, (coche) => {
    Vehicle.design = coche;
    document.body.classList.toggle('sans-design', !coche);
    circuit.preparerRendu();
  });

  remplirMenusJoueurs();
  remplirMenuCircuits();
  mettreAJourInfos();
}

function mettreAJourInfos() {
  if (!infoTopologie) {
    return;
  }
  let topologie = [nbEntrees(), ...couchesCachees(), 2];
  let parametres = 0;
  for (let i = 0; i < topologie.length - 1; i++) {
    parametres += topologie[i] * topologie[i + 1] + topologie[i + 1];
  }
  infoTopologie.html(`Réseau : <b>${topologie.join(' → ')}</b> · ${parametres} paramètres (poids + biais)`);
  infoBilan.html(texteBilan().join('<br>'));
  if (mesuresCircuit) {
    infoCircuit.html(`Longueur <b>${mesuresCircuit.longueur} px</b> · virage le plus serré : rayon <b>${mesuresCircuit.rayonMin} px</b> · ` +
      `<b>${mesuresCircuit.nbViragesSerres}</b> virage(s) plus serré(s) que la largeur (${mesuresCircuit.largeur} px)`);
  }
}

// ---------------------------------------------------------------------------
// Boucle
// ---------------------------------------------------------------------------
function draw() {
  if (!enPause) {
    for (let n = 0; n < conduite.cycles; n++) {
      simulerUnPas();
      if (mode === 'duel' && cars.length === 0) {
        break;
      }
    }
  }

  circuit.show();
  if (afficherCrashs) {
    dessinerCrashs();
  }
  if (afficherTraces && mode === 'entrainement') {
    dessinerTraces();
  }
  let enTete = voitureEnTete();
  cars.forEach((car) => {
    if (car !== enTete) {
      car.show(false);
    }
  });
  if (enTete) {
    enTete.show(true);
    if (Vehicle.debug) {
      let goal = circuit.checkpoints[enTete.checkpointIndex].midpoint();
      push();
      stroke(0, 120, 255);
      line(enTete.pos.x, enTete.pos.y, goal.x, goal.y);
      pop();
    }
  }
  if (mode === 'duel') {
    cars.forEach(dessinerNom);
  }

  // voiture cliquée : on la montre avec ses rayons
  if (voitureChoisie) {
    voitureChoisie.show(true);
    push();
    noFill();
    stroke(0, 220, 255);
    strokeWeight(2);
    circle(voitureChoisie.pos.x, voitureChoisie.pos.y, 34);
    pop();
  }

  afficherHUD();
  let observee = voitureChoisie || enTete;
  if (afficherCerveau && observee) {
    dessinerReseau(observee, 16, height - 276, 360, 260);
  }
  if (voitureChoisie) {
    afficherFicheVoiture(voitureChoisie, 388, height - 276);
  }
  if (mode === 'duel' && duel.resultats) {
    afficherResultatsDuel();
  } else if (mode === 'entrainement' && afficherBilan && bilanGeneration && millis() - momentBilan < 4000) {
    afficherBanniereBilan();
  }
}

// trajets de la voiture allée le plus loin dans chacune des dernières générations
function dessinerTraces() {
  push();
  noFill();
  let n = tracesGenerations.length;
  tracesGenerations.forEach((t, k) => {
    let recente = n === 1 ? 1 : k / (n - 1);
    let c = lerpColor(color(255, 70, 70), color(62, 255, 139), recente);
    c.setAlpha(60 + 150 * recente);
    stroke(c);
    strokeWeight(1 + recente * 2);
    beginShape();
    t.trace.forEach(([x, y]) => vertex(x, y));
    endShape();
    // étiquette au bout du trajet
    let fin = t.trace[t.trace.length - 1];
    if (fin && (k === n - 1 || k % 3 === 0)) {
      noStroke();
      fill(c);
      textSize(10);
      text(`g${t.generation} · ${round(t.progres * 100)} %`, fin[0] + 6, fin[1] - 6);
      noFill();
    }
  });
  pop();
}

// fiche de la voiture cliquée : famille, mutations, ce que voient ses rayons, décision
function afficherFicheVoiture(car, x, y) {
  let largeur = 300;
  let hauteur = 260;
  push();
  noStroke();
  fill(6, 12, 26, 215);
  rect(x, y, largeur, hauteur, 12);
  fill(0, 220, 255);
  textSize(13);
  textAlign(LEFT, TOP);
  text(`Voiture n°${car.id}${car.nom ? ' · ' + car.nom : ''}`, x + 12, y + 10);
  textSize(11);
  fill(210);
  let famille = car.parentId === null ? 'cerveau tiré au hasard (pas de parent)'
    : `enfant de la n°${car.parentId} (score ${round(car.parentScore)}), ${car.nbMutations} poids mutés`;
  text(`Née génération ${car.generationNaissance} · ${famille}`, x + 12, y + 30, largeur - 24, 30);
  let etat = car.dead ? (car.finished ? 'arrivée !' : `arrêtée : ${car.causeMort}`) : 'en course';
  text(`${etat} · ${car.checkpointsPasses} checkpoints · score ${round(car.score)}`, x + 12, y + 62);

  // ce que voient les rayons : une barre par rayon (pleine = mur tout près)
  fill(170, 190, 215);
  text('Ce que voient les rayons (barre pleine = mur tout près) :', x + 12, y + 84);
  let nb = car.capteurs.nbRayons;
  let bx = x + 12;
  let by = y + 104;
  let bl = (largeur - 24) / nb;
  for (let i = 0; i < nb; i++) {
    let v = car.derniersInputs[i] || 0;
    fill(40, 50, 70);
    rect(bx + i * bl + 2, by, bl - 4, 60, 3);
    fill(lerpColor(color(62, 255, 139), color(255, 70, 70), v));
    rect(bx + i * bl + 2, by + 60 * (1 - v), bl - 4, 60 * v, 3);
  }
  fill(170, 190, 215);
  textAlign(LEFT, TOP);
  text('gauche', bx, by + 64);
  textAlign(RIGHT, TOP);
  text('droite', x + largeur - 12, by + 64);

  // décision du réseau
  textAlign(LEFT, TOP);
  let virage = (car.dernieresSorties[0] - 0.5) * 2;
  let poussee = car.dernieresSorties[1];
  fill(210);
  text('Décision du réseau :', x + 12, y + 186);
  text(`virage ${virage < -0.05 ? 'à gauche' : virage > 0.05 ? 'à droite' : 'tout droit'} (${nf(virage, 1, 2)})`, x + 12, y + 204);
  if (car.pilotage === 'pedales') {
    let pedale = poussee * 2 - 1;
    let action = pedale > 0.05 ? `accélère ${round(pedale * 100)} %` : pedale < -0.05 ? `FREINE ${round(-pedale * 100)} %` : 'roue libre';
    fill(pedale < -0.05 ? color(255, 90, 90) : color(210));
    text(`pédale : ${action} · vitesse ${nf(car.vel.mag(), 1, 1)} / ${nf(car.maxSpeed, 1, 1)}`, x + 12, y + 222);
    fill(130, 150, 175);
    text('→ tourner + accélérer / freiner (steering de Vehicle)', x + 12, y + 240);
  } else {
    text(`poussée ${round(poussee * 100)} % de la vitesse max`, x + 12, y + 222);
    fill(130, 150, 175);
    text('→ vitesse souhaitée → steering (souhaitée − vitesse)', x + 12, y + 240);
  }
  pop();
}

// bannière : ce qui vient de se passer à la fin de la génération
function afficherBanniereBilan() {
  let lignes = texteBilan();
  let largeur = min(620, width - 760);
  if (largeur < 380) {
    largeur = 380;
  }
  let x = width / 2 - largeur / 2;
  let y = 16;
  let alpha = map(millis() - momentBilan, 3000, 4000, 230, 0, true);
  push();
  noStroke();
  fill(6, 12, 26, alpha);
  rect(x, y, largeur, 28 + lignes.length * 18, 12);
  fill(255, 220, 90, alpha * 1.1);
  textSize(12);
  textAlign(LEFT, TOP);
  lignes.forEach((ligne, i) => text(ligne, x + 14, y + 12 + i * 18, largeur - 28));
  pop();
}

// clic : choisir une voiture à observer (ailleurs que sur le panneau)
function mousePressed(event) {
  if (event && event.target && event.target.closest && event.target.closest('.panneau')) {
    return;
  }
  let record = 25;
  let choisie = null;
  cars.forEach((car) => {
    let d = dist(mouseX, mouseY, car.pos.x, car.pos.y);
    if (d < record) {
      record = d;
      choisie = car;
    }
  });
  voitureChoisie = choisie;
}

// voiture en tête (prof 9b) : meilleur score, puis la plus proche de son prochain checkpoint
function voitureEnTete() {
  let meilleure = null;
  let maxScore = -1;
  let bestDist = Infinity;
  cars.forEach((car) => {
    let d = p5.Vector.dist(car.pos, circuit.checkpoints[car.checkpointIndex].midpoint());
    if (car.score > maxScore || (car.score === maxScore && d < bestDist)) {
      maxScore = car.score;
      bestDist = d;
      meilleure = car;
    }
  });
  return meilleure;
}

// ---------------------------------------------------------------------------
// Affichages
// ---------------------------------------------------------------------------
function dessinerCrashs() {
  push();
  noStroke();
  fill(255, 40, 40, 70);
  statsCircuit.crashs.forEach(([x, y]) => circle(x, y, 9));
  // virage le plus serré
  if (mesuresCircuit) {
    let p = mesuresCircuit.pointSerre;
    noFill();
    stroke(255, 200, 0, 200);
    strokeWeight(2);
    drawingContext.setLineDash([5, 5]);
    circle(p.x, p.y, reglagesCircuit.largeur * 1.4);
    drawingContext.setLineDash([]);
    noStroke();
    fill(255, 200, 0);
    textSize(11);
    textAlign(CENTER);
    text(`virage le plus serré (R ${mesuresCircuit.rayonMin} px)`, p.x, p.y - reglagesCircuit.largeur * 0.75);
  }
  pop();
}

function dessinerNom(car) {
  push();
  textAlign(CENTER, BOTTOM);
  textSize(12);
  noStroke();
  fill(0, 0, 0, 160);
  let l = textWidth(car.nom) + 10;
  rect(car.pos.x - l / 2, car.pos.y - 32, l, 17, 4);
  fill(car.couleur[0], car.couleur[1], car.couleur[2]);
  text(car.nom, car.pos.x, car.pos.y - 18);
  pop();
}

function afficherHUD() {
  let x = 16;
  let y = 16;
  let largeur = 330;
  let hauteur = mode === 'duel' ? 74 : 164;
  push();
  noStroke();
  fill(6, 12, 26, 210);
  rect(x, y, largeur, hauteur, 12);
  if (Vehicle.design) {
    textFont('Orbitron');
  }
  fill(120, 230, 255);
  textSize(14);
  textAlign(LEFT, BASELINE);
  if (programme) {
    textSize(11);
  }
  let titre = mode === 'duel' ? 'DUEL DE CERVEAUX'
    : programme ? `PROGRAMME · ${nomCategorie(programme.categorie)} · circuit ${min(programme.phase + 1, PHASES_PROGRAMME.length)}/${PHASES_PROGRAMME.length}` : 'NEUROÉVOLUTION';
  text(titre, x + 14, y + 24);
  textFont('Inter');
  textSize(12);
  fill(220);
  if (mode === 'duel') {
    text(`En course : ${cars.length}   ·   P : pause   ·   D : debug`, x + 14, y + 46);
    text(enPause ? 'EN PAUSE' : `Accélération ×${conduite.cycles}`, x + 14, y + 64);
    pop();
    return;
  }
  let enVie = cars.length;
  let dernierTaux = historique.length > 0 ? round(historique[historique.length - 1] * 100) : 0;
  text(`Génération ${generation}   ·   en piste ${enVie} / ${reglagesGA.population}`, x + 14, y + 46);
  text(`Arrivées à la dernière génération : ${dernierTaux} %  (objectif ${reglagesGA.objectif} %)`, x + 14, y + 64);
  text(`Meilleur score : ${meilleur ? round(meilleur.score) : '—'}${meilleur ? ' (génération ' + meilleur.generation + ')' : ''}`, x + 14, y + 82);
  fill(entrainementTermine ? color(62, 255, 139) : color(170, 190, 215));
  text(entrainementTermine ? 'Objectif atteint : plus de mutations (comme le prof)' : (enPause ? 'EN PAUSE (P) · S : un pas' : `Accélération ×${conduite.cycles}   ·   N · R · P · S · D`), x + 14, y + 100);

  // courbes par génération : jaune = meilleur % du tour, vert = % d'arrivées
  let gx = x + 14;
  let gy = y + 112;
  let gl = largeur - 28;
  let gh = 28;
  stroke(255, 255, 255, 40);
  noFill();
  rect(gx, gy, gl, gh);
  [[meilleursProgres, color(255, 210, 60)], [historique, color(62, 255, 139)]].forEach(([serie, c]) => {
    if (serie.length > 1) {
      stroke(c);
      beginShape();
      serie.forEach((t, i) => vertex(gx + (i / (serie.length - 1)) * gl, gy + gh - t * gh));
      endShape();
    }
  });
  noStroke();
  textSize(10);
  fill(255, 210, 60);
  text('meilleur % du tour', gx + 4, gy + gh + 12);
  fill(62, 255, 139);
  text('% arrivées', gx + 120, gy + gh + 12);
  pop();
}

function afficherResultatsDuel() {
  let largeur = 420;
  let x = width / 2 - largeur / 2;
  let y = 30;
  push();
  noStroke();
  fill(6, 12, 26, 225);
  rect(x, y, largeur, 60 + duel.resultats.length * 24, 12);
  fill(120, 230, 255);
  textSize(15);
  textAlign(CENTER, BASELINE);
  text('Résultat du duel', width / 2, y + 26);
  textSize(13);
  duel.resultats.forEach((r, i) => {
    let ly = y + 52 + i * 24;
    fill(r.couleur[0], r.couleur[1], r.couleur[2]);
    textAlign(LEFT, BASELINE);
    text(`${i + 1}. ${r.nom}`, x + 18, ly);
    fill(220);
    textAlign(RIGHT, BASELINE);
    let detail = r.arrivee ? `arrivée en ${nf(r.temps, 1, 1)} s` : `${r.cause} · ${r.checkpoints} checkpoints · ${nf(r.temps, 1, 1)} s`;
    text(detail, x + largeur - 18, ly);
  });
  pop();
}

// ---------------------------------------------------------------------------
// Clavier, fenêtre
// ---------------------------------------------------------------------------
function keyPressed() {
  // pas de raccourcis quand on tape un nom
  if (document.activeElement && document.activeElement.tagName === 'INPUT' && document.activeElement.type === 'text') {
    return;
  }
  if (key === 'd' || key === 'D') {
    Vehicle.debug = !Vehicle.debug;
    debugCheckbox.checked(Vehicle.debug);
  } else if (key === 'n' || key === 'N') {
    genererCircuit(nouvelleGraine());
    relancerGeneration();
  } else if (key === 'r' || key === 'R') {
    nouvellePopulation();
  } else if (key === 'p' || key === 'P') {
    enPause = !enPause;
  } else if (key === 's' || key === 'S') {
    // un seul pas de simulation, pour regarder une décision à la fois
    enPause = true;
    simulerUnPas();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  genererCircuit(graineCircuit);
  relancerGeneration();
}
