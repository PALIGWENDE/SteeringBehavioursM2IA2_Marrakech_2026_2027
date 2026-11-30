// Résultats de la campagne de tests walk-forward (données générées par Claude le 2026-11-25).
// 6 marchés réels × 2 modes × 3 essais ; réseau 10 → 8 → 1 (tanh), 40 traders, 30 générations
// par année ; coûts réalistes ; uniquement les années JAMAIS VUES. Sharpe : moyenne ± écart des 3 essais.
// « meilleureRef » = meilleur Sharpe parmi acheter et garder, tendance 200 j, momentum 6 mois.
const RESULTATS_CAMPAGNE = {
  lignes: [
    { marche: 'spy', mode: 'long', sharpe: '0.36', ecart: '0.12', meilleureRef: '0.61', verdict: 'pas d\'avantage' },
    { marche: 'spy', mode: 'longshort', sharpe: '0.36', ecart: '0.12', meilleureRef: '0.61', verdict: 'pas d\'avantage' },
    { marche: 'qqq', mode: 'long', sharpe: '0.15', ecart: '0.09', meilleureRef: '0.72', verdict: 'pas d\'avantage' },
    { marche: 'qqq', mode: 'longshort', sharpe: '0.30', ecart: '0.15', meilleureRef: '0.72', verdict: 'pas d\'avantage' },
    { marche: 'gld', mode: 'long', sharpe: '0.06', ecart: '0.19', meilleureRef: '0.57', verdict: 'pas d\'avantage' },
    { marche: 'gld', mode: 'longshort', sharpe: '-0.04', ecart: '0.07', meilleureRef: '0.57', verdict: 'pas d\'avantage' },
    { marche: 'tlt', mode: 'long', sharpe: '0.20', ecart: '0.10', meilleureRef: '0.23', verdict: 'pas d\'avantage' },
    { marche: 'tlt', mode: 'longshort', sharpe: '0.06', ecart: '0.12', meilleureRef: '0.23', verdict: 'pas d\'avantage' },
    { marche: 'eurusd', mode: 'long', sharpe: '-0.13', ecart: '0.15', meilleureRef: '0.08', verdict: 'pas d\'avantage' },
    { marche: 'eurusd', mode: 'longshort', sharpe: '-0.22', ecart: '0.09', meilleureRef: '0.08', verdict: 'pas d\'avantage' },
    { marche: 'btcusd', mode: 'long', sharpe: '0.62', ecart: '0.33', meilleureRef: '0.91', verdict: 'pas d\'avantage' },
    { marche: 'btcusd', mode: 'longshort', sharpe: '0.35', ecart: '0.10', meilleureRef: '0.91', verdict: 'pas d\'avantage' },
  ],
  conclusion: 'Sur aucun des 6 marchés le réseau ne bat une règle simple sur les années jamais vues. ' +
    'En achat seul, il reste souvent hors du marché (investi 7 à 39 % du temps) et rate la hausse. ' +
    'Avec ces capteurs et cette méthode, il n\'y a pas d\'avantage démontré : ne pas trader cette stratégie en réel.',
};
