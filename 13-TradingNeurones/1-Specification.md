# 13-TradingNeurones — Trading simulé avec des réseaux de neurones

## Consigne

« Pour le trading, fais une rubrique dans le menu où tu feras l'application au trading pour voir »,
en reprenant ce qu'on a discuté : la même méthode que les voitures, rendue **visible**.

**Simulation pédagogique sur des prix inventés : aucun lien avec un vrai marché, pas un conseil financier.**

## Correspondance avec les voitures

| Voitures (11) | Trading (13) |
|---|---|
| Circuit (graine, type, complexité) | Marché simulé (graine, type de prix) — `marche.js` |
| Rayons : proximité des murs | Ce que voit le trader : N derniers rendements, écart à la moyenne 20, volatilité, sa position |
| Sorties : volant + pédale | Sortie : position souhaitée (−1 vendu … +1 acheté) |
| Steering : force = souhaitée − vitesse, limitée à maxForce | Changement = souhaitée − position, limité à `maxChangement` ; chaque changement coûte des frais |
| Mur → mort | Capital < 50 % → ruiné |
| Hauteur de la voiture | Capital du trader (sa voiture monte avec le comportement **arrive** de Vehicle) |
| Circuits jamais vus du championnat | Dernier tiers du marché, **caché** pendant l'entraînement |
| Génétique du prof (tournoi / roulette, mutation gaussienne) | Identique — `genetique.js` ; fitness = capital × (1 − pénalité × perte max) |

## Types de marché

`moyenne` (retour à la moyenne, Ornstein-Uhlenbeck) et `cycles` contiennent un **motif** ;
`tendance` monte en moyenne ; `hasard` est une marche aléatoire pure (**rien à apprendre**) ;
`krach` ajoute des chutes brutales.

## Ce qu'on voit

- En haut : la courbe de prix jusqu'à « maintenant » (le futur est caché), la zone de test marquée « ? »,
  la bande des positions du trader choisi (vert acheté, rouge vendu).
- Au milieu : **la course** (hauteur = argent), la ligne « acheter et garder ».
- Bannière de fin de génération : meilleur à l'entraînement, **le même cerveau sur la période cachée**,
  parents, mutations. Courbes par génération : jaune (entraînement) et cyan (période cachée).
- « Tester tous les traders sur l'inconnu » : toute la population rejoue la période cachée.
- Clic sur un trader : son réseau, sa fonction d'activation en direct, sa fiche (argent, position,
  perte max, ordres, frais, parent).

## Vérification (simulation headless, 50 traders, réseau 8 → 8 → 1 tanh, 25 générations, graine 7)

| Marché | Meilleur à l'entraînement | Même cerveau sur la période cachée | Acheter et garder (cachée) | Population testée sur la période cachée |
|---|---|---|---|---|
| Retour à la moyenne | +38 % | **+23,7 %** | −4,6 % | 50 / 50 font mieux qu'acheter et garder |
| Pur hasard | +18,7 % | **−9,8 %** | +4,6 % | 0 / 50 font mieux |

C'est la leçon visée : avec un motif, l'apprentissage tient sur l'inconnu ; sur du pur hasard, les
« champions » de l'entraînement n'avaient eu que de la chance. Pas de fuite de mémoire TensorFlow.
