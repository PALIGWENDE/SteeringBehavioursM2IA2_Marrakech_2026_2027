// Un obstacle EST un Vehicle : immobile par défaut (maxSpeed = 0),
// il peut devenir mobile (wander) sans rien changer au reste du code.
class Obstacle extends Vehicle {
  constructor(x, y, r, couleur = '#2E8B57') {
    super(x, y);
    this.r = r;
    this.couleur = couleur;
    this.maxSpeed = 0;
    this.maxForce = 0.05;
    this.mobile = false;

    // wander plus doux que pour les vaisseaux
    this.distanceCercle = 60;
    this.wanderRadius = 30;
    this.displaceRange = 0.2;
  }

  rendreMobile(mobile) {
    this.mobile = mobile;
    this.maxSpeed = mobile ? 1.2 : 0;
    if (mobile) {
      // petite impulsion de départ dans une direction au hasard
      this.applyForce(p5.Vector.random2D().mult(0.5));
    }
  }

  applyBehaviors() {
    if (!this.mobile) {
      return;
    }
    let forceWander = this.wander();
    let forceBords = this.boundaries(0, 0, width, height, this.r + 20);

    forceBords.mult(3);

    this.applyForce(forceWander);
    this.applyForce(forceBords);
  }

  show() {
    push();
    fill(this.couleur);
    stroke(255);
    strokeWeight(2);
    circle(this.pos.x, this.pos.y, this.r * 2);
    pop();
  }
}
