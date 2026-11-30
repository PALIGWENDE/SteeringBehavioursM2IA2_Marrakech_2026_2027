# 1-Specification

## Tâche 1
Ajouter un curseur pour avoir plusieurs vaisseaux (min = 1, max = 200, step = 1), un autre pour régler la vitesse
(entre 0 et 20, step = 0.01), un autre pour régler l'accélération max (entre 0 et 10). Ces curseurs sont dans une
zone en haut de l'écran, semi-transparente et cachable comme un accordéon.
La touche D fait on/off (toggle) du mode debug, et une checkbox permet aussi de l'activer ou le désactiver. La touche D
et la checkbox restent synchronisées. En debug on, on affiche les vecteurs vitesse en rouge ; en debug off, on ne les
affiche pas.

## Tâche 2
Animer un dégradé radial qui suit la souris, avec les couleurs de l'arc-en-ciel. Ajouter des curseurs pour régler les
divers paramètres.

## Tâche 3
Des cibles qui rebondissent. On peut régler le nombre de cibles avec un curseur ; par défaut, une seule cible.

## Scénarios (menu déroulant)
- **Scénario 1** : les vaisseaux suivent la souris.
- **Scénario 2** : les vaisseaux ne suivent plus la souris ; ils se déplacent aléatoirement (changement de direction
  toutes les 4 secondes), chacun de son côté (pas ensemble). Dès qu'un vaisseau voit une cible, **tous** foncent vers
  **cette même cible**. Quand une cible est touchée, elle **disparaît et réapparaît quelque part** (position au hasard) ;
  si c'était la cible commune, tous recommencent à errer jusqu'à voir une nouvelle cible.
- **Scénario 3** : « chaque vaisseau peut suivre sa cible ». Chaque vaisseau se déplace au hasard ; quand il voit une
  cible, elle devient **sa** cible et il la suit jusqu'à la toucher. La cible touchée réapparaît ailleurs.

## Fuite des cibles
« Je veux que les cibles puissent fuir. » Les cibles fuient (flee) les vaisseaux qui entrent dans leur distance de
panique ; elles deviennent jaunes pendant la fuite. Réglable dans le groupe « Cibles » : case « Les cibles fuient les
vaisseaux » (cochée par défaut), distance de panique, vitesse max des cibles, force de fuite. Actif dans tous les
scénarios.

## Musique
« Ajoute la musique si une cible est atteinte. » Une petite mélodie (arpège de 4 notes, qui change à chaque capture)
est jouée quand une cible est touchée (scénarios 2 et 3). Générée avec p5.sound, sans fichier audio. Case
« Musique quand une cible est atteinte » + curseur « Volume » dans le groupe « Cibles ». Le navigateur exige un premier
clic ou une touche pour autoriser le son.

## Règle
Mettre à jour HANDOFF.md après chaque opération.

---

## Suivi

| Tâche | État |
|---|---|
| 1 | ✅ fait |
| 2 | ✅ fait |
| 3 | ✅ fait |
| Scénario 1 | ✅ fait |
| Scénario 2 | ✅ fait |
| Scénario 3 | ✅ fait |
| Fuite des cibles | ✅ fait |
| Musique quand une cible est atteinte | ✅ fait |
