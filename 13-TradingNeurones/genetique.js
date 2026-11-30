// Algorithme génétique des traders : le même que celui des voitures (prof 9 et 9b) :
// sélection par tournoi de 5 ou par roulette, copie du cerveau du parent, mutation gaussienne.
// Fitness = capital final × (1 - pénalité × plus grosse perte subie) : on récompense
// le gain, mais aussi la prudence. Un trader ruiné a une fitness quasi nulle.
// Utilise les variables du sketch : traders, reglagesGA.

function calculerFitness() {
  traders.forEach((tr) => {
    tr.fitness = tr.ruine ? 0.001 : max(0.001, tr.capital * (1 - reglagesGA.penaliteRisque * tr.perteMax));
  });
}

function selectionTournoi() {
  let meilleur = null;
  for (let i = 0; i < 5; i++) {
    let candidat = random(traders);
    if (meilleur === null || candidat.fitness > meilleur.fitness) {
      meilleur = candidat;
    }
  }
  return meilleur;
}

function selectionRoulette() {
  let somme = traders.reduce((s, tr) => s + tr.fitness, 0);
  let r = random(somme);
  for (let tr of traders) {
    r -= tr.fitness;
    if (r <= 0) {
      return tr;
    }
  }
  return traders[traders.length - 1];
}

// nouvelle génération : enfants créés AVANT de libérer les anciens cerveaux (comme le prof)
function nouvelleGeneration() {
  calculerFitness();
  let enfants = [];
  let parents = new Map();
  let mutations = 0;
  for (let i = 0; i < reglagesGA.population; i++) {
    let parent = reglagesGA.selection === 'roulette' ? selectionRoulette() : selectionTournoi();
    parents.set(parent, (parents.get(parent) || 0) + 1);
    let enfant = creerTrader(i, parent.brain);
    enfant.parentId = parent.id;
    enfant.mutate(reglagesGA.tauxMutation, reglagesGA.ecartMutation);
    mutations += enfant.nbMutations;
    enfants.push(enfant);
  }
  let favori = null;
  parents.forEach((nb, p) => {
    if (favori === null || nb > parents.get(favori)) {
      favori = p;
    }
  });
  let bilan = {
    nbParents: parents.size,
    favoriId: favori.id,
    nbFavori: parents.get(favori),
    mutationsMoyennes: mutations / reglagesGA.population,
    parametres: enfants[0].brain.nbParametres(),
  };
  traders.forEach((tr) => tr.dispose());
  traders = enfants;
  return bilan;
}
