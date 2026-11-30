// Le LABORATOIRE : test « walk-forward » honnête d'un réseau de neurones entraîné par
// l'algorithme génétique du prof, sur des cours RÉELS. Classe non graphique (@conteneur).
//
// Pour chaque année de test Y (pli) :
//   entraînement : années Y-4, Y-3, Y-2  -> l'algorithme génétique fait évoluer la population
//   validation   : année Y-1             -> on choisit LE cerveau qui y est le meilleur
//   test         : année Y               -> ce cerveau trade une année qu'il n'a JAMAIS vue
// puis on avance d'un an. Le résultat final = toutes les années de test mises bout à bout.
// La population continue d'une année sur l'autre (on ré-entraîne chaque année, comme en vrai).
//
// Fitness = ratio de Sharpe sur la période d'entraînement (rendement / risque) ;
// un trader qui ne prend jamais position a 0 (pas de « camping » récompensé).
class Laboratoire {
  constructor(serie, config) {
    this.serie = serie;
    this.config = config;
    this.options = {
      longSeul: config.longSeul,
      maxChangement: config.maxChangement,
      cout: (Backtest.COUTS[serie.nom] || 0.001) * config.multiplicateurCouts,
    };
    this.joursParAn = Backtest.joursParAn(serie.nom);
    this.annees = this.listerAnnees();
    this.indexPli = 0;
    this.generation = 0;
    this.population = [];
    for (let i = 0; i < config.population; i++) {
      this.population.push({ reseau: new ReseauRapide(SerieReelle.nbEntrees(), config.couches, config.activation), fitness: 0 });
    }
    this.rendementsTest = [];
    this.datesTest = [];
    this.plis = [];
    this.termine = this.annees.length === 0;
    this.historiquePli = [];
    if (!this.termine) {
      this.preparerPli();
    }
  }

  // années de test possibles : il faut 3 ans d'entraînement + 1 de validation avant,
  // et 200 jours d'historique avant l'entraînement
  listerAnnees() {
    let annees = [];
    let premiere = this.serie.annee(this.serie.premierJour) + 1 + 4;
    let derniere = this.serie.annee(this.serie.prix.length - 1);
    for (let y = premiere; y <= derniere; y++) {
      annees.push(y);
    }
    return annees;
  }

  preparerPli() {
    let y = this.annees[this.indexPli];
    let s = this.serie;
    this.pli = {
      annee: y,
      debutEntr: s.indexAnnee(y - 4),
      debutVal: s.indexAnnee(y - 1),
      debutTest: s.indexAnnee(y),
      finTest: y === s.annee(s.prix.length - 1) ? s.prix.length - 1 : s.indexAnnee(y + 1),
    };
    this.generation = 0;
    this.champion = null;
    this.historiquePli = [];
  }

  // décision d'un réseau (ajoute la position aux caractéristiques du jour)
  deciderAvec(reseau) {
    let car = this.serie.caracteristiques;
    return (t, position) => {
      let entree = car[t].concat([(position + 1) / 2]);
      return reseau.predire(entree) * 2 - 1;
    };
  }

  evaluer(reseau, debut, fin) {
    let r = Backtest.executer(this.serie, debut, fin, this.deciderAvec(reseau), this.options);
    return { metriques: Backtest.metriques(r.rendements, this.joursParAn), rendements: r.rendements, investi: r.investi };
  }

  // une génération de l'algorithme génétique sur le pli courant
  uneGeneration() {
    let p = this.pli;
    this.population.forEach((ind) => {
      ind.fitness = this.evaluer(ind.reseau, p.debutEntr, p.debutVal).metriques.sharpe;
    });
    // le meilleur de l'entraînement passe l'épreuve de la validation
    let meilleur = this.population.reduce((a, b) => (b.fitness > a.fitness ? b : a));
    let val = this.evaluer(meilleur.reseau, p.debutVal, p.debutTest).metriques.sharpe;
    this.historiquePli.push({ entrainement: meilleur.fitness, validation: val });
    if (this.champion === null || val > this.champion.validation) {
      this.champion = { reseau: meilleur.reseau.copie(), entrainement: meilleur.fitness, validation: val, generation: this.generation };
    }
    // nouvelle génération : tournoi de 5 + copie + mutation gaussienne (comme le prof)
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

  // fin du pli : le champion trade l'année de test (jamais vue)
  terminerPli() {
    let p = this.pli;
    let test = this.evaluer(this.champion.reseau, p.debutTest, p.finTest);
    let bh = Backtest.executer(this.serie, p.debutTest, p.finTest, () => 1, this.options);
    this.rendementsTest.push(...test.rendements);
    for (let t = p.debutTest; t < p.debutTest + test.rendements.length; t++) {
      this.datesTest.push(this.serie.dates[t + 1]);
    }
    this.plis.push({
      annee: p.annee,
      sharpeEntrainement: this.champion.entrainement,
      sharpeValidation: this.champion.validation,
      rendementTest: Backtest.metriques(test.rendements, this.joursParAn).total,
      rendementAcheterGarder: Backtest.metriques(bh.rendements, this.joursParAn).total,
      investi: test.investi,
    });
    this.dernierChampion = this.champion;
    this.indexPli++;
    if (this.indexPli >= this.annees.length) {
      this.termine = true;
    } else {
      this.preparerPli();
    }
  }

  // une étape (pour l'affichage en direct) : une génération, ou la fin d'un pli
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

  // les références sur exactement les mêmes jours de test
  references() {
    let res = {};
    if (this.plis.length === 0) {
      return res;
    }
    let debut = this.serie.indexAnnee(this.annees[0]);
    let fin = this.pli ? this.pli.finTest : this.serie.prix.length - 1;
    fin = Math.min(fin, debut + this.rendementsTest.length);
    Object.entries(REGLES).forEach(([cle, regle]) => {
      let r = Backtest.executer(this.serie, debut, fin, (t, pos) => regle.decider(this.serie, t, pos), this.options);
      res[cle] = { nom: regle.nom, rendements: r.rendements, metriques: Backtest.metriques(r.rendements, this.joursParAn) };
    });
    return res;
  }

  resultat() {
    return {
      marche: this.serie.nom,
      config: this.config,
      debut: this.datesTest[0],
      fin: this.datesTest[this.datesTest.length - 1],
      metriques: Backtest.metriques(this.rendementsTest, this.joursParAn),
      plis: this.plis,
    };
  }
}
