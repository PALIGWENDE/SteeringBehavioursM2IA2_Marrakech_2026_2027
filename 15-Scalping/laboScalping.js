// LABORATOIRE DE SCALPING : test « walk-forward » par SEMAINES sur des minutes réelles.
// Classe non graphique (@conteneur). Même méthode que les voitures et que 14 :
// réseau de neurones + algorithme génétique du prof (tournoi de 5, copie, mutation gaussienne).
//
// Pour chaque semaine de test S (pli) :
//   entraînement : la semaine S-1 (5 premiers jours)
//   validation   : les 2 derniers jours de la semaine S-1 -> choix du champion
//   test         : la semaine S, JAMAIS vue
// Fitness = ratio de Sharpe APRÈS frais sur l'entraînement.
class LaboScalping {
  constructor(serie, config) {
    this.serie = serie;
    this.config = config;
    this.options = { longSeul: config.longSeul, maxChangement: config.maxChangement, cout: config.cout };
    this.semaines = [];
    for (let s = 1; s < serie.nbSemaines(); s++) {
      this.semaines.push(s);
    }
    this.population = [];
    for (let i = 0; i < config.population; i++) {
      this.population.push({ reseau: new ReseauRapide(SerieMinutes.nbEntrees(), config.couches, config.activation), fitness: 0 });
    }
    this.indexPli = 0;
    this.rendementsTest = [];
    this.brutTest = 0;
    this.echangeTest = 0;
    this.plis = [];
    this.termine = this.semaines.length === 0;
    if (!this.termine) {
      this.preparerPli();
    }
  }

  preparerPli() {
    let s = this.semaines[this.indexPli];
    let jour = 24 * 60;
    let debutPrec = Math.max(this.serie.premierJour, this.serie.indexSemaine(s - 1));
    this.pli = {
      semaine: s,
      debutEntr: debutPrec,
      debutVal: this.serie.indexSemaine(s) - 2 * jour,
      debutTest: this.serie.indexSemaine(s),
      finTest: Math.min(this.serie.prix.length - 1, this.serie.indexSemaine(s + 1)),
    };
    this.generation = 0;
    this.champion = null;
    this.historiquePli = [];
  }

  // filtre 'hausse' : le robot n'est « branché » que pendant une tendance haussière
  // (sinon position 0, et le réseau n'est même pas consulté)
  deciderAvec(reseau) {
    let car = this.serie.caracteristiques;
    let filtre = this.config.filtre === 'hausse';
    let hausse = this.serie.hausse;
    return (t, position) => {
      if (filtre && !hausse[t]) {
        return 0;
      }
      let c = car[t];
      let entree = new Float64Array(c.length + 1);
      for (let i = 0; i < c.length; i++) {
        entree[i] = c[i];
      }
      entree[c.length] = (position + 1) / 2;
      return reseau.predire(entree) * 2 - 1;
    };
  }

  evaluer(reseau, debut, fin) {
    return BacktestMinutes.executer(this.serie, debut, fin, this.deciderAvec(reseau), this.options);
  }

  uneGeneration() {
    let p = this.pli;
    this.population.forEach((ind) => {
      ind.fitness = BacktestMinutes.metriques(this.evaluer(ind.reseau, p.debutEntr, p.debutVal).rendements).sharpe;
    });
    let meilleur = this.population.reduce((a, b) => (b.fitness > a.fitness ? b : a));
    let val = BacktestMinutes.metriques(this.evaluer(meilleur.reseau, p.debutVal, p.debutTest).rendements).sharpe;
    this.historiquePli.push({ entrainement: meilleur.fitness, validation: val });
    if (this.champion === null || val > this.champion.validation) {
      this.champion = { reseau: meilleur.reseau.copie(), entrainement: meilleur.fitness, validation: val };
    }
    let enfants = [];
    for (let i = 0; i < this.config.population; i++) {
      let parent = null;
      for (let k = 0; k < 5; k++) {
        let c = this.population[Math.floor(Math.random() * this.population.length)];
        if (parent === null || c.fitness > parent.fitness) {
          parent = c;
        }
      }
      let reseau = parent.reseau.copie();
      reseau.muter(this.config.tauxMutation, this.config.ecartMutation);
      enfants.push({ reseau: reseau, fitness: 0 });
    }
    this.population = enfants;
    this.generation++;
  }

  terminerPli() {
    let p = this.pli;
    let test = this.evaluer(this.champion.reseau, p.debutTest, p.finTest);
    let bh = BacktestMinutes.executer(this.serie, p.debutTest, p.finTest, () => 1, this.options);
    this.rendementsTest.push(...test.rendements);
    this.brutTest += test.brut;
    this.echangeTest += test.echange;
    this.plis.push({
      semaine: p.semaine,
      date: this.serie.dates[p.debutTest].slice(0, 10),
      rendementTest: BacktestMinutes.metriques(test.rendements).total,
      brutTest: test.brut,
      echange: test.echange,
      rendementAcheterGarder: BacktestMinutes.metriques(bh.rendements).total,
      investi: test.investi,
    });
    this.dernierChampion = this.champion;
    this.indexPli++;
    if (this.indexPli >= this.semaines.length) {
      this.termine = true;
    } else {
      this.preparerPli();
    }
  }

  etape() {
    if (this.termine) {
      return;
    }
    if (this.generation < this.config.generations) {
      this.uneGeneration();
    } else {
      this.terminerPli();
    }
  }

  toutFaire() {
    while (!this.termine) {
      this.etape();
    }
  }

  // point mort : frais par unité échangée qui annuleraient tout le gain avant frais
  pointMort() {
    return this.echangeTest > 0 ? this.brutTest / this.echangeTest : 0;
  }

  // les règles simples, sur exactement les mêmes minutes de test
  references() {
    let res = {};
    if (this.plis.length === 0) {
      return res;
    }
    let debut = this.serie.indexSemaine(this.semaines[0]);
    let fin = debut + this.rendementsTest.length;
    Object.entries(REGLES_SCALPING).forEach(([cle, regle]) => {
      let r = BacktestMinutes.executer(this.serie, debut, fin, (t, pos) => regle.decider(this.serie, t, pos), this.options);
      res[cle] = { nom: regle.nom, rendements: r.rendements, metriques: BacktestMinutes.metriques(r.rendements), pointMort: r.echange > 0 ? r.brut / r.echange : 0 };
    });
    return res;
  }

  resultat() {
    return {
      config: this.config,
      metriques: BacktestMinutes.metriques(this.rendementsTest),
      brut: this.brutTest,
      echange: this.echangeTest,
      pointMort: this.pointMort(),
      plis: this.plis,
    };
  }
}
