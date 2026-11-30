// Fonctions de l'algorithme génétique, comme chez le professeur :
// - 9  (ga.js)      : roulette (probabilité proportionnelle à la fitness normalisée)
// - 9b (Genetic.js) : tournoi de 5, fitness = score + bonus de proximité du checkpoint suivant
// Pas de croisement : on choisit UN parent, on copie son cerveau et on le mute.
// Utilise les variables du sketch : cars, savedCars, reglagesGA, circuit.

// fitness (prof 9b) : score + bonus qui grandit quand on s'approche du prochain checkpoint,
// multipliée par (1 + poidsVitesse × vitesse moyenne / vitesse max) pour récompenser
// les voitures rapides (idée du WEIGHT_SPEED de la version de référence du prof)
function calculateFitness() {
  for (let car of savedCars) {
    car.fitness = car.score;
    let nextCP = circuit.checkpoints[car.checkpointIndex];
    if (nextCP) {
      let d = p5.Vector.dist(car.pos, nextCP.midpoint());
      car.fitness += max(0, map(d, 0, 400, 50, 0));
    }
    let vitesseMoyenne = car.distanceParcourue / max(1, car.frameCount);
    car.fitness *= 1 + reglagesGA.poidsVitesse * min(1, vitesseMoyenne / car.maxSpeed);
  }
}

// sélection par roulette (prof 9 : pickOne) sur les fitness normalisées
function pickOne() {
  let somme = 0;
  savedCars.forEach((car) => {
    somme += car.fitness;
  });
  let r = random(1);
  let index = 0;
  while (r > 0 && index < savedCars.length) {
    r -= savedCars[index].fitness / somme;
    index++;
  }
  return savedCars[max(0, index - 1)];
}

// sélection par tournoi (prof 9b) : le meilleur de 5 voitures tirées au hasard
function tournamentSelection(population) {
  const TOURNAMENT_SIZE = 5;
  let best = null;
  for (let i = 0; i < TOURNAMENT_SIZE; i++) {
    let candidate = random(population);
    if (best === null || candidate.fitness > best.fitness) {
      best = candidate;
    }
  }
  return best;
}

// nouvelle génération : on crée les enfants AVANT de libérer les anciens cerveaux (prof 9b)
// Retourne un bilan de la sélection (pour montrer l'apprentissage) :
// nombre de parents différents, parent le plus choisi, poids mutés en moyenne.
function nextGeneration() {
  calculateFitness();
  cars = [];
  let choix = new Map();
  let totalMutations = 0;
  for (let i = 0; i < reglagesGA.population; i++) {
    let parent = reglagesGA.selection === 'roulette' ? pickOne() : tournamentSelection(savedCars);
    choix.set(parent, (choix.get(parent) || 0) + 1);
    let child = creerVoiture(parent.brain);
    child.parentId = parent.id;
    child.parentScore = parent.score;
    child.generationNaissance = generation + 1;
    // le prof arrête les mutations quand l'objectif est atteint
    if (!entrainementTermine) {
      child.mutate(reglagesGA.tauxMutation, reglagesGA.ecartMutation);
      totalMutations += child.nbMutations;
    }
    cars.push(child);
  }
  let favori = null;
  let nbFavori = 0;
  choix.forEach((nb, parent) => {
    if (nb > nbFavori) {
      nbFavori = nb;
      favori = parent;
    }
  });
  let bilan = {
    nbParents: choix.size,
    favoriId: favori.id,
    favoriScore: favori.score,
    favoriCp: favori.checkpointsPasses,
    nbFavori: nbFavori,
    mutationsMoyennes: totalMutations / reglagesGA.population,
    parametres: cars[0].brain.nbParametres(),
  };
  savedCars.forEach((car) => car.dispose());
  savedCars = [];
  return bilan;
}
