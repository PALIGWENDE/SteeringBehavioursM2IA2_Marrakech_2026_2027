// Une bulle du décor, sous-classe de Vehicle : elle monte (seek d'un point au-dessus
// d'elle) en zigzaguant un peu (wander faible). Arrivée en haut, elle repart du fond.
class Bulle extends Vehicle {
  constructor() {
    super(random(width), random(height));
    this.r = random(2, 6);
    this.maxSpeed = random(0.6, 1.6);
    this.maxForce = 0.03;
    this.distanceCercle = 20;
    this.wanderRadius = 10;
    this.displaceRange = 0.3;
    this.vel.set(0, -this.maxSpeed);
    this.afficherDebug = false;
  }

  applyBehaviors() {
    let audessus = createVector(this.pos.x, this.pos.y - 100);
    this.applyForce(this.seek(audessus));
    this.applyForce(this.wander().mult(0.5));
  }

  update() {
    super.update();
    // réinitialisation au fond (autorisée : bords / reset)
    if (this.pos.y < -this.r) {
      this.pos.set(random(width), height + this.r);
      this.vel.set(0, -this.maxSpeed);
    }
  }

  show() {
    push();
    noFill();
    stroke(200, 240, 255, 110);
    strokeWeight(1);
    circle(this.pos.x, this.pos.y, this.r * 2);
    noStroke();
    fill(255, 255, 255, 120);
    circle(this.pos.x - this.r * 0.35, this.pos.y - this.r * 0.35, this.r * 0.5);
    pop();
  }
}
