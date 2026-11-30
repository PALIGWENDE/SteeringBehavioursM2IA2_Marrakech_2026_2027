# 1-Specification — 2-PursueEvade

## Tâche 1
Détection de la cible par l'attaquant. Quand l'attaquant détecte la cible, il lance un missile.
Le missile poursuit la cible (pursue) et la cible fuit (evade). Le poursuivi peut lancer un leurre.

### Mise en œuvre
- `vehicle.js` : `rayonDetection` + méthode `detecte(autre)`.
- `missile.js` : `Missile` ← `Vehicle`. Poursuit sa cible (`pursue`, puis `seek` quand il est tout près).
  Se laisse tromper par un leurre plus proche que sa cible. Durée de vie limitée.
- `leurre.js` : `Leurre` ← `Vehicle`. Lancé sur le côté de la cible, s'éloigne (`seek` d'un point), durée de vie limitée.
- `target.js` : la cible `evade()` l'attaquant et les missiles qui entrent dans son `rayonDetection` (TODO du sketch),
  lance un leurre quand un missile qui la vise s'approche (rechargement), réapparaît ailleurs si un missile la touche.
- `sketch.js` : détection + tir (rechargement), gestion des missiles et leurres, scores. Touche `L` = leurre manuel.

## Tâche 2
À chaque rapprochement de la cible, un son annonce la collision.

### Mise en œuvre
- `sonAlerte.js` : `SonAlerte` (non graphique), `p5.Oscillator`. Quand un missile qui vise la cible est à moins de
  300 px, des bips sont joués, de plus en plus rapides (600 ms → 70 ms) et aigus (600 Hz → 1500 Hz) à mesure qu'il
  approche. Un missile trompé par un leurre ne déclenche plus l'alerte.
- `sketch.js` : `distanceMissileLePlusProche()`, touche `S` = son activé/coupé, `userStartAudio()` au clic / à une touche.

## Modification : poursuite parfaite
« Utilise pursuePerfect plutôt. » L'attaquant et les missiles utilisent `pursuePerfect()` (loi des sinus) au lieu
de `pursue()`. Protection ajoutée dans `pursuePerfect()` : si la prédiction n'est pas valide (cible à l'arrêt, cible
plus rapide que le poursuiveur, triangle dégénéré), on fait un simple `seek` de la cible.

## Tâche 3 : évasion
Lorsque la cible voit qu'elle est détectée, elle peut s'échapper.

### Mise en œuvre
- `target.js` : `mettreAJourDetection(detectee)`, `enAlerte()`. Quand elle est détectée par l'attaquant, la cible
  passe en alerte : orange + « ! », sprint (`vitesseFuite` 6 au lieu de 3) et `evade(attaquant)` (poids 2).
  Elle reste en alerte 1,5 s après avoir perdu la détection ; si elle n'est pas redétectée pendant ce temps,
  c'est une **évasion réussie** (compteur à l'écran). Touchée par un missile → pas d'évasion.
- `sketch.js` : `pursuer.maxSpeed = 5` (au lieu de 10 par défaut), sinon la cible ne pourrait jamais s'échapper.

## Tâche 4 : explosion en pixels
Quand la cible est atteinte, elle explose en pixels.

### Mise en œuvre
- `pixel.js` : `Pixel` ← `Vehicle`. Petit carré (3 à 6 px, aligné sur une grille de 2 px) projeté avec une vitesse au
  hasard, ralenti par une force de freinage (`-vitesse × 0,04`), qui s'efface en 0,9 à 1,6 s.
- `sketch.js` : `creerExplosion(position)` crée 70 pixels (rose, orange, blanc, rouge) à l'endroit de l'impact,
  puis la cible réapparaît ailleurs. Tableau `eclats` (le nom `pixels` est réservé par p5).

## Tâche 5 : partie debug
« Il faut aussi une partie debug. » Touche **D** + case à cocher « Mode debug » (en haut à droite), synchronisées.
`Vehicle.debug` (statique, désactivé par défaut). Les dessins d'aide d'origine (point vert de `pursue`, flèches de
`pursuePerfect`, vecteurs vitesse, cercle de la cible) ne s'affichent plus qu'en debug. En debug on voit aussi :
cercle de détection de l'attaquant + trait rouge, temps d'alerte de la cible, trait missile → cible (violet si
leurre) + vie restante, destination des leurres, zone d'alerte sonore + distance du missile, panneau d'infos (FPS,
compteurs, vitesses, rechargements). Un clic sur la case ne déplace plus l'attaquant.

## Tâche 6 : se déplacer dans l'écran
« Je veux qu'ils se déplacent dans l'écran. »

### Mise en œuvre
- `vehicle.js` : `boundaries(d)` (Reynolds : containment, repris de 3-Arrival_correction et corrigé pour renvoyer la
  force) : à moins de `margeEcran` (50 px) d'un bord, la vitesse désirée est renvoyée vers l'intérieur.
  `contraindreDansEcran()` : sécurité qui bloque au bord (remplace `edges()` qui faisait réapparaître de l'autre côté).
- Poids de `boundaries` : attaquant ×3, cible ×4 (plus fort que sa fuite), missile ×2, leurre ×2.
  Destination des leurres et réapparition de la cible limitées à l'intérieur de l'écran.
- Debug : rectangle rouge en pointillés = limite de la marge.

## Tâche 7 : curseurs de réglage
« Je veux des curseurs pour pouvoir modifier le comportement des missiles, de l'avion et de la cible. »

### Mise en œuvre
- `panneauReglages.js` : copié de 7-Specification. Panneau à droite, semi-transparent, repliable (`style.css`).
- **Avion** : vitesse max, force max, rayon de détection, temps entre 2 tirs.
- **Missiles** : `Missile.reglages` (statique) : vitesse max, force max, durée de vie, distance de détection des
  leurres, distance où il fonce droit. `appliquerReglages()` met aussi à jour les missiles déjà en vol.
- **Cible** : vitesse normale, vitesse de fuite, force max, rayon de fuite, poids de l'évasion, durée d'alerte,
  temps entre 2 leurres.
- La case « Mode debug » est déplacée dans le panneau (groupe Affichage), toujours synchronisée avec la touche D.

## Tâche 8 : joli design
« Je veux un joli design. » Thème « radar de combat aérien » :
- fond bleu nuit (dégradé radial) + grille radar cyan + étoiles fixes, dessiné une fois dans un `p5.Graphics` ;
- `avion.js` : `Avion` ← `Vehicle` (silhouette de chasseur, halo rouge, flamme du réacteur qui scintille) ;
- cible : noyau lumineux cyan (orange en alerte) + anneau pulsant ; missiles avec halo et flamme ;
  leurres lumineux ; explosion aux couleurs de la cible ;
- carte HUD « PURSUIT · EVASION » (polices Google Orbitron + Inter) ; panneau en verre, curseurs cyan.

## Tâche 9 : scènes
« Fais des scènes : scène 1 avec design et scène 2 sans design. »
- `Vehicle.design` (statique) : `true` = scène 1, `false` = scène 2 (apparence d'origine : fond noir, triangle,
  cercle rose/orange, scores en texte, panneau simple via la classe CSS `sans-design`).
- Menu « Scène » en haut du panneau + touches `1` / `2`, synchronisés (`changerScene()`).
- Le comportement est identique dans les deux scènes, seule l'apparence change.

## Tâche 10 : scénario chasseurs et cachettes
« Un scénario où il y a plusieurs chasseurs ; les cibles peuvent se cacher derrière des blocs ; si elles sont
découvertes elles peuvent fuir ; les missiles s'écrasent sur les blocs où on peut se cacher. »

### Mise en œuvre
- Menu **Scénario** (indépendant de la Scène design / sans design) : 1 = un avion, une cible (d'origine) ;
  2 = chasseurs et cachettes. Curseurs : nombre de chasseurs (3), de cibles (3), de blocs (6). Clic = ajouter un bloc.
- `bloc.js` : `Bloc` ← `Vehicle` immobile (cercle pour les calculs, dessiné en bloc arrondi).
- `chasseur.js` : `Chasseur` ← `Avion`. Patrouille (`wander`), détecte une cible seulement si elle est dans son
  rayon ET visible (`ligneDeVueLibre` : aucun bloc ne coupe la ligne de vue), la poursuit (`pursuePerfect`) et tire.
  Contourne les blocs (`avoid`).
- `target.js` : `applyBehaviorsScenario2()` : non découverte → `hide` (point derrière le bloc le plus proche, à
  l'opposé du chasseur le plus proche, atteint avec `arrive`) ; découverte → sprint + `evade` ; évite les missiles,
  contourne les blocs, lance des leurres.
- `vehicle.js` : `wander`, `arrive`, `avoid`, `cachette`/`hide`, `ligneDeVueLibre`, `sortirDesBlocs`.
- Missiles : s'écrasent sur un bloc (petite explosion grise), compteur « Missiles écrasés sur un bloc ».

## Tâche 11 : escadrille en formation (scénario 3)
« Un scénario en utilisant arrive pour les chasseurs : lorsque les avions trouvent la cible, ils se mettent en
formation et commencent à pourchasser la cible et peuvent… » (fin du message coupée — tir supposé, à confirmer).

### Mise en œuvre
- `escadrille.js` : `Escadrille` (@conteneur). Patrouille (wander) → dès qu'un chasseur voit une cible il devient
  **leader** et la poursuit (`pursuePerfect`, vitesse × 0,7) ; les **ailiers** font `arrive()` vers leur place en V
  (calculée dans le repère du leader, cap lissé, place anticipée de 10 images, vitesse × 1,3, force × 2).
  Tous tirent si la cible est dans leur rayon. Cible perdue 2 s → dispersion.
- `chasseur.js` : `vitesseBase`, `forceBase`. `sketch.js` : `creerScenario3()`, `mettreAJourScenario3()`,
  `recreerScenarioCourant()`. Pas de blocs dans ce scénario. Debug : places de la formation + étiquette LEADER.

## Tâche 12 : partie Serpent
« Un scénario dans une autre partie : si on bascule l'écran, on n'a plus des avions mais un serpent, et il y aura
plusieurs scénarios ; les anneaux se suivent avec arrival et suivent la direction de la souris, chaque… »
(fin du message coupée — autres scénarios du serpent à préciser).

### Mise en œuvre
- Menu **Partie** (Avions / Serpent) en haut du panneau + touche `P`.
- `snake.js` : `Snake` ← `Vehicle` (repris de 3-Arrival) : la tête fait `arrive(souris)`, chaque anneau fait
  `arrive(anneauPrécédent, 1,5 × espacement, espacement)`. Néon en scène 1, simple en scène 2.
- `vehicle.js` : `arrive(cible, rayon, distanceArret)` (nouveau 3e paramètre, comme `d` dans 3-Arrival).
- Curseurs : nombre d'anneaux, espacement, vitesse de la tête. HUD « SERPENT · ARRIVAL ».

## Tâche 13 : forme du serpent + vitesse des anneaux
« Quand un anneau arrive derrière, il doit pouvoir s'arrêter pour garder la forme du serpent et pas s'empiler les uns
sur les autres ; les anneaux doivent pouvoir suivre la souris plus vite, avec un curseur. »

### Mise en œuvre (`snake.js`)
- Arrivé à `espacement` derrière le précédent, l'anneau **freine jusqu'à l'arrêt** (force = −vitesse) au lieu de reculer.
- Zone de freinage = `espacement + vitesseAnneaux` (un anneau rapide freine plus tôt et ne dépasse pas sa place).
- **Séparation** (Reynolds) entre anneaux non voisins : le corps ne se replie pas sur lui-même.
- Contrainte de sécurité `garderEspacementMinimum()` : jamais plus près que 0,9 × espacement du précédent.
- Curseur **« Vitesse des anneaux »** (2 à 30, défaut 10) → `appliquerVitesseAnneaux()` (maxSpeed, maxForce = 0,15 × v),
  indépendant de « Vitesse de la tête ».

## Tâche 14 : serpent plus dynamique
« Je veux que le serpent suive la souris plus dynamiquement. »
- Nouveaux réglages par défaut de la tête : vitesse 10 (avant 6), force 1,2 (avant 0,4), zone de freinage 50 px
  (avant 100) ; anneaux à 20 (avant 10).
- Nouveaux curseurs : « Réactivité de la tête » (force max) et « Zone de freinage (px) » ; « Vitesse de la tête »
  monte maintenant jusqu'à 25. Les réglages sont conservés quand on change le nombre d'anneaux.
- Mesures : retard de la tête sur une souris rapide 148 → 41 px ; rejoindre un saut de 400 px 95 → 45 images ;
  forme conservée (0 chevauchement, anneaux immobiles à l'arrêt).

## Tâche 15 : serpent encore plus rapide
« C'est encore lent, je veux qu'il suive plus rapidement la souris. »
- Défauts : tête vitesse 25, réactivité 5, zone de freinage 25 px ; anneaux 45. Curseurs élargis (tête jusqu'à 40,
  réactivité jusqu'à 10, anneaux jusqu'à 60).
- Mesures : retard sur souris rapide 41 → 0 px ; saut de 400 px rejoint en 18 images (0,3 s) au lieu de 45 ;
  stable à l'arrêt.
- Limite connue : si la souris traverse le serpent, la tête (qui colle à la souris) traverse brièvement le corps.
  Une séparation plus forte (poids 4 à 8) réduit ce chevauchement mais fait vibrer les anneaux à l'arrêt → non retenue.

## Tâche 16 : un vrai serpent
« Je veux que le serpent ait les mêmes caractéristiques qu'un vrai serpent. »

### Mise en œuvre (`snake.js`)
- **Ondulation latérale** : le point visé par la tête oscille de part et d'autre de la souris, perpendiculairement à
  la direction dans laquelle la souris avance (mouvement de la souris lissé). Ampleur proportionnelle à la vitesse
  de la souris → souris immobile = la tête se pose sur elle. Curseurs « Ondulation (ampleur) » et « (fréquence) ».
- **Le corps suit le chemin de la tête** : la tête laisse une trace ; l'anneau k fait `arrive()` vers le point de la
  trace situé à (k + 1) × espacement derrière la tête (mesuré le long du chemin). La vague se conserve sur tout le
  corps et le serpent garde sa forme ondulée à l'arrêt.
- **Dessin** : corps continu qui s'affine (cou plus fin que la tête), losanges sombres sur le dos, tête triangulaire
  arrondie avec motif en V, yeux jaunes à pupille fendue, langue fourchue qui sort toutes les 1,4 s.
- Séparation entre anneaux désactivée (inutile avec la trace, et source d'oscillation) ; garde-fou d'espacement
  minimum à 0,3 × espacement.
- Mesures : déplacement de la souris en ligne droite → tête ±20 px (ampleur 0,5) / ±40 px (ampleur 1), corps
  ondulé jusqu'à 20 / 40 px ; à l'arrêt tête sur la souris et tous les anneaux immobiles (aussi après un demi-tour).

## Tâche 17 : le serpent comme dans les jeux
« Je veux qu'il ait les mêmes caractéristiques que dans les jeux. »

### Mise en œuvre
- Menu **Scénario serpent** : 1 = suit la souris ; 2 = **jeu**.
- `nourriture.js` : `Nourriture` ← `Vehicle` immobile (boule lumineuse qui pulse).
- Jeu : départ avec 5 anneaux et 1 s d'invincibilité ; la tête (toujours guidée par la souris) mange la nourriture →
  +1 point, +1 anneau (`Snake.ajouterAnneau()`, `recalculerRayons()`), éclats, son, nouvelle nourriture ailleurs ;
  la tête touche son corps (anneaux à partir du 7e, `toucheSonCorps()`) → **partie terminée** : le serpent explose,
  écran score / record, Espace ou clic pour rejouer. Record conservé.
- Pas de mort contre les murs (contrôle à la souris + panneau à droite) — à ajouter si souhaité.

## Tâche 18 : texte MARRAKECH EMSI
« En te basant sur les anneaux et l'article de Craig Reynolds, utilise pour le serpent les caractéristiques simples ;
des petits points écrivent Marrakech EMSI ; quand le serpent passe, les points se déplacent, et après son passage ils
reforment Marrakech EMSI de façon dynamique. »

### Mise en œuvre
- Scénario serpent **3 - Texte MARRAKECH EMSI**. Serpent en mode **simple** (`Snake.modeSimple`,
  `applyBehaviorsSimple()`) : tête `arrive(souris)`, chaque anneau `arrive(anneauPrécédent, …, espacement)` — comme
  3-Arrival, sans ondulation ni trace.
- `pointTexte.js` : `PointTexte` ← `Vehicle` : `arrive(place)` + `fuir()` (flee de Reynolds) des parties du serpent à
  moins de « Rayon de fuite du texte » (curseur, défaut 50 px) ; couleur cyan → orange selon l'écart à sa place.
- Points obtenus avec `police.textToPoints()` (police Inconsolata copiée de 3-Arrival dans `assets/`, chargée dans
  `preload()`), texte centré dans la zone à gauche du panneau, recalculé si la fenêtre change de taille.
- Mesures : 860 points ; formés en ~5 s ; jusqu'à 494 points déplacés au passage du serpent ; texte reformé 2 s après.

## Tâche 19 : arène (serpents ennemis, obstacles à effets, escouade de cafards)
« Des serpents ennemis dans un autre scénario ; on se nourrit chacun de son côté ; si on se rencontre et que j'ai plus
été nourri, je peux avaler l'autre. Des obstacles avec des effets spéciaux et des sons. Une armée de cafards qui se
déplace avec arrival et nous attaque ; s'ils tirent sur nous, on perd des anneaux. » (Cafards inspirés du 3-Arrival
du professeur : chef + soldats en formation 4×4, leader following.)

### Mise en œuvre (scénario serpent 4 - Arène)
- `serpentEnnemi.js` : `SerpentEnnemi` ← `Snake`. IA : fuit un serpent plus long (flee), chasse un plus court (seek),
  sinon `arrive` vers la nourriture la plus proche (ou `wander`) ; `avoid` obstacles ; anneaux sur la trace.
- `cafardChef.js` : `CafardChef` ← `Vehicle` (wander, fuit la tête du joueur, s'arrête toutes les 5–10 s et ordonne
  le tir ; zone d'exclusion devant lui). `cafardSoldat.js` : `CafardSoldat` ← `Vehicle` (`arrive` vers sa place en
  4×4 derrière le chef, s'écarte de la zone devant le chef, séparation, fuit la tête du joueur).
  `crachatCafard.js` : `CrachatCafard` ← `Vehicle` (seek d'un anneau du joueur, 1,5 s).
  `escouadeCafards.js` : `EscouadeCafards` (@conteneur : formation, ordres de tir, promotion d'un soldat en chef,
  retour des cafards mangés au bout de 5 s).
- `snake.js` : `suivreTrace()`, `palette`, `longueur()`, `ajouterAnneaux()`, `perdreAnneau(index)`, `parties()`.
- `bloc.js` : effets spéciaux (liseré qui pulse, onde de choc + halo rouge à l'impact). `sonAlerte.js` :
  `jouerSequence()` (petites mélodies).
- Règles : chaque serpent mange la nourriture (+1 anneau) ; quand deux serpents se touchent, **le plus long avale
  l'autre** et gagne la moitié de ses anneaux (égalité : rien) ; un ennemi avalé est remplacé 4 s plus tard ;
  le joueur mange les cafards (+1) ; un crachat qui touche un anneau le retire (la tête : −2) ; percuter un obstacle :
  −1 anneau, étincelles, onde de choc, écran qui tremble, son ; moins de 3 anneaux ou avalé → partie terminée
  (Espace / clic pour rejouer). 3 s d'invincibilité au départ. Curseurs : ennemis (3), obstacles (5), cafards (16).
- Équilibrage : ennemis de 4 à 14 anneaux au départ → joueur avalé 4 fois en 30 s ; ramenés à 3–10 + invincibilité.
- Vérifié (simulation 30 s, joueur automatique qui va vers la nourriture) : 13 avalements (6 par le joueur, 0 du
  joueur), 36 crachats, 33 anneaux perdus, 14 cafards mangés, ennemis en états mange / chasse / fuit, 0 erreur.

## Tâche 20 : optimisation du rendu (shaders)
« Optimise le rendu graphique, utilise les shaders pour certains effets pour que ce soit plus rapide. »

### Mise en œuvre
- `coucheLumieres.js` : `CoucheLumieres` ← `Vehicle` (immobile). Tous les halos de l'image sont calculés par UN
  shader (jusqu'à 128 lumières, couche WEBGL à demi-résolution, ajoutée en `blendMode(ADD)`), au lieu des
  `shadowBlur` du Canvas 2D recalculés forme par forme.
- `Vehicle.lueur(flou, couleur, x, y)` : remplace les 11 `shadowBlur` (avion, cible, missile, leurre, bloc,
  nourriture, serpent corps + tête, cafards, crachats). En mode shader le corps du serpent n'a qu'un halo tous les
  3 anneaux.
- `fondShader.js` : `FondShader` ← `Vehicle` : fond calculé par la carte graphique (dégradé, grille, **balayage
  radar animé**, étoiles qui scintillent) au lieu de l'image fixe.
- `pixelDensity(1)` : sur écran haute résolution, 4 fois moins de pixels à dessiner.
- `PointTexte.dessinerTous()` : les points du texte à leur place sont dessinés en un seul chemin / un seul
  remplissage.
- Case **« Effets par shader (rapide) »** (Affichage) pour revenir à l'ancien rendu ; si WEBGL est indisponible,
  retour automatique à shadowBlur / image fixe. En debug (partie serpent) : compteur d'images/s + mode de rendu.
- Couches recréées automatiquement si la fenêtre change de taille (bug trouvé : halos décalés de ×1,13 après un
  redimensionnement).
- Mesures (navigateur de test SANS carte graphique, GPU simulé par le processeur : peu représentatif) : fond shader
  1 ms, 60 halos 11 ms, pas de fuite sur plusieurs lots. Le gain réel est à vérifier sur une vraie machine avec le
  compteur d'images/s.

## Tâche 22 : alignement et cohésion (scénarios avions 4 et 5)
« Un avion distrait quitte le groupe puis le rejoint ; s'aligner = vitesse désirée = vitesse moyenne des voisins ;
voisins détectés dans un cercle ou un arc de cercle ; cohésion = se rapprocher du barycentre ; utilise les
algorithmes de l'article ; un scénario avion par implémentation. »

### Mise en œuvre
- `vehicle.js` : `voisins(liste, rayon, angleVue)` (cercle si 360°, sinon arc centré sur la direction),
  `align(voisins)` (vitesse moyenne des voisins à maxSpeed − vitesse, limitée), `cohesion(voisins)` (seek du
  barycentre), `separation(voisins, distance)` (poids 1/distance), `dessinerVoisinage()` (debug).
- `avionGroupe.js` : `AvionGroupe` ← `Avion` : somme pondérée alignement + cohésion + séparation, boundaries ;
  `distraire(duree)` : seek d'un point à 45° de sa route pendant 1,5 s (toutes les 8 s, un avion au hasard).
- Scénario **4 - Alignement** (poids cohésion 0) et **5 - Cohésion** (poids cohésion 1). Panneau « Groupe » :
  nombre d'avions, voisinage cercle / arc, rayon (180), angle (270°), poids alignement / cohésion / séparation,
  distractions on/off. Debug : arcs / cercles de voisinage, traits vers les voisins, avion distrait en rouge.
- Mesures (30 s) : polarisation 0,1–0,5 → ~1 dans les deux scénarios ; avion distrait : en alignement seul il
  reprend la direction mais l'écart au groupe ne se referme pas (s'agrandit 2 fois sur 3) ; avec cohésion il revient
  (115 → 82 px, 107 → 76 px ; 1 cas faussé par un groupe scindé). Réglage trouvé en test : une distraction de 2,5 s
  à 90° emmenait l'avion hors du voisinage (400–500 px) et la cohésion ne pouvait plus le ramener.

## Suivi

| Tâche | État |
|---|---|
| 1 | ✅ fait |
| 2 | ✅ fait |
| pursuePerfect | ✅ fait |
| 3 : évasion | ✅ fait |
| 4 : explosion en pixels | ✅ fait |
| 5 : debug | ✅ fait |
| 6 : rester dans l'écran | ✅ fait |
| 7 : curseurs | ✅ fait |
| 8 : joli design | ✅ fait |
| 9 : scène 1 avec / scène 2 sans design | ✅ fait |
| 10 : chasseurs et cachettes | ✅ fait |
| 11 : escadrille en formation | ✅ fait (fin de consigne à confirmer) |
| 12 : partie Serpent (suit la souris) | ✅ fait — autres scénarios serpent à préciser |
| 13 : forme du serpent + vitesse des anneaux | ✅ fait |
| 14 : serpent plus dynamique | ✅ fait |
| 15 : serpent encore plus rapide | ✅ fait |
| 16 : un vrai serpent | ✅ fait |
| 17 : serpent comme dans les jeux | ✅ fait |
| 18 : texte MARRAKECH EMSI | ✅ fait |
| 19 : arène (serpents ennemis, obstacles, cafards) | ✅ fait |
| 20 : optimisation du rendu (shaders) | ✅ fait (gain réel à mesurer sur la machine de l'utilisateur) |
| 22 : alignement et cohésion (scénarios 4 et 5) | ✅ fait |
