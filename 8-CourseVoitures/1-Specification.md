# 8-CourseVoitures — Circuit et course de voitures

## Consigne

Faire un circuit et une course de voitures en s'inspirant des commits du professeur, en utilisant
**exactement les mêmes algorithmes que le prof et que l'article de Craig Reynolds**,
**sans réseau de neurones ni algorithme génétique**.

## Ce qui vient du professeur (prof-SteeringBehaviours, lecture seule)

| Élément | Origine chez le prof | Fichier ici |
|---|---|---|
| `seek` | 5-2-PathFollowing/vehicle.js | `vehicle.js` |
| `follow` (path following de Reynolds) + `findProjection` | 5-3-PathFollowingComplex/vehicle.js | `vehicle.js` |
| `distPointToSegment` | 9b (utils.js) | `vehicle.js` |
| Bordure (mur) | `Boundary` | `bordure.js` |
| Chemin (points + rayon) | `Path` | `chemin.js` |
| Circuit Perlin | `buildTrack()` de la version 9 | `circuit.js` → `genererPerlin()` |
| Circuit LEGO | `setupTrack()` de la version 9b (findLoop, interpolate, smooth, resample) | `circuit.js` → `genererLego()` |
| Checkpoints dans l'ordre (< 40 px) | 9b | `voiture.js` → `verifierCheckpoints()` |

Le réseau de neurones du prof (qui pilotait ses voitures) est remplacé par les **steering behaviors** :
chaque voiture (`Voiture` ← `Vehicle`) combine **path following** (ligne centrale du circuit) et **séparation**
(les autres voitures), avec des poids réglables.

## Règles de course

- Compte à rebours de 3 s, puis départ en grille.
- Un tour = repasser la ligne de départ (damier) après avoir franchi tous les checkpoints dans l'ordre.
- Mur touché → **pénalité d'1 s** (la voiture clignote) puis elle repart au centre de la piste
  (chez le prof la voiture « meurt » ; ici elle continue la course).
- Classement : arrivées d'abord, puis progression (checkpoints passés, distance au suivant). Meilleur tour affiché.
- Chaque voiture a un « moteur » un peu différent (vitesse ×0,85–1,1, virage ×0,85–1,15).

## Contrôles

- Panneau : type de circuit, largeur, complexité (LEGO), nombre de voitures, tours, vitesse, force,
  poids des comportements, distance de prédiction, cible devant, debug, design.
- `N` nouveau circuit · `R` relancer · `D` debug (position future rouge, projection verte, cible jaune si hors route,
  checkpoints, bande du chemin, images/s).

## Optimisations (mêmes algorithmes)

1. `follow()` accepte une **fenêtre de segments** autour de la voiture (index du point le plus proche mémorisé).
   Sans paramètres, il parcourt tout le chemin comme chez le prof.
2. Murs : on ne teste que les murs voisins (2i et 2i+1 longent le point i) au lieu des ~1300 murs.
3. Le circuit est **dessiné une seule fois** dans une image (`preparerRendu()`), redessinée seulement si le circuit
   ou le design change.

## Vérification (simulation headless, 6 voitures, 3 tours, graine fixe)

| Mesure | Avant | Après |
|---|---|---|
| Image complète LEGO (690 points) | 84 ms | ~13 ms |
| Course Perlin, prédiction 25 / force 0,3 | 172–196 s, 139 pénalités | — |
| Course Perlin, prédiction 60 / force 0,5 (défauts) | — | 49–73 s, 87 pénalités |
| Course LEGO, prédiction 60 / force 0,5 (défauts) | — | 62–81 s, 13 pénalités |

6 voitures sur 6 arrivent sur les deux circuits, aucune bloquée, aucune erreur.
Le circuit Perlin du prof est très anguleux, d'où plus de contacts avec les murs que sur le LEGO (lissé).
