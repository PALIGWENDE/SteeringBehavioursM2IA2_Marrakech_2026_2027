// Une série de cours RÉELS (fichier CSV date,cours, données publiques journalières).
// Classe non graphique. Toutes les informations que voit un trader au jour t sont calculées
// à l'avance, et n'utilisent QUE des données connues au jour t (pas de regard vers le futur).
//
// Ce que voit le trader (tout entre 0 et 1) :
// - les nbVues derniers rendements journaliers ;
// - l'écart du cours à sa moyenne mobile 20 jours (court terme) ;
// - l'écart à sa moyenne mobile 200 jours (tendance longue) ;
// - le rendement des 60 derniers jours (momentum) ;
// - la volatilité des 20 derniers jours ;
// - (ajouté au moment de décider) sa position actuelle.
class SerieReelle {
  static NB_VUES = 5;

  constructor(nom, lignes) {
    this.nom = nom;
    this.dates = [];
    this.prix = [];
    lignes.forEach((ligne, i) => {
      if (i === 0 || ligne.trim() === '') {
        return;
      }
      let [date, cours] = ligne.split(',');
      this.dates.push(date);
      this.prix.push(parseFloat(cours));
    });
    this.rendements = this.prix.map((p, t) => (t === 0 ? 0 : p / this.prix[t - 1] - 1));
    this.calculerCaracteristiques();
  }

  calculerCaracteristiques() {
    let n = this.prix.length;
    let mm = (t, k) => {
      let s = 0;
      for (let i = t - k + 1; i <= t; i++) {
        s += this.prix[i];
      }
      return s / k;
    };
    this.caracteristiques = new Array(n).fill(null);
    // il faut 200 jours d'historique avant de pouvoir décider
    this.premierJour = 200;
    for (let t = this.premierJour; t < n; t++) {
      let c = [];
      for (let k = 0; k < SerieReelle.NB_VUES; k++) {
        c.push(0.5 + 0.5 * Math.tanh(this.rendements[t - k] * 50));
      }
      c.push(0.5 + 0.5 * Math.tanh((this.prix[t] / mm(t, 20) - 1) * 15));
      c.push(0.5 + 0.5 * Math.tanh((this.prix[t] / mm(t, 200) - 1) * 5));
      c.push(0.5 + 0.5 * Math.tanh((this.prix[t] / this.prix[t - 60] - 1) * 4));
      let v = 0;
      for (let i = t - 19; i <= t; i++) {
        v += this.rendements[i] * this.rendements[i];
      }
      c.push(Math.min(1, Math.sqrt(v / 20) * 30));
      this.caracteristiques[t] = c;
    }
  }

  static nbEntrees() {
    return SerieReelle.NB_VUES + 4 + 1;
  }

  static nomsEntrees() {
    let noms = [];
    for (let k = 0; k < SerieReelle.NB_VUES; k++) {
      noms.push(k === 0 ? 'r' : `r-${k}`);
    }
    return [...noms, 'mm20', 'mm200', 'mom60', 'vol', 'pos'];
  }

  // premier jour de bourse de l'année (ou -1)
  indexAnnee(annee) {
    let cle = String(annee);
    for (let t = 0; t < this.dates.length; t++) {
      if (this.dates[t].slice(0, 4) >= cle) {
        return t;
      }
    }
    return -1;
  }

  annee(t) {
    return int(this.dates[t].slice(0, 4));
  }
}
