// Un éclat d'explosion : sous-classe de Vehicle. Feu (jaune -> orange -> rouge) puis fumée
// grise ; il part dans une direction au hasard, freine et retombe.
class Eclat extends Vehicle {
  constructor(x, y, z, puissance, fumee) {
    super(x, y, z);
    this.vel = p5.Vector.random3D().mult(random(0.5, 1) * puissance);
    this.maxSpeed = puissance * 1.5;
    this.fumee = fumee;
    this.vieMax = fumee ? random(60, 100) : random(25, 45);
    this.vie = this.vieMax;
    this.r = fumee ? random(8, 16) : random(4, 9);
  }

  update() {
    this.applyForce(p5.Vector.mult(this.vel, -0.06));
    this.applyForce(createVector(0, 0, this.fumee ? 0.03 : -0.05));
    super.update();
    this.vie -= 1;
  }

  morte() {
    return this.vie <= 0;
  }

  show3D() {
    let t = 1 - this.vie / this.vieMax;
    push();
    noStroke();
    translate(this.pos.x, this.pos.y, this.pos.z);
    if (this.fumee) {
      fill(90, 90, 95, 180 * (1 - t));
      sphere(this.r * (1 + t * 1.5), 6, 4);
    } else {
      emissiveMaterial(255, 200 * (1 - t), 50 * (1 - t));
      fill(255, 220 - 170 * t, 80 * (1 - t), 255 * (1 - t));
      sphere(this.r * (1 - t * 0.5), 6, 4);
    }
    pop();
  }
}
