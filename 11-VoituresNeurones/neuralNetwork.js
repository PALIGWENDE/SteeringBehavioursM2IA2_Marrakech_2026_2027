// Le "cerveau" d'une voiture : un réseau de neurones TensorFlow.js.
// Repris du professeur (9 et 9b : NeuralNetwork.js) : même création de modèle
// tf.sequential + couches denses, mêmes copy(), mutate() gaussienne, predict() dans
// tf.tidy(), dispose(). Seule différence : la TOPOLOGIE est réglable (plusieurs couches
// cachées, nombre de neurones par couche, activation) au lieu d'une seule couche cachée.
// La couche de sortie reste en sigmoïde comme chez le prof (sorties entre 0 et 1).
class NeuralNetwork {
  // entrees : nombre d'entrées ; couches : tableau, ex. [20] ou [12, 8] ; sorties : 2
  constructor(entrees, couches, sorties, activation = 'sigmoid', modele = null) {
    this.input_nodes = entrees;
    this.hidden_layers = couches.slice();
    this.output_nodes = sorties;
    this.activation = activation;
    this.model = modele !== null ? modele : this.createModel();
  }

  createModel() {
    const model = tf.sequential();
    // couches cachées (chez le prof : une seule, en sigmoïde)
    this.hidden_layers.forEach((neurones, i) => {
      let couche = { units: neurones, activation: this.activation };
      if (i === 0) {
        couche.inputShape = [this.input_nodes];
      }
      model.add(tf.layers.dense(couche));
    });
    // couche de sortie : sigmoïde, sorties entre 0 et 1
    let sortie = { units: this.output_nodes, activation: 'sigmoid' };
    if (this.hidden_layers.length === 0) {
      sortie.inputShape = [this.input_nodes];
    }
    model.add(tf.layers.dense(sortie));
    return model;
  }

  dispose() {
    this.model.dispose();
  }

  // prédiction synchrone et nettoyée (tf.tidy), comme le prof
  predict(inputs) {
    return tf.tidy(() => {
      const xs = tf.tensor2d([inputs]);
      const ys = this.model.predict(xs);
      return ys.dataSync();
    });
  }

  copy() {
    return tf.tidy(() => {
      const modelCopy = this.createModel();
      const weights = this.model.getWeights();
      const weightCopies = [];
      for (let i = 0; i < weights.length; i++) {
        weightCopies[i] = weights[i].clone();
      }
      modelCopy.setWeights(weightCopies);
      return new NeuralNetwork(this.input_nodes, this.hidden_layers, this.output_nodes, this.activation, modelCopy);
    });
  }

  // mutation gaussienne : chaque poids a une probabilité "rate" de recevoir un bruit
  // gaussien d'écart-type "ecart" (prof : 1 en version 9, 0,1 en version 9b)
  // Retourne le nombre de poids modifiés (pour montrer l'apprentissage).
  mutate(rate, ecart) {
    let nbMutes = 0;
    tf.tidy(() => {
      const weights = this.model.getWeights();
      const mutatedWeights = [];
      for (let i = 0; i < weights.length; i++) {
        let tensor = weights[i];
        let shape = weights[i].shape;
        let values = tensor.dataSync().slice();
        for (let j = 0; j < values.length; j++) {
          if (random(1) < rate) {
            values[j] = values[j] + randomGaussian(0, ecart);
            nbMutes++;
          }
        }
        mutatedWeights[i] = tf.tensor(values, shape);
      }
      this.model.setWeights(mutatedWeights);
    });
    return nbMutes;
  }

  // nombre total de poids et de biais
  nbParametres() {
    return this.model.countParams();
  }

  // poids et biais en tableaux JavaScript, couche par couche : [{ w, b, entrees, sorties }]
  // (sert au dessin du réseau et à la sauvegarde)
  lirePoids() {
    let tenseurs = this.model.getWeights();
    let couches = [];
    for (let i = 0; i < tenseurs.length; i += 2) {
      let forme = tenseurs[i].shape;
      couches.push({
        w: Array.from(tenseurs[i].dataSync()),
        b: Array.from(tenseurs[i + 1].dataSync()),
        entrees: forme[0],
        sorties: forme[1],
      });
    }
    return couches;
  }

  // reconstruit un réseau à partir de poids lus par lirePoids() (cerveau sauvegardé)
  static depuisPoids(entrees, couches, activation, poids) {
    let reseau = new NeuralNetwork(entrees, couches, 2, activation);
    let tenseurs = [];
    poids.forEach((couche) => {
      tenseurs.push(tf.tensor2d(couche.w, [couche.entrees, couche.sorties]));
      tenseurs.push(tf.tensor1d(couche.b));
    });
    reseau.model.setWeights(tenseurs);
    tenseurs.forEach((t) => t.dispose());
    return reseau;
  }

  // les fonctions d'activation, écrites en JavaScript (pour l'affichage)
  static fonction(nom) {
    return {
      sigmoid: (x) => 1 / (1 + Math.exp(-x)),
      relu: (x) => Math.max(0, x),
      tanh: (x) => Math.tanh(x),
    }[nom];
  }

  // calcul du réseau "à la main" à partir des poids lus. Pour chaque couche (après les
  // entrées) : sommes = somme pondérée + biais (AVANT l'activation), valeurs = APRÈS.
  // Sert uniquement à l'affichage (les décisions de la voiture viennent de TensorFlow).
  static calculDetaille(couches, inputs, activation) {
    let detail = [{ sommes: null, valeurs: Array.from(inputs) }];
    let courant = Array.from(inputs);
    couches.forEach((couche, c) => {
      let nomFonction = c === couches.length - 1 ? 'sigmoid' : activation;
      let fonction = NeuralNetwork.fonction(nomFonction);
      let sommes = [];
      let suivant = [];
      for (let j = 0; j < couche.sorties; j++) {
        let somme = couche.b[j];
        for (let i = 0; i < couche.entrees; i++) {
          somme += courant[i] * couche.w[i * couche.sorties + j];
        }
        sommes.push(somme);
        suivant.push(fonction(somme));
      }
      detail.push({ sommes: sommes, valeurs: suivant, fonction: nomFonction });
      courant = suivant;
    });
    return detail;
  }

  // activations de chaque couche (entrées comprises)
  static activations(couches, inputs, activation) {
    return NeuralNetwork.calculDetaille(couches, inputs, activation).map((d) => d.valeurs);
  }
}
