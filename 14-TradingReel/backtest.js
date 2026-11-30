// Moteur de BACKTEST (classe non graphique, méthodes statiques).
// Règle anti-triche : la décision du jour t n'utilise que des données connues au jour t ;
// elle s'applique au rendement du jour t -> t + 1.
// Coûts réalistes : chaque changement de position paie |changement| × coût du marché
// (commission + demi-écart achat / vente). Le changement de position est limité par jour
// (steering : changement = souhaitée - actuelle, limité à maxChangement).
class Backtest {
  // coût par unité de position échangée (0,0006 = 0,06 %)
  static COUTS = { spy: 0.0006, qqq: 0.0006, gld: 0.0007, tlt: 0.0007, eurusd: 0.0002, btcusd: 0.0020 };
  // jours de cotation par an (le Bitcoin cote tous les jours)
  static JOURS_PAR_AN = { btcusd: 365, eurusd: 260 };

  static joursParAn(nom) {
    return Backtest.JOURS_PAR_AN[nom] || 252;
  }

  // decider(t, position) -> position souhaitée entre -1 et 1
  // retourne les rendements journaliers de la stratégie entre debut et fin (exclu)
  static executer(serie, debut, fin, decider, options) {
    let position = 0;
    let rendements = [];
    let echange = 0;
    let investi = 0;
    for (let t = debut; t < fin && t + 1 < serie.prix.length; t++) {
      let souhaitee = constrain(decider(t, position), options.longSeul ? 0 : -1, 1);
      let changement = constrain(souhaitee - position, -options.maxChangement, options.maxChangement);
      let cout = Math.abs(changement) * options.cout;
      position += changement;
      echange += Math.abs(changement);
      if (Math.abs(position) > 0.05) {
        investi++;
      }
      rendements.push(position * serie.rendements[t + 1] - cout);
    }
    return { rendements: rendements, echange: echange, investi: investi / Math.max(1, rendements.length) };
  }

  // indicateurs classiques à partir des rendements journaliers
  static metriques(rendements, joursParAn) {
    let n = rendements.length;
    if (n === 0) {
      return { rendementAnnuel: 0, sharpe: 0, perteMax: 0, volatilite: 0, total: 0 };
    }
    let capital = 1;
    let sommet = 1;
    let perteMax = 0;
    let somme = 0;
    rendements.forEach((r) => {
      capital *= 1 + r;
      sommet = Math.max(sommet, capital);
      perteMax = Math.max(perteMax, 1 - capital / sommet);
      somme += r;
    });
    let moyenne = somme / n;
    let variance = rendements.reduce((s, r) => s + (r - moyenne) ** 2, 0) / Math.max(1, n - 1);
    let ecartType = Math.sqrt(variance);
    return {
      total: capital - 1,
      rendementAnnuel: capital > 0 ? Math.pow(capital, joursParAn / n) - 1 : -1,
      volatilite: ecartType * Math.sqrt(joursParAn),
      sharpe: ecartType > 0 ? (moyenne / ecartType) * Math.sqrt(joursParAn) : 0,
      perteMax: perteMax,
    };
  }

  // capital au fil du temps (pour les courbes)
  static courbe(rendements) {
    let capital = 1;
    return rendements.map((r) => (capital *= 1 + r));
  }
}
