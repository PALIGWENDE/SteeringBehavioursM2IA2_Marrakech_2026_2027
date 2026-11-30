# 10-Boids — Flocking de Reynolds (banc de poissons et requin)

## Consigne

Un sketch de flocking complet (séparation + alignement + cohésion), inspiré du sketch
`7-Boids` du professeur, avec curseurs et scénarios.

## Ce qui vient du professeur (prof-SteeringBehaviours/7-Boids, lecture seule)

| Élément du prof | Ici |
|---|---|
| `flock()` : somme pondérée align / cohesion / separation / boundaries / avoid | `Poisson.applyBehaviors()` |
| Poids par défaut : alignement 1,5 · cohésion 1 · séparation 3 · bords 10 · évitement 15 | identiques |
| Cohésion sur **2 × rayon de perception**, alignement et séparation sur le rayon | identique |
| Séparation : `diff / d²` (poids 1/distance) | `Vehicle.separation()` |
| `avoid()` : points `vel × 30` et `vel × 15`, obstacle le plus proche, force = point − centre, `maxForce / 2` | `Vehicle.avoid()` |
| `fleeWithTargetRadius()` : fuir seulement dans (rayon de la menace + marge) | `Vehicle.fleeDansRayon()` |
| Requin : wander + seek × 7 du poisson le plus proche s'il est à moins de 70 px ; il mange et grossit | `Requin` |
| Souris = obstacle (`obstacleSouris`), clic = obstacle, glisser = poissons | identique (clic sans glisser = rocher) |
| Sons `eating.wav`, `aie.wav`, `ouuuu.ogg` | `assets/` + `Bruitages` (élément `<audio>`, pas p5.sound) |

Différences voulues :
- Le `boundaries()` du prof renvoyait la vitesse désirée au lieu de la force : on utilise la version de Reynolds
  (force = désirée − vitesse).
- Tous les éléments animés sont des `Vehicle` (règles du projet) : `Poisson`, `Requin`, `Obstacle`
  (l'obstacle souris suit le pointeur avec arrive), `Bulle` (décor).
- Le requin **digère 1 s** après chaque repas (il erre sans chasser), sinon il vide l'aquarium.
- Poissons et requin sont dessinés en formes p5 (les images du prof avaient un fond incrusté).

## Scénarios (menu ou touches 1 / 2 / 3)

1. **Banc libre** : flocking, évitement des rochers ; la souris fait peur au banc.
2. **Requin** : 1 à 4 requins chassent le banc.
3. **Le banc suit la souris** : chaque poisson ajoute `arrive(souris)` à son flocking.

## Contrôles

Clic = rocher · glisser = des poissons · `D` debug · `N` recommencer · `C` effacer les rochers ·
`T` tailles au hasard (touche `r` du prof) · `1` `2` `3` scénarios. Panneau : voisinage cercle ou arc,
rayon de perception, tous les poids, fuite, requin, design, sons.

Debug : voisinage du premier poisson (cyan = perception, jaune = 2 × perception pour la cohésion),
couloirs d'évitement et force d'évitement (jaune), wander et rayon de détection du requin
(jaune = cherche, rouge = chasse, bleu = digère), images/s.

## Vérification (simulation headless, 150 poissons, 4 rochers, 30 s par scénario)

| Scénario | Polarisation* | Mangés | Hors écran | Erreurs |
|---|---|---|---|---|
| 1 (perception 25, valeur du prof) | 0,30 | — | 0 | 0 |
| 1 (perception 40, retenu) | 0,54 | — | 0 | 0 |
| 2 sans digestion, marge de fuite 40 | 0,57 | 73 | 0 | 0 |
| 2 avec digestion 1 s, marge 70 (retenu) | 0,66 | 14 | 0 | 0 |
| 3 | 0,70 | — | 0 | 0 |

\* moyenne des directions des poissons : 1 = tous dans la même direction, 0 = au hasard.
Scénario 3 : barycentre du banc à ~83 px de la souris, environ la moitié des poissons à moins de 150 px.
Un poisson ne se retrouve que très rarement sur un rocher (≈ 0,01 % des images).
