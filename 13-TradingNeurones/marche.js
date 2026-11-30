// Le marché SIMULÉ : une série de prix générée à partir d'une graine (reproductible).
// C'est l'équivalent du circuit des voitures. Classe non graphique.
// Les 2 premiers tiers servent à l'entraînement, le dernier tiers est gardé CACHÉ
// pour le test (comme les circuits jamais vus du championnat).
//
// Types de prix :
// - 'moyenne'  : revient toujours vers une moyenne (il y a un motif à apprendre)
// - 'cycles'   : monte et descend régulièrement, avec du bruit (motif à apprendre)
// - 'tendance' : monte en moyenne, avec des à-coups
// - 'hasard'   : marche aléatoire pure : RIEN à apprendre (la leçon la plus importante)
// - 'krach'    : marche aléatoire avec des chutes brutales
class Marche {
  static TYPES = {
    moyenne: 'Retour à la moyenne (motif)',
    cycles: 'Cycles (motif)',
    tendance: 'Tendance haussière',
    hasard: 'Pur hasard (rien à trouver)',
    krach: 'Hasard + krachs',
  };

  constructor() {
    this.prix = [];
    this.type = 'moyenne';
    this.graine = 1;
    this.debutTest = 0;
    // les premières valeurs servent seulement à calculer les entrées
    this.debutEntrainement = 30;
  }

  generer(type, graine, longueur = 1200) {
    this.type = type;
    this.graine = graine;
    randomSeed(graine);
    this.prix = [];
    let logPrix = 0;
    let ecart = 0;
    let phase = random(TWO_PI);
    let periode = random(45, 75);
    let krachs = [floor(random(200, 700)), floor(random(850, 1100))];
    for (let t = 0; t < longueur; t++) {
      let bruit = randomGaussian(0, 1);
      if (type === 'moyenne') {
        // processus d'Ornstein-Uhlenbeck : rappel vers 0 + bruit
        ecart += -0.06 * ecart + 0.012 * bruit;
        logPrix = ecart;
      } else if (type === 'cycles') {
        logPrix += 0.003 * bruit;
        ecart = 0.07 * sin(phase + (TWO_PI * t) / periode);
      } else if (type === 'tendance') {
        logPrix += 0.0009 + 0.012 * bruit;
      } else if (type === 'krach') {
        logPrix += 0.0004 + 0.010 * bruit;
        krachs.forEach((k) => {
          if (t >= k && t < k + 12) {
            logPrix -= 0.025;
          }
        });
      } else {
        logPrix += 0.012 * bruit;
      }
      let total = type === 'cycles' ? logPrix + ecart : logPrix;
      this.prix.push(100 * Math.exp(total));
    }
    this.debutTest = floor(longueur * 2 / 3);
    randomSeed(floor(Math.random() * 1000000));
  }

  rendement(t) {
    if (t <= 0) {
      return 0;
    }
    return this.prix[t] / this.prix[t - 1] - 1;
  }

  moyenneMobile(t, n) {
    let somme = 0;
    let nb = 0;
    for (let k = max(0, t - n + 1); k <= t; k++) {
      somme += this.prix[k];
      nb++;
    }
    return somme / nb;
  }

  volatilite(t, n) {
    let somme = 0;
    let nb = 0;
    for (let k = max(1, t - n + 1); k <= t; k++) {
      somme += this.rendement(k) ** 2;
      nb++;
    }
    return sqrt(somme / max(1, nb));
  }

  // ce que "voit" le trader à l'instant t (l'équivalent des rayons) — tout entre 0 et 1 :
  // les nbVues derniers rendements, l'écart à la moyenne mobile 20, la volatilité, sa position
  entrees(t, nbVues, position) {
    let e = [];
    for (let k = 0; k < nbVues; k++) {
      e.push(0.5 + 0.5 * Math.tanh(this.rendement(t - k) * 40));
    }
    e.push(0.5 + 0.5 * Math.tanh((this.prix[t] / this.moyenneMobile(t, 20) - 1) * 12));
    e.push(min(1, this.volatilite(t, 20) * 40));
    e.push((position + 1) / 2);
    return e;
  }

  // noms des entrées (pour le dessin du réseau)
  static nomsEntrees(nbVues) {
    let noms = [];
    for (let k = 0; k < nbVues; k++) {
      noms.push(k === 0 ? 'r' : `r-${k}`);
    }
    return [...noms, 'moy', 'vol', 'pos'];
  }

  // "acheter et garder" entre deux instants : la référence à battre
  acheterEtGarder(debut, fin) {
    return this.prix[fin] / this.prix[debut];
  }
}
