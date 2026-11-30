// Moteur de backtest minute par minute (classe non graphique, méthodes statiques).
// Décision à la minute t (données connues à t) -> rendement de t à t + 1.
// Chaque changement de position paie |changement| × coût (frais + demi-écart).
// On garde aussi le gain AVANT frais et le volume échangé : leur rapport donne le
// POINT MORT (le niveau de frais à partir duquel la stratégie ne gagne plus rien).
class BacktestMinutes {
  static executer(serie, debut, fin, decider, options) {
    let position = 0;
    let rendements = [];
    let brut = 0;
    let echange = 0;
    let investi = 0;
    for (let t = debut; t < fin && t + 1 < serie.prix.length; t++) {
      let souhaitee = constrain(decider(t, position), options.longSeul ? 0 : -1, 1);
      let changement = constrain(souhaitee - position, -options.maxChangement, options.maxChangement);
      position += changement;
      echange += Math.abs(changement);
      if (Math.abs(position) > 0.05) {
        investi++;
      }
      let gain = position * serie.rendements[t + 1];
      brut += gain;
      rendements.push(gain - Math.abs(changement) * options.cout);
    }
    return {
      rendements: rendements,
      brut: brut,
      echange: echange,
      investi: investi / Math.max(1, rendements.length),
    };
  }

  // indicateurs ; minutesParAn = 525 600 (le Bitcoin cote en continu)
  static metriques(rendements) {
    let n = rendements.length;
    if (n === 0) {
      return { total: 0, sharpe: 0, perteMax: 0 };
    }
    let capital = 1;
    let sommet = 1;
    let perteMax = 0;
    let somme = 0;
    for (let r of rendements) {
      capital *= 1 + r;
      sommet = Math.max(sommet, capital);
      perteMax = Math.max(perteMax, 1 - capital / sommet);
      somme += r;
    }
    let moyenne = somme / n;
    let variance = 0;
    for (let r of rendements) {
      variance += (r - moyenne) ** 2;
    }
    let ecartType = Math.sqrt(variance / Math.max(1, n - 1));
    return {
      total: capital - 1,
      sharpe: ecartType > 0 ? (moyenne / ecartType) * Math.sqrt(525600) : 0,
      perteMax: perteMax,
    };
  }

  static courbe(rendements, pas = 1) {
    let capital = 1;
    let courbe = [];
    rendements.forEach((r, i) => {
      capital *= 1 + r;
      if (i % pas === 0) {
        courbe.push(capital);
      }
    });
    return courbe;
  }
}
