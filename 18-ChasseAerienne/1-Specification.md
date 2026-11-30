# 18-ChasseAerienne — Chasse aérienne (pursue / evade en 3D)

## Consigne

Troisième jeu du projet personnel : un jeu d'avion en **3D**. Je pilote un avion et je **poursuis** des avions qui
doivent **fuir**. Utiliser pursue / evade, seek… tout ce qu'on a vu avec le prof. À force de gagner, les fugitifs
deviennent de plus en plus intelligents, et à chaque niveau il y en a davantage.

## Principe

- Simulation en **vraie 3D** (x, y au sol, z = altitude) : `vehicle.js` est la classe du cours réécrite avec des
  vecteurs 3D. Monde : 7000 × 7000, altitude 60 à 1700, 32 montagnes, nuages, campagne.
- Je verrouille un fugitif en le mettant dans mon viseur (cône de 20°, moins de 1400) ; Espace tire un missile qui
  le **poursuit**. Niveau gagné quand tous les fugitifs sont abattus (2 minutes, 3 vies).

## Classes (toutes des sous-classes de Vehicle)

| Classe | Hérite de | Comportements |
|---|---|---|
| `Vehicle` | — | seek, flee, arrive, pursue, evade, fleeDansRayon, wander 3D, align, cohesion, separation, avoid (montagnes), **hide** (Reynolds), containment dans une boîte 3D |
| `Avion` | Vehicle | orientation (cap, tangage, roulis dans les virages), traînée, évitement du sol, dessin |
| `AvionJoueur` | Avion | flèches → cap et tangage voulus → vitesse désirée → force (comme seek) ; postcombustion |
| `Fugitif` | Avion | wander, flee / **evade**, **hide** derrière les montagnes, patrouille (alignement + cohésion), esquive des missiles (evade), leurres ; séparation, avoid, containment |
| `Escorteur` | Avion | **pursue** du joueur (dès le niveau 3), tire des missiles quand il l'a dans le nez |
| `Missile` | Vehicle | repris de 2-PursueEvade : **pursue** de la cible, seek tout près, trompé par un leurre plus proche |
| `Leurre` | Vehicle | repris de 2-PursueEvade : seek vers un point sur le côté, brille, attire les missiles |
| `Montagne` | Vehicle | obstacle immobile (cône enneigé) |
| `Nuage` | Vehicle | wander à plat, lent |
| `Eclat` | Vehicle | feu et fumée des explosions |

`monde.js` : ciel et campagne (fonctions de dessin).

## Les fugitifs deviennent plus intelligents (`qiNiveau` dans sketch.js, `Fugitif.COMPETENCES`)

qi = 0,1 au niveau 1, + 0,125 par niveau. Chaque palier débloque un comportement, annoncé au début du niveau :

| Niveau | qi | Nouveau |
|---|---|---|
| 1 | 0,10 | wander, flee quand il te voit |
| 2 | 0,23 | evade (prédit ta trajectoire) |
| 3 | 0,35 | hide derrière les montagnes ; arrivée des escorteurs |
| 4 | 0,48 | patrouille (alignement + cohésion), esquive des missiles |
| 5 | 0,60 | leurres |
| 6+ | 0,73+ | plus rapides, voient plus loin, tournent plus court |

Nombre de fugitifs : 2 + niveau (14 au plus) ; escorteurs : (niveau − 1) / 2 à partir du niveau 3.

## Commandes

← → : virer · ↑ ↓ : monter / descendre · Maj : postcombustion · Espace : missile (cible verrouillée) ·
C : vue cockpit / poursuite · P : pause · D : debug (prédictions de pursue, cachettes de hide) · N : niveau suivant ·
M : menu. Radar en bas à droite (devant = en haut).

## Tests

Simulation de la logique avec un pilote automatique (pursue du fugitif le plus proche, tir dès le verrouillage) :
niveaux 1, 2, 3 terminés en 25 s, 46 s, 81 s ; abattu au niveau 4 par les missiles des escorteurs (il ne les esquive
pas). Aucune erreur ; captures des vues poursuite, cockpit et menu.
