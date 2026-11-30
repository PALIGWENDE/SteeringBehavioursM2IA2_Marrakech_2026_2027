# 14-TradingReel — Laboratoire sur cours réels (piste abandonnée)

## Consigne

Appliquer la méthode (réseau de neurones + algorithme génétique du prof) à de **vrais marchés**, avec des tests
honnêtes, avant tout passage sur un compte démo. Décision finale de l'utilisateur : **abandonner la piste**.

**Résultats passés : aucune garantie pour le futur. Pas un conseil financier.**

## Données

Cours journaliers publics ajustés (Yahoo Finance) dans `donnees/` : S&P 500 (SPY, 1993→), Nasdaq 100 (QQQ),
or (GLD), obligations US 20 ans (TLT), euro/dollar, Bitcoin (2014→).

## Méthode

- `serieReelle.js` : capteurs (5 derniers rendements, écart aux moyennes 20 et 200 jours, momentum 60 jours,
  volatilité) n'utilisant que le passé.
- `backtest.js` : décision au jour t appliquée au rendement t → t + 1 ; coûts réalistes par marché
  (0,02 % à 0,2 % par unité échangée) ; Sharpe, rendement annuel, plus grosse perte.
- `regles.js` : références — acheter et garder, tendance (moyenne 200 j), momentum 6 mois.
- `laboratoire.js` : **walk-forward** — pour chaque année Y : entraînement 3 ans, validation 1 an (choix du
  champion), test sur l'année Y jamais vue ; la population continue d'une année sur l'autre.
- `reseauRapide.js` : réseau en JS pur (même calcul que TensorFlow), pour des millions de décisions.
- `sketch.js` : le laboratoire en direct ; `resultats.js` : la campagne.

## Résultats (6 marchés × 2 modes × 3 essais, années jamais vues, après frais)

Le réseau **ne bat jamais** la meilleure règle simple. Exemple S&P 500 (1998→2026, achat seul) : réseau
Sharpe 0,36 ± 0,12 et +2,1 %/an, contre acheter et garder 0,54 (+9 %/an) et tendance 200 j 0,61.
En achat seul, il reste souvent hors du marché (investi 7 à 39 % du temps).

## Conclusion

Avec ces capteurs et cette méthode, aucun avantage démontré. Piste abandonnée ; le compte démo n'a jamais été
utilisé et aucun identifiant n'a été demandé ni stocké.
