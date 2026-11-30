// Vaisseau qui suit le chemin : somme pondérée de
// followPath + évitement d'obstacles + séparation.
class Ship extends Vehicle {
  constructor(x, y, image) {
    super(x, y, image);
    this.r = 18;
    this.maxSpeed = 4;
    this.maxForce = 0.25;
    this.rayonSeparation = this.r * 3;
    this.pathLength = 10;

    // vitesse initiale au hasard (sinon followPath n'a pas de direction)
    this.vel = p5.Vector.random2D().mult(this.maxSpeed);

    // poids des comportements (réglables par sliders)
    this.poidsChemin = 1;
    this.poidsEvitement = 3;
    this.poidsSeparation = 1.5;
  }

  applyBehaviors(path, obstacles, ships) {
    let forceChemin = this.followPath(path);
    let forceEvitement = this.avoid(obstacles);
    let forceSeparation = this.separate(ships);

    forceChemin.mult(this.poidsChemin);
    forceEvitement.mult(this.poidsEvitement);
    forceSeparation.mult(this.poidsSeparation);

    this.applyForce(forceChemin);
    this.applyForce(forceEvitement);
    this.applyForce(forceSeparation);
  }
}
