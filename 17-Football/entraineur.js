// L'entraîneur des Rouges : l'algorithme génétique du prof (classe non graphique).
// Chaque individu = un cerveau ; il joue plusieurs matchs contre les Bleus (en changeant de côté) ;
// fitness = buts marqués, buts encaissés, possession, temps passé dans le camp adverse,
// tirs (les Rouges ne peuvent tirer qu'à moins de 420 du but). Puis : élites gardées,
// sélection par tournoi, mutation gaussienne (pas de croisement, comme le prof).
class Entraineur {
  constructor(taillePopulation = 30, framesParMatch = 2400, matchsParIndividu = 2) {
    this.taillePopulation = taillePopulation;
    this.matchsParIndividu = matchsParIndividu;
    this.framesParMatch = framesParMatch;
    this.population = [];
    for (let i = 0; i < taillePopulation; i++) {
      this.population.push(new Cerveau(JoueurNeurones.NB_ENTREES, JoueurNeurones.NB_CACHES, JoueurNeurones.NB_SORTIES));
    }
    this.scores = new Array(taillePopulation).fill(0);
    this.generation = 1;
    this.indice = 0;
    this.manche = 0;
    this.historique = [];
    this.meilleur = null;
    this.meilleurScore = -Infinity;
    this.bilanMeilleur = '';
    this.demarrerMatch();
  }

  demarrerMatch() {
    this.match = new Match({
      cerveauRouges: this.population[this.indice],
      duree: this.framesParMatch,
      sensRouges: this.manche % 2 === 0 ? -1 : 1,
    });
  }

  // score d'un match pour les Rouges
  fitness(match) {
    let total = max(1, match.temps);
    let r = match.stats.Rouges;
    return 100 * match.rouges.buts - 70 * match.bleus.buts + 60 * r.possession / total + 40 * r.camp / total + 4 * r.tirs;
  }

  // avance la simulation de nbPas images ; renvoie true quand une génération se termine
  avancer(nbPas) {
    let nouvelleGeneration = false;
    for (let k = 0; k < nbPas; k++) {
      this.match.pas();
      this.match.evenements.length = 0;
      if (!this.match.fini()) {
        continue;
      }
      this.scores[this.indice] += this.fitness(this.match) / this.matchsParIndividu;
      if (this.manche < this.matchsParIndividu - 1) {
        this.manche += 1;
      } else {
        this.manche = 0;
        this.indice += 1;
        if (this.indice >= this.taillePopulation) {
          this.generationSuivante();
          nouvelleGeneration = true;
        }
      }
      this.demarrerMatch();
    }
    return nouvelleGeneration;
  }

  generationSuivante() {
    let ordre = this.scores.map((s, i) => i).sort((a, b) => this.scores[b] - this.scores[a]);
    let meilleurScore = this.scores[ordre[0]];
    let moyenne = this.scores.reduce((a, b) => a + b, 0) / this.taillePopulation;
    this.historique.push({ generation: this.generation, meilleur: meilleurScore, moyenne });
    if (meilleurScore > this.meilleurScore) {
      this.meilleurScore = meilleurScore;
      this.meilleur = this.population[ordre[0]].copie();
      this.meilleur.generation = this.generation;
    }
    // élites (les 3 meilleurs gardés tels quels) + enfants mutés de parents choisis par tournoi
    let suivante = ordre.slice(0, 3).map((i) => this.population[i].copie());
    while (suivante.length < this.taillePopulation) {
      let parent = this.tournoi(5);
      let enfant = parent.copie();
      enfant.muter(0.1, 0.25);
      suivante.push(enfant);
    }
    this.population = suivante;
    this.scores.fill(0);
    this.indice = 0;
    this.generation += 1;
  }

  tournoi(taille) {
    let meilleur = -1;
    for (let k = 0; k < taille; k++) {
      let i = floor(random(this.taillePopulation));
      if (meilleur < 0 || this.scores[i] > this.scores[meilleur]) {
        meilleur = i;
      }
    }
    return this.population[meilleur];
  }
}
