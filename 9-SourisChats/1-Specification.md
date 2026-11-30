# 1-Specification — 9-SourisChats

## Consigne
« Une implémentation avec des souris et des chats : les chats veulent manger les souris et elles fuient, mais on
doit avoir des groupes de souris qui utilisent l'algorithme actuel (alignement, etc.). »

## Algorithmes (article de Craig Reynolds, GDC 1999) — `vehicle.js`
- **Voisinage** : à moins d'un rayon (cercle) et, si l'angle de vue < 360°, dans un arc devant soi.
- **Alignement** : vitesse désirée = vitesse moyenne des voisins ; force = désirée − vitesse.
- **Cohésion** : seek du barycentre des voisins.
- **Séparation** : somme des écarts normalisés pondérés par 1/distance.
- **Pursuit / Evasion** : seek / flee de la position future (pos + vel × T, T = distance × c).
- **Wander**, **boundaries** (containment).

## Classes
- `souris.js` : `Souris` ← `Vehicle`. Séparation avec toutes les souris proches ; alignement + cohésion avec les
  voisines de son groupe ; wander léger ; **evade** des chats à moins de la distance de panique (vitesse 2,2 → 4) ;
  boundaries. Collier de la couleur du groupe, « ! » quand elle a peur.
- `chat.js` : `Chat` ← `Vehicle`. Rôde (wander, vitesse 1,5) ; voit les souris dans un arc de 160° / 220 px ;
  **pursue** la plus proche (vitesse 4,6, mais maxForce 0,12 < 0,25 des souris : elles peuvent faire un crochet) ;
  la mange au contact puis sieste 2 s ; séparation entre chats.
- `sketch.js` : groupes, naissances (une souris / 3 s dans le groupe le moins nombreux), panneau, infos.

## Réglages (panneau)
Groupes (3), souris par groupe (12), chats (2), naissances ; voisinage cercle / arc, rayon (70), angle (270°),
poids séparation (1,5) / alignement (1) / cohésion (1) ; poids fuite (3), distance de panique (110), vitesse de
chasse des chats (4,6) ; debug (D), design ; R = recommencer.

## Vérifié (simulation 60 s)
Polarisation de chaque groupe 0,1 → 0,85–1 ; ~7 voisines par souris ; jusqu'à 12 souris en fuite en même temps ;
4 poursuites, 3 souris mangées ; population maintenue par les naissances ; 0 erreur. Capture debug OK.
