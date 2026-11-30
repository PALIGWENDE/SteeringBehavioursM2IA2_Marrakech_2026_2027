# 16-Labyrinthe — « Le Casse » (voleurs et policiers en 3D)

## Consigne

Projet personnel (jeu) utilisant plusieurs comportements du cours : un jeu basé sur seek et pursue/evade. On est
dans un labyrinthe, avec un placement aléatoire au départ ; il faut arriver à un point donné en évitant les obstacles
et ceux qui nous poursuivent ; la difficulté augmente à chaque niveau. Demandes ajoutées : réutiliser les éléments des
projets précédents (tout en sous-classes de `Vehicle`), environnement 3D avec une carte montrant les ennemis, un
labyrinthe différent à chaque niveau, thème voleurs / policiers.

## Principe

- Toute la simulation est en 2D sur le sol (steering behaviors) ; la 3D (p5 WEBGL) n'est que le rendu : sol = plan
  (x, y), z vers le haut. L'interface (bandeau, mini-carte, menus) est une image 2D posée par-dessus.
- Labyrinthe généré au hasard à chaque niveau (backtracking + boucles + places) ; départ au hasard, sortie (fourgon)
  parmi les cases les plus éloignées en chemin réel.

## Classes (toutes des Vehicle, sauf le décor)

| Classe | Hérite de | Comportements |
|---|---|---|
| `Vehicle` | — | seek, flee, arrive, wander, avoid, voisins, align, cohesion, separation (10-Boids) ; pursue, evade (9) ; **eviterMurs** (containment), **suivreChamp** (flow field following), collisions murs / cercles |
| `Souris` | Vehicle | reprise de 9-SourisChats (rôle de la proie) |
| `Chat` | Vehicle | reprise de 9-SourisChats (rôle du prédateur) + regler, voitLaCible, forcesCommunes |
| `Voleur` (joueur) | Souris | flèches → vitesse désirée → force (seek) ; eviterMurs ; flee quand un drone le touche ; sprint |
| `Complice` (bonus) | Souris | wander tant qu'il est caché ; puis arrive derrière le voleur ou suivreChamp ; separation ; evade des policiers |
| `Policier` | Chat | séparation entre policiers, eviterMurs, avoid des plots ; gyrophare en chasse |
| `PolicierRadio` | Policier | suivreChamp du voleur (connaît sa position) ; pursue dès qu'il le voit |
| `PolicierPatrouille` | Policier | ronde (suivreChamp vers une case au hasard + wander) ; vision en arc de 150° (lampe) ; alerte 4 s : pursue puis piste |
| `PolicierGardien` | Policier | arrive à son poste près du fourgon ; pursue si le voleur entre dans sa zone |
| `Obstacle` | Vehicle | classe du prof (5) : plot fixe (solide, évité par avoid) ou drone mobile (wander dans sa place, éblouit) |
| `Fourgon` (sortie) | Target (prof) | arrive sur son ancre |
| `Labyrinthe` | — (décor fixe) | génération, champ de flux (parcours en largeur), ligne de vue, rendu 3D, mini-carte |
| `Oiseau` (pigeon) | Poisson (10-Boids) | en vol : alignement + cohésion + séparation (poids de 10-Boids), resterDansZone, fuite du faucon (fleeDansRayon) ; posé : wander + arrive ; s'envole (flee) quand on approche ; revient se poser (arrive) |
| `Faucon` | Requin (10-Boids) | wander ; seek × 7 vers le pigeon le plus proche ; digestion |
| `Particule` | Vehicle | poussière, étincelles, billets et plumes (wander), éclats de gyrophare |
| `Arbre`, `Lampadaire` | Vehicle | décor immobile animé (feuillage au vent, lampes qui grésillent la nuit) |

`dessinHumain.js` : fonction de dessin 3D partagée (voleur, complices, policiers). `ciel.js` : ciel (dégradé,
nuages, étoiles, lune) et campagne autour de la ville.

## Ville et effets

- Génération : styles « avenues » (backtracking) et « quartiers » (Prim) en alternance, tressage des culs-de-sac,
  boucles, places ; départ et fourgon sur des carrefours ; routes disjointes affichées sur la carte au compte à rebours.
- Rendu : façades avec fenêtres (4 plane() texturés par immeuble ; la nuit, fenêtres allumées sans éclairage), toits
  équipés, parcs (haie + arbres), ceinture verte, lampadaires avec halo, ombres au sol.
- Effets : poussière sous les pas et en sprint, étincelles + flash blanc (drone), éclats + flash rouge/bleu + caméra
  qui tremble (arrestation), billets qui s'envolent + fourgon qui démarre (fuite réussie), plumes (faucon).

## Difficulté par niveau (`parametresNiveau` dans sketch.js)

Taille du labyrinthe (8 × 5 → 18 × 12), policiers radio (1 → 4), patrouilles (1 → 4), gardien dès le niveau 3, vitesse
des policiers (60 % → 95 % de celle du voleur), plots, drones dès le niveau 2, complices, **nuit** dès le niveau 5
(éclairage par la lampe du voleur, le fourgon et les gyrophares).

## Commandes

Flèches (↑ avancer, ↓ reculer, ← → tourner en vue poursuite ; directions absolues en vue de dessus) · Espace : sprint ·
C : caméra poursuite / dessus · P : pause · D : debug (champ de flux, vecteurs, zones de vision, images/s) ·
N : niveau suivant (raccourci pour la démo).

## Score

500 × niveau + bonus de rapidité + 300 par complice ramené ; 3 vies ; meilleur score dans le navigateur.

## Tests

Test headless sans erreur (niveaux 1 à 8) ; simulation de la logique seule avec un pilote automatique qui suit le champ
de flux de la sortie : niveaux finis, arrestations (radio, patrouille, gardien), fin de partie. Fluidité réelle à
vérifier dans un navigateur (touche D).
