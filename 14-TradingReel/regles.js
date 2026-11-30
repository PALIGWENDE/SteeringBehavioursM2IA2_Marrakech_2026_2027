// Les RÉFÉRENCES à battre : des règles simples écrites à la main (fonctions, pas de classe).
// Si le réseau de neurones ne fait pas mieux qu'elles, il n'apporte rien.
// Chaque règle : (serie, t, position) -> position souhaitée.

const REGLES = {
  acheterGarder: {
    nom: 'Acheter et garder',
    decider: () => 1,
  },
  tendance200: {
    // classique : investi quand le cours est au-dessus de sa moyenne 200 jours
    nom: 'Tendance (moyenne 200 j)',
    decider: (serie, t) => (serie.prix[t] > moyenneMobile(serie, t, 200) ? 1 : 0),
  },
  momentum: {
    // investi quand le cours a monté sur les 6 derniers mois
    nom: 'Momentum (6 mois)',
    decider: (serie, t) => (t >= 126 && serie.prix[t] > serie.prix[t - 126] ? 1 : 0),
  },
};

function moyenneMobile(serie, t, k) {
  let s = 0;
  for (let i = t - k + 1; i <= t; i++) {
    s += serie.prix[i];
  }
  return s / k;
}
