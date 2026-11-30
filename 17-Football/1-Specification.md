# 17-Football — Foot Steering 5 × 5 (règles contre neurones, 3D)

## Consigne

Deuxième jeu du projet personnel : un jeu de foot en **3D**, où l'on **contrôle un joueur**, en **5 contre 5**,
avec **une équipe qui utilise un réseau de neurones et l'autre non**. Toujours des steering behaviors ; réseau
entraîné « comme le prof » (algorithme génétique, mutation gaussienne).

## Principe

- Foot en salle : terrain 1000 × 620, bandes (le ballon rebondit), buts de 150 × 70.
- Simulation en 2D sur le terrain ; rendu 3D (p5 WEBGL). Interface 2D par-dessus (score, chrono, cerveau en direct).
- Tous les joueurs se déplacent uniquement par des forces de steering ; le ballon est conduit par **arrive** vers
  le point devant les pieds du porteur (dribble), et frappé pour les passes et les tirs.

## Classes

| Classe | Hérite de | Rôle |
|---|---|---|
| `Vehicle` | — | repris de 16-Labyrinthe ; + **interpose** (Reynolds : entre les positions futures de deux véhicules) |
| `Ballon` | Vehicle | roule, frottement, rebonds, hauteur ; dribble = arrive devant le porteur |
| `Joueur` | Vehicle | poste, pilotage humain (vitesse désirée → force), tir (côté opposé au gardien), passe (vise la position future du partenaire), célébration (arrive au corner / seek du buteur), séparation + containment |
| `JoueurRegles` (Bleus) | Joueur | règles : porteur = seek du but + evade, tir / passe ; partenaire porteur = arrive au poste (+ evade pour se démarquer) ; adversaire porteur = pursue (1er), interpose devant le but (2e), marquage = interpose entre un attaquant et le but (autres) ; ballon libre = pursue du ballon |
| `JoueurNeurones` (Rouges) | Joueur | réseau 17 → 12 → 7 : les 5 premières sorties sont les **poids** de pursue (ballon), arrive (poste), seek (but), evade, interpose ; les 2 dernières décident tir / passe |
| `Gardien` | Joueur | arrive sur le segment but → ballon (interpose près de sa ligne), plonge (pursue) sur un tir, relance |
| `Tribune` | Vehicle | public qui saute après un but |
| `Particule` | Vehicle | reprise de 16 + confettis et mottes d'herbe |
| `Cerveau` | — | réseau en JS pur (même calcul que TensorFlow du prof) |
| `Equipe`, `Match`, `Entraineur` | — | conteneurs et algorithme génétique (non graphiques) |

Fichiers de fonctions : `stade.js` (pelouse, bandes, buts, pylônes), `dessinFootballeur.js` (bonhomme qui court),
`affichageCerveau.js` (réseau en direct), `cerveauChampion.js` (poids du champion).

## Profils par poste (`Equipe.PROFILS`, les mêmes dans les deux équipes)

Inspirés des meilleurs joueurs de chaque poste, notés de 0 à 100 et traduits en paramètres de steering :

| Poste | Profil | Points forts |
|---|---|---|
| Gardien | Le Mur | réflexes (vitesse, maxForce et portée de prise du gardien) |
| Défenseur | Le Roc | tacle et résistance |
| Ailier gauche | Le Dribbleur | agilité (maxForce), passe |
| Ailier droit | La Flèche | vitesse (maxSpeed) |
| Pivot | Le Buteur | puissance et précision de tir, résistance |

vitesse → maxSpeed ; agilité → maxForce (virages) ; tir → vitesse du ballon ; précision → écart d'angle des tirs ;
passe → écart d'angle des passes ; tacle × (1,6 − résistance du porteur) → chance de prendre le ballon.
La fiche du joueur contrôlé s'affiche en bas à gauche.

## Bonhomme qui court (`dessinFootballeur.js`)

Jambes articulées (cuisse, genou qui se plie au retour, tibia, chaussure), bras opposés aux jambes et coudes pliés,
buste penché selon la vitesse, rebond de foulée, cheveux, numéro dans le dos, gants pour le gardien, bras levés
pendant la célébration d'un but. La phase de la foulée avance avec la distance parcourue.

## Entraînement des Rouges (`entraineur.js`)

Population de 30 cerveaux ; chaque individu joue 4 matchs de 40 s contre les Bleus (en changeant de côté).
Fitness = 100 × buts marqués − 70 × buts encaissés + 60 × possession + 40 × temps dans le camp adverse + 4 × tirs.
Les Rouges ne peuvent tirer qu'à moins de 420 du but.
3 élites gardées, sélection par tournoi (5), mutation gaussienne (taux 0,1, écart 0,25), pas de croisement.

Ce que l'entraînement a appris (et qu'il a fallu corriger dans les règles du jeu) :
1. Premier champion : 91 buts à 35 en 10 matchs, mais grâce à des failles. Il pressait la relance du gardien
   (gardien bloqué 30 images après sa relance) ; le gardien qui tenait le ballon pouvait marquer contre son camp.
   Corrigé : recharge du gardien 12 images, ballon tenu vers le terrain, dégagement en hauteur, marquage des Bleus.
2. Deuxième champion : il tirait de n'importe où, depuis son propre camp (« kick and rush »). Corrigé : tir
   autorisé à moins de 420 du but, possession mieux payée.
3. Notation sur 2 matchs trop « chanceuse » : passée à 4 matchs par cerveau.
4. Avec les profils, le pivot « Le Buteur » fonçait dès l'engagement et entrait dans le but ballon au pied (gardien
   qui ne sortait jamais sur un porteur). Corrigé : le gardien sort sur un attaquant dans sa surface et lui prend le
   ballon au contact (25 % par image).

## Trois niveaux pour les Rouges (`cerveauChampion.js`, touche N au menu)

On garde le meilleur cerveau à la génération 5, à la génération 15 et à la fin (génération 33). Contrôle sur
10 matchs de 2 minutes contre les Bleus :

| Niveau | Victoires | Nuls | Défaites | Buts pour / contre |
|---|---|---|---|---|
| Débutant (gén. 5) | 1 | 8 | 1 | 1 / 1 |
| Confirmé (gén. 15) | 3 | 2 | 5 | 30 / 35 |
| Champion (gén. 33) | 7 | 1 | 2 | 60 / 25 |

On voit l'apprentissage : au début les Rouges ne savent presque rien faire, à la fin ils battent les règles.
Un 4e niveau « Ton cerveau » apparaît quand on garde son propre champion (touche 4, puis S).
Dans le jeu, la touche 4 lance l'entraînement en direct (accéléré, + / −) et S garde le champion pour jouer.

## Commandes

N : niveau des Rouges · 1 / 2 : jouer avec les Bleus / les Rouges · 3 : IA contre IA · 4 : entraînement · Flèches : courir · Maj : sprint ·
Espace : tirer (ou tacler sans le ballon) · X : passer · C : changer de joueur · V : caméra télé / derrière le joueur ·
P : pause · D : debug (postes, receveur, vecteurs) · M : menu.
