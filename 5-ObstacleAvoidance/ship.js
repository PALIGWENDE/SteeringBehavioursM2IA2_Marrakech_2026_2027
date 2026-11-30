// Vaisseau : sous-classe de Vehicle qui combine trois comportements
// (somme pondérée, cf. Reynolds "Combining behaviors") :
// arrive vers la cible + évitement d'obstacles + séparation.
class Ship extends Vehicle {
  constructor(x, y, image) {
    super(x, y, image);
    this.r = 20;
    this.maxSpeed = 5;
    this.maxForce = 0.25;
    this.rayonSeparation = this.r * 3;
    this.pathLength = 10;

    // poids des comportements (réglables par sliders)
    this.poidsArrive = 1;
    this.poidsEvitement = 3;
    this.poidsSeparation = 1.5;
  }

  applyBehaviors(target, obstacles, ships) {
    let forceArrive = this.arrive(target.pos);
    let forceEvitement = this.avoid(obstacles);
    let forceSeparation = this.separate(ships);

    forceArrive.mult(this.poidsArrive);
    forceEvitement.mult(this.poidsEvitement);
    forceSeparation.mult(this.poidsSeparation);

    this.applyForce(forceArrive);
    this.applyForce(forceEvitement);
    this.applyForce(forceSeparation);
  }
}
