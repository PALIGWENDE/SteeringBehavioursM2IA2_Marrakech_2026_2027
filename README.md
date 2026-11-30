# Projet personnel : 3 jeux avec les steering behaviors (p5.js)

- Jouer en ligne : https://paligwende.github.io/SteeringBehavioursM2IA2_Marrakech_2026_2027/
- Dépôt GitHub : https://github.com/PALIGWENDE/SteeringBehavioursM2IA2_Marrakech_2026_2027
- Vidéos : Le Casse https://youtu.be/eEPRhYnDsR0 · Foot https://youtu.be/bwuEdnYsC-A · Chasse aérienne https://youtu.be/_DjCT_oR3JE

La page d'accueil est une galerie. Les 3 jeux sont dans l'onglet « Projet personnel ».

## Pourquoi trois jeux

J'ai fait 3 jeux parce que je voulais exploiter chaque élément vu en cours de façon spécifique :

- Le Casse : poursuite et fuite dans un labyrinthe (pursue, evade, arrive, wander, avoid, flocking).
- Le Foot : les steering behaviors combinés avec un réseau de neurones entraîné par algorithme génétique.
- La Chasse aérienne : pursue / evade en 3D, avec des ennemis plus intelligents à chaque niveau.

Tout ce qui bouge est une sous-classe de Vehicle et se déplace avec des forces, même le joueur.
J'ai réutilisé les classes Souris, Chat, Poisson, Requin, Missile, Leurre, Obstacle et Target.

## À regarder en priorité

Le jeu de foot.

## Ce dont je suis le plus fier : le Foot

Le jeu de foot se base sur un réseau de neurones. Selon la situation, il choisit l'action la plus adaptée en donnant
plus de poids à un comportement qu'à un autre : pursue (aller au ballon), arrive (revenir à son poste), seek (aller
au but), evade (éviter un adversaire), interpose (se placer entre le ballon et son but). Il décide aussi de tirer ou
de passer. L'autre équipe joue avec des règles écrites à la main.

Le réseau est entraîné avec l'algorithme génétique vu en cours.

## Ce qui m'a pris le plus de temps

C'est le jeu de foot. Il fallait entraîner les Rouges : chaque cerveau jouait 4 matchs contre les Bleus, et
seuls les meilleurs étaient gardés et mutés, génération après génération (30 cerveaux, 40 générations).
Personne ne dit au réseau ce que doit faire chacune de ses sorties : il l'apprend tout seul, grâce à la note
de ses matchs (buts, possession du ballon…).

Le plus difficile : l'entraînement trouvait des failles dans mes règles. Par exemple, un joueur entrait dans
le but avec le ballon parce que le gardien ne sortait jamais. À chaque faille, il fallait corriger les règles
et tout réentraîner.

## Assistant IA utilisé

Claude (Claude Code, modèle Claude Opus 5.5).

p5.js 1.7 (WEBGL pour la 3D), sans dépendance : chaque jeu s'ouvre directement dans le navigateur.
