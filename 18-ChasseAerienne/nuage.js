// Un nuage : sous-classe de Vehicle. Il dérive lentement au gré du vent (wander à plat).
class Nuage extends Vehicle {
  constructor(x, y, z) {
    super(x, y, z);
    this.maxSpeed = 0.4;
    this.maxForce = 0.01;
    this.vel = p5.Vector.random2D().mult(0.3);
    this.vel.z = 0;
    this.distanceCercle = 40;
    this.wanderRadius = 20;
    this.displaceRange = 2;
    this.boules = [];
    let n = floor(random(5, 9));
    for (let i = 0; i < n; i++) {
      this.boules.push({ x: random(-120, 120), y: random(-60, 60), z: random(-15, 25), r: random(40, 80) });
    }
  }

  applyBehaviors(boite) {
    let force = this.wander();
    force.z = 0;
    this.applyForce(force);
    this.applyForce(this.resterDansBoite(boite, 100));
  }

  show3D() {
    push();
    noStroke();
    fill(255, 255, 255, 215);
    translate(this.pos.x, this.pos.y, this.pos.z);
    this.boules.forEach((b) => {
      push();
      translate(b.x, b.y, b.z);
      sphere(b.r, 10, 8);
      pop();
    });
    pop();
  }
}
