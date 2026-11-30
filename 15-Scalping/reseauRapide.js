// Petit réseau de neurones en JavaScript pur, pour le LABORATOIRE (des millions de décisions).
// Même calcul que le NeuralNetwork TensorFlow.js du prof : couches denses, activation des
// couches cachées au choix, sortie sigmoïde, initialisation "glorot uniforme" (celle de
// tf.layers.dense), biais à 0, mutation gaussienne (taux, amplitude). Environ 100 fois plus
// rapide que TensorFlow pour de si petits réseaux. Classe non graphique.
class ReseauRapide {
  constructor(entrees, couches, activation = 'tanh', poids = null) {
    this.entrees = entrees;
    this.couches = couches.slice();
    this.activation = activation;
    let tailles = [entrees, ...couches, 1];
    if (poids) {
      this.poids = poids.map((c) => ({ w: Float64Array.from(c.w), b: Float64Array.from(c.b), entrees: c.entrees, sorties: c.sorties }));
    } else {
      this.poids = [];
      for (let k = 0; k < tailles.length - 1; k++) {
        let n = tailles[k];
        let m = tailles[k + 1];
        let limite = Math.sqrt(6 / (n + m));
        let w = new Float64Array(n * m);
        for (let i = 0; i < w.length; i++) {
          w[i] = (Math.random() * 2 - 1) * limite;
        }
        this.poids.push({ w: w, b: new Float64Array(m), entrees: n, sorties: m });
      }
    }
  }

  static fonction(nom) {
    return {
      sigmoid: (x) => 1 / (1 + Math.exp(-x)),
      relu: (x) => (x > 0 ? x : 0),
      tanh: (x) => Math.tanh(x),
    }[nom];
  }

  // sortie entre 0 et 1
  predire(x) {
    let courant = x;
    let f = ReseauRapide.fonction(this.activation);
    for (let c = 0; c < this.poids.length; c++) {
      let couche = this.poids[c];
      let derniere = c === this.poids.length - 1;
      let suivant = new Float64Array(couche.sorties);
      for (let j = 0; j < couche.sorties; j++) {
        let s = couche.b[j];
        for (let i = 0; i < couche.entrees; i++) {
          s += courant[i] * couche.w[i * couche.sorties + j];
        }
        suivant[j] = derniere ? 1 / (1 + Math.exp(-s)) : f(s);
      }
      courant = suivant;
    }
    return courant[0];
  }

  copie() {
    return new ReseauRapide(this.entrees, this.couches, this.activation, this.poids);
  }

  // mutation gaussienne (comme le prof) ; retourne le nombre de poids modifiés
  muter(taux, ecart) {
    let nb = 0;
    this.poids.forEach((couche) => {
      [couche.w, couche.b].forEach((tableau) => {
        for (let i = 0; i < tableau.length; i++) {
          if (Math.random() < taux) {
            tableau[i] += randomGaussian(0, ecart);
            nb++;
          }
        }
      });
    });
    return nb;
  }

  nbParametres() {
    return this.poids.reduce((s, c) => s + c.w.length + c.b.length, 0);
  }

  // format compatible avec lirePoids() du NeuralNetwork TensorFlow (sauvegarde)
  versJSON() {
    return this.poids.map((c) => ({ w: Array.from(c.w), b: Array.from(c.b), entrees: c.entrees, sorties: c.sorties }));
  }
}
