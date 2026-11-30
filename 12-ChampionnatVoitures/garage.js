// Le garage : les cerveaux NOMMÉS (les meilleurs réseaux entraînés), pour pouvoir les
// comparer en duel. Classe non graphique. Les cerveaux sont gardés dans le navigateur
// (localStorage) et peuvent être exportés / importés en fichier JSON.
// Un cerveau sauvegardé contient : nom, capteurs, topologie, activation, poids, et le
// contexte de son entraînement (circuit, génération, taux de réussite).
class Garage {
  constructor() {
    this.cle = 'voituresNeurones.cerveaux';
    this.cerveaux = {};
    try {
      let texte = localStorage.getItem(this.cle);
      if (texte) {
        this.cerveaux = JSON.parse(texte);
      }
    } catch (erreur) {
      this.cerveaux = {};
    }
  }

  enregistrer() {
    try {
      localStorage.setItem(this.cle, JSON.stringify(this.cerveaux));
    } catch (erreur) {
      // stockage indisponible (navigation privée) : les cerveaux restent en mémoire
    }
  }

  noms() {
    return Object.keys(this.cerveaux).sort();
  }

  // garde un cerveau (NeuralNetwork) sous un nom ; capteurs = ceux de la voiture ;
  // infos = contexte d'entraînement
  garder(nom, brain, capteurs, infos, pilotage = 'pedales') {
    this.cerveaux[nom] = {
      nom: nom,
      date: new Date().toLocaleString('fr-FR'),
      pilotage: pilotage,
      capteurs: { ...capteurs },
      couches: brain.hidden_layers.slice(),
      activation: brain.activation,
      parametres: brain.nbParametres(),
      poids: brain.lirePoids(),
      infos: infos,
    };
    this.enregistrer();
  }

  supprimer(nom) {
    delete this.cerveaux[nom];
    this.enregistrer();
  }

  // un NeuralNetwork neuf construit à partir du cerveau sauvegardé
  reseau(nom) {
    let c = this.cerveaux[nom];
    let entrees = c.capteurs.nbRayons + (c.capteurs.vitesse ? 1 : 0);
    return NeuralNetwork.depuisPoids(entrees, c.couches, c.activation, c.poids);
  }

  // description courte : "6 → 20 → 2 · sigmoïde · 182 paramètres"
  description(nom) {
    let c = this.cerveaux[nom];
    if (!c) {
      return '';
    }
    let entrees = c.capteurs.nbRayons + (c.capteurs.vitesse ? 1 : 0);
    let topologie = [entrees, ...c.couches, 2].join(' → ');
    return `${topologie} · ${c.activation} · ${c.parametres} paramètres · ${c.capteurs.nbRayons} rayons, ` +
      `${c.capteurs.angleVue}°, ${c.capteurs.distanceVue} px`;
  }

  exporter() {
    saveJSON({ cerveaux: this.cerveaux }, 'cerveaux-voitures.json');
  }

  // importe un fichier JSON choisi par l'utilisateur ; apres() est appelée à la fin
  importer(apres) {
    let champ = document.createElement('input');
    champ.type = 'file';
    champ.accept = '.json,application/json';
    champ.addEventListener('change', () => {
      let fichier = champ.files[0];
      if (!fichier) {
        return;
      }
      let lecteur = new FileReader();
      lecteur.onload = () => {
        try {
          let donnees = JSON.parse(lecteur.result);
          Object.values(donnees.cerveaux || {}).forEach((c) => {
            if (c.nom && c.poids && c.capteurs && c.couches) {
              this.cerveaux[c.nom] = c;
            }
          });
          this.enregistrer();
          apres(true);
        } catch (erreur) {
          apres(false);
        }
      };
      lecteur.readAsText(fichier);
    });
    champ.click();
  }
}
