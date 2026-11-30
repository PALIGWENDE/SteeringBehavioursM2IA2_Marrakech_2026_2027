# 12-ChampionnatVoitures — Championnat des cerveaux

## Consigne

« Donne toi-même des noms aux meilleurs, en changeant les poids, le nombre de neurones et les fonctions
d'activation ; course entre les meilleurs de chaque catégorie (neurones × activation) ; puis sur des circuits
plus complexes ; enregistre le cerveau de chaque meilleur ; dans une autre rubrique, voir leurs courses et
savoir en temps réel les neurones et la fonction d'activation de chacun quand on clique dessus. »

## Les 12 catégories (entraînées par Claude, données dans `champions.js`)

3 fonctions d'activation (sigmoïde, ReLU, tanh) × 4 topologies (4, 8, 16, 8×8 neurones cachés).
Toutes avec les mêmes capteurs (5 rayons, 120°, 150 px + vitesse), le pilotage **volant + accélérateur / frein**
(comportements `tourner`, `accelerer`, `freiner` de `Vehicle`), l'**anti-camping**, 40 voitures par génération.

Programme d'entraînement (dans 11-VoituresNeurones, aussi lançable à l'écran) : 4 circuits LEGO de plus en plus
complexes (c6, c14, c24, c34) ; on passe au suivant quand 80 % des voitures arrivent ou après 30 générations.
Le champion = la meilleure voiture du circuit le plus difficile atteint (arrivée, score × vitesse).

| Champion | Générations | Circuits jamais vus réussis (4) |
|---|---|---|
| Sigma-4 | 102 | 3 |
| Sigma-8 | 57 | 2 |
| Sigma-16 | 120 | 0 (n'a jamais appris) |
| Sigma-8x8 | 120 | 3 |
| Relu-4 | 31 | 3 |
| Relu-8 | 21 | 2 |
| Relu-16 | 86 | 3 |
| Relu-8x8 | 91 | 3 |
| Tanh-4 | 41 | 3 |
| Tanh-8 | 17 | 2 |
| Tanh-16 | 16 | 2 |
| Tanh-8x8 | 91 | 3 |

## Le championnat

6 manches sur des circuits **jamais vus** à l'entraînement, de plus en plus difficiles (graines fixes) :
Initiation (LEGO c8, largeur 110), Sinueux (c18, 100), Technique (c28, 95), Labyrinthe (c40, 90),
Extrême (c50, 80), Perlin (circuit du prof v9). 2 tours par manche (réglable). Points de la F1
(25, 18, 15, 12, 10, 8, 6, 4, 2, 1) ; classement des non-arrivés par checkpoints passés.
Les voitures ne se gênent pas (comme chez le prof). La grille de départ est inversée selon le classement.

Les cerveaux du garage de 11 (entraînés par l'utilisateur) participent aussi, marqués « (toi) ».

## Voir en temps réel

- Classement de la course en direct (cliquable) : tour, vitesse, pédale (▲ gaz / ◼ frein), abandon et cause.
- Clic sur une voiture ou un nom : **son réseau** (activations, poids), **sa fonction d'activation** avec la courbe
  f(x) et chaque neurone de la couche cachée placé dessus à l'instant présent, sa fiche (catégorie, paramètres,
  entraînement, jauges volant / pédale).
- Résultats de chaque manche + classement général ; enchaînement automatique des manches.

## Vérification (championnat complet en headless)

| Manche | Vainqueur | Arrivées |
|---|---|---|
| Initiation | Tanh-4 | 6 / 12 |
| Sinueux | Tanh-4 | 11 / 12 |
| Technique | Sigma-8 | 11 / 12 |
| Labyrinthe | Tanh-4 | 11 / 12 |
| Extrême | Tanh-4 | 9 / 12 |
| Perlin | Relu-8x8 (le plus loin) | 0 / 12 |

Classement général : 1. Tanh-4 (118), 2. Sigma-8 (77), 3. Relu-8x8 et Relu-4 (64) … 12. Sigma-16 (12).
Leçons : un **petit** réseau (4 neurones, tanh) gagne ; plus de neurones ne garantit rien (Sigma-16 n'a rien
appris) ; entraînés seulement sur des circuits LEGO lisses, **aucun** ne termine le Perlin anguleux
(généralisation limitée). 0 erreur, pas de fuite de tenseurs.
