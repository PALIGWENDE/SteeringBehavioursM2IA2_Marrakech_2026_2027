// Les STRATÉGIES DE SCALPING CONNUES (fonctions, pas de classe), en achat seulement.
// Chacune fabrique un « décideur » (t, position) -> position souhaitée, avec sa mémoire
// (prix d'entrée, minute d'entrée). Toutes sortent comme un scalpeur : objectif de gain
// (tp), stop de perte (sl) ou durée maximale (duree, en minutes).
// Les réglages par défaut sont les réglages « classiques » ; l'algorithme génétique peut
// ensuite les optimiser (bornes dans PARAMETRES).
//
// Sources des idées (pratiques de trading répandues, pas des garanties) :
// - pullback sur EMA en tendance ; retour au VWAP ; RSI(2) de Larry Connors ;
// - cassure du plus haut avec volume ; déséquilibre acheteurs / vendeurs (flux d'ordres).

const STRATEGIES_SCALPING = {
  pullbackEMA: {
    nom: 'Pullback sur EMA en tendance',
    // ema : période de la moyenne ; recul : écart sous l'EMA pour acheter (en %)
    parametres: { ema: 20, recul: 0.15, tp: 0.4, sl: 0.3, duree: 60 },
    bornes: { ema: [5, 60], recul: [0.02, 0.6], tp: [0.15, 1.5], sl: [0.1, 1.2], duree: [10, 240] },
    signal: (serie, t, p, memo) => {
      memo.ema = memo.ema === undefined ? serie.prix[t] : memo.ema + (2 / (p.ema + 1)) * (serie.prix[t] - memo.ema);
      return serie.prix[t] < memo.ema * (1 - p.recul / 100) && serie.prix[t] > serie.prix[t - 1];
    },
  },
  retourVWAP: {
    nom: 'Retour au VWAP du jour',
    // ecart : distance sous le VWAP pour acheter (en %)
    parametres: { ecart: 0.4, tp: 0.4, sl: 0.4, duree: 120 },
    bornes: { ecart: [0.1, 1.5], tp: [0.15, 1.5], sl: [0.1, 1.5], duree: [15, 360] },
    signal: (serie, t, p, memo) => {
      let jour = serie.dates[t].slice(0, 10);
      if (memo.jour !== jour) {
        memo.jour = jour;
        memo.pv = 0;
        memo.v = 0;
      }
      memo.pv += serie.prix[t] * serie.volume[t];
      memo.v += serie.volume[t];
      let vwap = memo.v > 0 ? memo.pv / memo.v : serie.prix[t];
      memo.cible = vwap;
      return serie.prix[t] < vwap * (1 - p.ecart / 100);
    },
  },
  rsi2Connors: {
    nom: 'RSI(2) de Connors (excès de baisse)',
    // seuil : RSI(2) sous lequel on achète ; sortie aussi si RSI remonte au-dessus de 70
    parametres: { seuil: 10, tp: 0.4, sl: 0.4, duree: 60 },
    bornes: { seuil: [2, 35], tp: [0.15, 1.5], sl: [0.1, 1.5], duree: [10, 240] },
    signal: (serie, t, p, memo) => {
      let r = serie.rendements[t];
      let a = 2 / 3;
      memo.hausse = (memo.hausse || 0) * (1 - a) + Math.max(r, 0) * a;
      memo.baisse = (memo.baisse || 0) * (1 - a) + Math.max(-r, 0) * a;
      let rsi = memo.baisse > 0 ? 100 - 100 / (1 + memo.hausse / memo.baisse) : 100;
      memo.rsi = rsi;
      return rsi < p.seuil;
    },
  },
  cassureVolume: {
    nom: 'Cassure du plus haut avec volume',
    // fenetre : minutes pour le plus haut ; volume : multiple du volume moyen exigé
    parametres: { fenetre: 60, volume: 2, tp: 0.5, sl: 0.3, duree: 60 },
    bornes: { fenetre: [15, 240], volume: [1, 5], tp: [0.15, 1.5], sl: [0.1, 1.2], duree: [10, 240] },
    signal: (serie, t, p) => {
      let f = Math.round(p.fenetre);
      if (t < f + 1) {
        return false;
      }
      let haut = -Infinity;
      let vol = 0;
      for (let i = t - f; i < t; i++) {
        haut = Math.max(haut, serie.haut[i]);
        vol += serie.volume[i];
      }
      return serie.prix[t] > haut && serie.volume[t] > p.volume * (vol / f);
    },
  },
  fluxAcheteur: {
    nom: 'Déséquilibre acheteurs (flux d\'ordres)',
    // pression : part d'achats agressifs sur 5 min ; volume : multiple du volume moyen
    parametres: { pression: 0.62, volume: 1.5, tp: 0.4, sl: 0.3, duree: 30 },
    bornes: { pression: [0.52, 0.8], volume: [1, 4], tp: [0.15, 1.5], sl: [0.1, 1.2], duree: [5, 180] },
    signal: (serie, t, p) => {
      if (t < 65) {
        return false;
      }
      let a = 0;
      let v5 = 0;
      let v60 = 0;
      for (let i = t - 4; i <= t; i++) {
        a += serie.achats[i] * serie.volume[i];
        v5 += serie.volume[i];
      }
      for (let i = t - 59; i <= t; i++) {
        v60 += serie.volume[i];
      }
      return v5 > 0 && a / v5 > p.pression && v5 / 5 > p.volume * (v60 / 60) && serie.prix[t] > serie.prix[t - 5];
    },
  },
};

// ---------------------------------------------------------------------------
// PRICE ACTION : figures lues sur des bougies de 5 minutes reconstruites à partir des
// minutes (ouverture = clôture de la minute qui précède la bougie). Une figure n'est lue
// qu'à la clôture d'une bougie (minute t telle que (t + 1) % 5 === 0).
// ---------------------------------------------------------------------------
function bougie5(serie, t, k = 0) {
  // k = 0 : bougie qui se termine à t ; k = 1 : la précédente, etc.
  let fin = t - 5 * k;
  let debut = fin - 4;
  let haut = -Infinity;
  let bas = Infinity;
  for (let i = debut; i <= fin; i++) {
    haut = Math.max(haut, serie.haut[i]);
    bas = Math.min(bas, serie.bas[i]);
  }
  return { ouverture: serie.prix[debut - 1], cloture: serie.prix[fin], haut: haut, bas: bas };
}

function finDeBougie(t) {
  return (t + 1) % 5 === 0 && t > 130;
}

Object.assign(STRATEGIES_SCALPING, {
  pinBar: {
    nom: 'Price action : pin bar (marteau) sur support',
    // meche : mèche basse / corps minimum ; support : distance max au plus bas de l'heure (%)
    parametres: { meche: 2, support: 0.15, tp: 0.4, sl: 0.3, duree: 60 },
    bornes: { meche: [1, 5], support: [0.02, 0.6], tp: [0.15, 1.5], sl: [0.1, 1.2], duree: [10, 240] },
    signal: (serie, t, p) => {
      if (!finDeBougie(t)) {
        return false;
      }
      let b = bougie5(serie, t);
      let corps = Math.abs(b.cloture - b.ouverture) + 1e-9;
      let mecheBasse = Math.min(b.ouverture, b.cloture) - b.bas;
      let etendue = b.haut - b.bas + 1e-9;
      let basHeure = Infinity;
      for (let i = t - 59; i <= t; i++) {
        basHeure = Math.min(basHeure, serie.bas[i]);
      }
      return mecheBasse >= p.meche * corps && (b.cloture - b.bas) / etendue > 0.66 && b.bas <= basHeure * (1 + p.support / 100);
    },
  },
  avalement: {
    nom: 'Price action : avalement haussier',
    // baisse : baisse minimale (%) sur les 30 dernières minutes avant la figure
    parametres: { baisse: 0.3, tp: 0.4, sl: 0.3, duree: 60 },
    bornes: { baisse: [0, 1.5], tp: [0.15, 1.5], sl: [0.1, 1.2], duree: [10, 240] },
    signal: (serie, t, p) => {
      if (!finDeBougie(t)) {
        return false;
      }
      let b = bougie5(serie, t);
      let a = bougie5(serie, t, 1);
      let avant = serie.prix[t - 5] / serie.prix[t - 35] - 1;
      return a.cloture < a.ouverture && b.cloture > b.ouverture && b.cloture >= a.ouverture && b.ouverture <= a.cloture &&
        avant <= -p.baisse / 100;
    },
  },
  insideBar: {
    nom: 'Price action : cassure d\'inside bar',
    parametres: { tp: 0.4, sl: 0.3, duree: 60 },
    bornes: { tp: [0.15, 1.5], sl: [0.1, 1.2], duree: [10, 240] },
    signal: (serie, t, p, memo) => {
      if (finDeBougie(t)) {
        let b = bougie5(serie, t);
        let mere = bougie5(serie, t, 1);
        // inside bar : contenue dans la bougie mère ; on attend la cassure de son plus haut
        memo.niveau = b.haut <= mere.haut && b.bas >= mere.bas ? mere.haut : null;
        memo.expire = t + 10;
      }
      if (memo.niveau && t <= memo.expire && serie.prix[t] > memo.niveau) {
        memo.niveau = null;
        return true;
      }
      return false;
    },
  },
  cassureRetest: {
    nom: 'Price action : cassure + retest',
    // tolerance : distance au niveau cassé pour valider le retest (%)
    parametres: { tolerance: 0.08, tp: 0.5, sl: 0.3, duree: 90 },
    bornes: { tolerance: [0.02, 0.4], tp: [0.15, 1.5], sl: [0.1, 1.2], duree: [10, 240] },
    signal: (serie, t, p, memo) => {
      if (t < 125) {
        return false;
      }
      let hautHeure = -Infinity;
      for (let i = t - 60; i < t; i++) {
        hautHeure = Math.max(hautHeure, serie.haut[i]);
      }
      // 1) cassure du plus haut de l'heure : on retient le niveau pendant 30 minutes
      if (serie.prix[t] > hautHeure && !memo.niveau) {
        memo.niveau = hautHeure;
        memo.expire = t + 30;
        return false;
      }
      if (memo.niveau && t > memo.expire) {
        memo.niveau = null;
      }
      // 2) retour sur le niveau, puis rebond (la minute repart à la hausse)
      if (memo.niveau && Math.abs(serie.bas[t] / memo.niveau - 1) <= p.tolerance / 100 && serie.prix[t] > serie.prix[t - 1]) {
        memo.niveau = null;
        return true;
      }
      return false;
    },
  },
  structure: {
    nom: 'Price action : structure haussière (creux montants)',
    parametres: { tp: 0.5, sl: 0.3, duree: 90 },
    bornes: { tp: [0.15, 1.5], sl: [0.1, 1.2], duree: [10, 240] },
    signal: (serie, t) => {
      if (!finDeBougie(t) || t < 200) {
        return false;
      }
      // creux et sommets sur trois tranches de 30 minutes
      let tranche = (k) => {
        let haut = -Infinity;
        let bas = Infinity;
        for (let i = t - 30 * (k + 1) + 1; i <= t - 30 * k; i++) {
          haut = Math.max(haut, serie.haut[i]);
          bas = Math.min(bas, serie.bas[i]);
        }
        return { haut: haut, bas: bas };
      };
      let a = tranche(2);
      let b = tranche(1);
      let c = tranche(0);
      return b.bas > a.bas && c.bas > b.bas && serie.prix[t] > b.haut;
    },
  },
});

// Fabrique le décideur d'une stratégie. filtreHausse : n'entre qu'en tendance haussière.
// Sortie : objectif tp %, stop sl %, durée max, (VWAP : retour au VWAP ; RSI2 : RSI > 70).
function creerDecideurStrategie(cle, parametres, filtreHausse) {
  let strategie = STRATEGIES_SCALPING[cle];
  let p = parametres || strategie.parametres;
  let memo = {};
  let entree = null;
  let tEntree = 0;
  return (serie, t) => {
    let declenche = strategie.signal(serie, t, p, memo);
    if (entree !== null) {
      let r = serie.prix[t] / entree - 1;
      let sortie = r >= p.tp / 100 || r <= -p.sl / 100 || t - tEntree >= p.duree;
      if (cle === 'retourVWAP' && memo.cible && serie.prix[t] >= memo.cible) {
        sortie = true;
      }
      if (cle === 'rsi2Connors' && memo.rsi > 70) {
        sortie = true;
      }
      if (sortie) {
        entree = null;
        return 0;
      }
      return 1;
    }
    if (declenche && (!filtreHausse || serie.hausse[t])) {
      entree = serie.prix[t];
      tEntree = t;
      return 1;
    }
    return 0;
  };
}
