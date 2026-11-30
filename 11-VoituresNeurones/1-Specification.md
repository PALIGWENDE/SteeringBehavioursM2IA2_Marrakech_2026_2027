# 11-VoituresNeurones — Voitures pilotées par des réseaux de neurones

## Consigne

Ajouter à la course de voitures la partie **réseaux de neurones**, **comme le professeur**
(TensorFlow.js, algorithme génétique), en utilisant **toujours les steering behaviors**.
Recommandations de l'utilisateur (notes de cours, Daniel Shiffman) :

1. régler le **nombre de rayons** et la **distance de vue** (et l'angle de vue) ;
2. régler le **nombre de neurones de la couche cachée** et **changer la topologie** ;
3. un curseur de **circuits plus ou moins complexes**, et voir **pourquoi certains circuits marchent et d'autres non** ;
4. quand on a entraîné les meilleurs cerveaux, leur **donner le nom des joueurs pour les comparer** ;
5. **voir ce que font les voitures pour apprendre**.

## Ce qui vient du professeur

| Élément | Origine | Fichier |
|---|---|---|
| Réseau TensorFlow.js : `tf.sequential`, couches denses, `copy`, `mutate` gaussienne, `predict` dans `tf.tidy` | 9 et 9b `NeuralNetwork` | `neuralNetwork.js` (topologie réglable en plus) |
| Lancer de rayons | 9b `Ray.js` (Daniel Shiffman) | `ray.js` |
| Entrées : proximité du mur par rayon (1 = proche) + vitesse | 9b `Car.look` | `voitureNeurones.js` |
| Sorties virage + poussée → vitesse souhaitée → **steering** (souhaitée − vitesse, limitée) | 9b `Car.think` | `voitureNeurones.js` |
| Morts : mur, hors écran, immobile au départ, sur place, sens inverse, 1200 images sans checkpoint | 9b `Car` / `main.js` | `voitureNeurones.js` |
| Score +50 par checkpoint, +200 au tour ; fitness + bonus de proximité | 9b `Genetic.js` | `ga.js` |
| Sélection par tournoi de 5 (9b) ou roulette (9) ; pas de croisement | 9b / 9 | `ga.js` |
| Arrêt des mutations quand l'objectif (60 %) est atteint | 9b | `ga.js` |
| Nouveau circuit à chaque génération (option) | 9 | `sketch.js` |
| Circuits Perlin (9) et LEGO (9b) | 9 / 9b | `circuit.js` (copié de 8-CourseVoitures) |
| TensorFlow.js 4.20.0 sur CPU | 9b `index.html` | `libraries/tf.min.js` (local) |

La version de référence du prof (`REPO_BRUNO_VASSELLE`, commit `a1b2c25`) a inspiré : noms des cerveaux,
sauvegarde JSON, circuits « tueurs » gardés, inspection du cerveau. Lue sans modifier le dossier du prof.

## Fonctionnalités

- **Capteurs** : nombre de rayons (1–15), angle de vue (10–360°), distance de vue (30–400 px), entrée vitesse.
- **Topologie** : 0 à 4 couches cachées, 1 à 40 neurones par couche, activation sigmoïde / ReLU / tanh
  (sortie toujours en sigmoïde comme le prof). Le panneau affiche la topologie et le nombre de paramètres.
- **Génétique** : taille de population, sélection, taux et amplitude de mutation, objectif.
- **Circuits** : type, complexité, largeur, nouveau circuit à chaque génération. Chaque circuit a une **graine**
  pour être rejoué. **Circuits gardés** (manuellement, ou automatiquement s'ils restent ratés : 0 % après 10
  générations, ou 0 % quand on change de circuit à chaque génération) avec leurs **zones de crash**, leurs
  causes de mort et leurs **mesures** : longueur, **virage le plus serré** (rayon de courbure), nombre de
  virages plus serrés que la largeur de piste.
- **Cerveaux nommés** : « Nommer et garder le meilleur » (meilleur cerveau depuis le début), menus Joueur 1 /
  Joueur 2, **duel** sur le circuit courant (1 à 5 tours, poids figés), classement, export / import JSON.
  Les cerveaux sont gardés dans le navigateur (localStorage).
- **Voir l'apprentissage** :
  - **trajets** de la voiture allée le plus loin dans les 12 dernières générations (rouge → vert) ;
  - **bilan** de chaque fin de génération (bannière + panneau) : % du tour, % d'arrivées, causes des morts,
    nombre de parents, parent favori, poids mutés en moyenne ;
  - **clic sur une voiture** : son cerveau en direct (activations, poids), une barre par rayon, sa décision
    (virage / poussée), sa famille (parent, génération, poids mutés) ;
  - **courbes** par génération : meilleur % du tour (jaune) et % d'arrivées (vert) ;
  - **pause (P)** et **un pas (S)**.

## Contrôles

`P` pause · `S` un pas · `N` nouveau circuit · `R` nouvelle population · `D` debug · clic = observer une voiture.

## Vérification (simulation headless, LEGO complexité 10, graine 1234, 50 voitures, réglages du prof)

| Génération | Meilleure voiture (checkpoints / 188) | Arrivées |
|---|---|---|
| 0 – 16 | 7 à 12 | 0 % |
| 17 – 19 | 20, 79, 97 | 0 % |
| 20 | 189 (tour complet) | 8 % |
| 21 – 23 | tour complet | 20 %, 44 %, 68 % |
| 24 et après | tour complet | 96 – 100 % (objectif atteint, plus de mutation) |

- Environ 4–5 ms par pas de simulation pour 50 voitures (sans dessin).
- Cerveau sauvegardé puis rechargé : sorties identiques (0,48656 / 0,47455).
- Duel Alice contre Bob, 2 tours : les deux arrivent (59,4 s simulées).
- Pas de fuite de mémoire TensorFlow (200 tenseurs au départ, 204 à la fin = la copie du meilleur cerveau).
- Captures : début d'entraînement (génération 6) et génération 19 (trajets verts, fiche, bannière) ; 0 erreur.
