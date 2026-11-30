// Réseau de neurones des Rouges (classe non graphique). Même calcul que le NeuralNetwork
// TensorFlow.js du prof (couche dense, initialisation « glorot uniforme », biais à 0, sortie
// sigmoïde) et même mutation gaussienne que dans son algorithme génétique ; écrit en
// JavaScript pur (comme ReseauRapide de 14-TradingReel) parce qu'il tourne 8 fois par image
// et des millions de fois pendant l'entraînement. Couche cachée : tanh.
class Cerveau {
  constructor(entrees, cachees, sorties, poids = null) {
    this.tailles = [entrees, cachees, sorties];
    if (poids) {
      this.couches = poids.map((c) => ({ w: Float64Array.from(c.w), b: Float64Array.from(c.b), n: c.n, m: c.m }));
    } else {
      this.couches = [];
      for (let k = 0; k < 2; k++) {
        let n = this.tailles[k];
        let m = this.tailles[k + 1];
        let limite = Math.sqrt(6 / (n + m));
        let w = new Float64Array(n * m);
        for (let i = 0; i < w.length; i++) {
          w[i] = (Math.random() * 2 - 1) * limite;
        }
        this.couches.push({ w, b: new Float64Array(m), n, m });
      }
    }
    // dernières activations (pour l'affichage des neurones en direct)
    this.activations = [new Float64Array(entrees), new Float64Array(cachees), new Float64Array(sorties)];
  }

  // sorties entre 0 et 1
  predire(entrees) {
    let courant = entrees;
    this.activations[0].set(entrees);
    for (let c = 0; c < 2; c++) {
      let couche = this.couches[c];
      let suivant = this.activations[c + 1];
      for (let j = 0; j < couche.m; j++) {
        let s = couche.b[j];
        for (let i = 0; i < couche.n; i++) {
          s += courant[i] * couche.w[i * couche.m + j];
        }
        suivant[j] = c === 0 ? Math.tanh(s) : 1 / (1 + Math.exp(-s));
      }
      courant = suivant;
    }
    return courant;
  }

  copie() {
    return new Cerveau(this.tailles[0], this.tailles[1], this.tailles[2], this.couches);
  }

  // mutation gaussienne (comme le prof) : chaque poids a « taux » chances de bouger
  muter(taux, ecart) {
    this.couches.forEach((couche) => {
      [couche.w, couche.b].forEach((tableau) => {
        for (let i = 0; i < tableau.length; i++) {
          if (Math.random() < taux) {
            tableau[i] += randomGaussian(0, ecart);
          }
        }
      });
    });
  }

  versJSON() {
    return { tailles: this.tailles, couches: this.couches.map((c) => ({ w: Array.from(c.w), b: Array.from(c.b), n: c.n, m: c.m })) };
  }

  static depuisJSON(json) {
    return new Cerveau(json.tailles[0], json.tailles[1], json.tailles[2], json.couches);
  }
}
