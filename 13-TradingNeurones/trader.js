// Un trader : sous-classe de Vehicle, avec un cerveau (réseau de neurones TensorFlow.js).
// Même principe que les voitures de 11 :
// - "rayons"  -> ce qu'il voit du marché (derniers rendements, moyenne, volatilité, position) ;
// - "volant"  -> sortie du réseau = POSITION SOUHAITÉE entre -1 (vendu) et +1 (acheté) ;
// - STEERING  -> changement = souhaitée - actuelle, limité à maxChangement (comme maxForce) :
//                on ne retourne pas sa position d'un coup, et chaque changement coûte des frais ;
// - "mur"     -> ruiné (capital < 50 %) : le trader s'arrête.
// À l'écran, chaque trader est une petite voiture sur sa piste : sa HAUTEUR = son capital.
// Elle se déplace avec le comportement ARRIVE de Vehicle vers la hauteur de son capital.
class Trader extends Vehicle {
  constructor(x, y, nbVues, cerveau, reseauDef) {
    super(x, y);
    this.vel.set(0, 0);
    this.maxSpeed = 8;
    this.maxForce = 0.6;
    this.rayonFreinage = 60;
    this.r = 7;

    this.nbVues = nbVues;
    let nbEntrees = nbVues + 3;
    if (cerveau instanceof NeuralNetwork) {
      this.brain = cerveau.copy();
    } else {
      this.brain = new NeuralNetwork(nbEntrees, reseauDef.couches, 1, reseauDef.activation);
    }
    this.derniersInputs = new Array(nbEntrees).fill(0.5);
    this.dernieresSorties = [0.5];
    this.nomsEntrees = Marche.nomsEntrees(nbVues);
    this.nomsSorties = ['position'];
    this.legendeEntrees = 'r = rendements récents, moy = écart à la moyenne, vol = volatilité, pos = position';
    this.titreCerveau = ' du trader';

    this.capital = 1;
    this.position = 0;
    this.maxChangement = 0.25;
    this.tauxFrais = 0.001;
    this.fraisPayes = 0;
    this.nbOrdres = 0;
    this.sommet = 1;
    this.perteMax = 0;
    this.ruine = false;
    this.dead = false;
    this.fitness = 0;
    this.historique = [];
    this.positions = [];
    // pour l'affichage : > 0 achète, < 0 vend (comme la pédale des voitures)
    this.pedale = 0;

    Trader.compteur = (Trader.compteur || 0) + 1;
    this.id = Trader.compteur;
    this.parentId = null;
    this.nbMutations = 0;
    this.couleur = [255, 255, 255];
  }

  dispose() {
    this.brain.dispose();
  }

  mutate(rate, ecart) {
    this.nbMutations = this.brain.mutate(rate, ecart);
    this.poidsAffiches = null;
  }

  // décision à l'instant t (on ne voit que le passé), puis le marché passe à t + 1
  trader(marche, t) {
    if (this.dead) {
      return;
    }
    let inputs = marche.entrees(t, this.nbVues, this.position);
    let sortie = this.brain.predict(inputs)[0];
    this.derniersInputs = inputs;
    this.dernieresSorties = [sortie];

    // steering de la position : souhaitée - actuelle, limitée
    let souhaitee = sortie * 2 - 1;
    let changement = constrain(souhaitee - this.position, -this.maxChangement, this.maxChangement);
    this.pedale = changement / this.maxChangement;
    if (abs(changement) > 0.001) {
      let frais = abs(changement) * this.tauxFrais;
      this.capital *= 1 - frais;
      this.fraisPayes += frais;
      this.nbOrdres++;
      this.position += changement;
    }
    this.positions.push(this.position);

    // le marché bouge : gain ou perte selon la position
    this.capital *= 1 + this.position * marche.rendement(t + 1);
    this.sommet = max(this.sommet, this.capital);
    this.perteMax = max(this.perteMax, 1 - this.capital / this.sommet);
    if (this.historique.length === 0 || t % 4 === 0) {
      this.historique.push(this.capital);
    }
    if (this.capital < 0.5) {
      this.ruine = true;
      this.dead = true;
    }
  }

  // la voiture monte vers la hauteur de son capital (comportement ARRIVE)
  applyBehaviors(hauteurCible) {
    this.applyForce(this.arrive(createVector(this.pos.x, hauteurCible)));
  }

  show(estChoisi) {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(-HALF_PI);
    rectMode(CENTER);
    noStroke();
    let L = 16;
    let l = 8;
    if (this.ruine) {
      fill(90);
    } else if (this.position > 0.1) {
      fill(62, 220, 120);
    } else if (this.position < -0.1) {
      fill(255, 80, 90);
    } else {
      fill(170);
    }
    if (estChoisi) {
      drawingContext.shadowBlur = 14;
      drawingContext.shadowColor = '#00dcff';
    }
    rect(0, 0, L, l, 3);
    drawingContext.shadowBlur = 0;
    fill(20, 30, 50);
    rect(L * 0.15, 0, L * 0.25, l * 0.7, 2);
    // "feux stop" : il paie des frais (il change de position)
    if (abs(this.pedale) > 0.2 && !this.dead) {
      fill(255, 220, 60, 200);
      rect(-L / 2, -l * 0.3, 2.5, 2.5);
      rect(-L / 2, l * 0.3, 2.5, 2.5);
    }
    pop();
  }
}
