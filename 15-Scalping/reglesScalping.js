// Les RÉFÉRENCES du scalping : règles simples écrites à la main (fonctions, pas de classe).
// Chaque règle : (serie, t, position) -> position souhaitée.

const REGLES_SCALPING = {
  acheterGarder: {
    nom: 'Acheter et garder',
    decider: () => 1,
  },
  garderPendantHausse: {
    // LA référence de la spécialisation « hausse » : acheté pendant la tendance haussière,
    // à plat sinon, sans scalper
    nom: 'Garder pendant la hausse',
    decider: (serie, t) => (serie.hausse[t] ? 1 : 0),
  },
  suiviTendance: {
    // on suit le mouvement des 15 dernières minutes
    nom: 'Suivre la tendance 15 min',
    decider: (serie, t) => (serie.prix[t] > serie.prix[t - 15] ? 1 : -1),
  },
  retourMoyenne: {
    // on parie sur un rebond après un mouvement de 5 minutes
    nom: 'Contre le mouvement 5 min',
    decider: (serie, t) => (serie.prix[t] > serie.prix[t - 5] ? -1 : 1),
  },
};
