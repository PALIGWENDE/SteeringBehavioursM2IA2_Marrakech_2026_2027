// Un obstacle (rocher / corail), sous-classe de Vehicle (règle R3 : un élément fixe qui
// peut bouger est un véhicule). Immobile par défaut ; l'obstacle "souris" suit le
// pointeur avec arrive (très rapide), comme obstacleSouris chez le prof.
class Obstacle extends Vehicle {
  constructor(x, y, r, suitSouris = false) {
    super(x, y);
    this.vel.set(0, 0);
    this.r = r;
    this.suitSouris = suitSouris;
    this.maxSpeed = 60;
    this.maxForce = 60;
    this.rayonFreinage = 30;
    this.teinte = random([[120, 70, 90], [90, 80, 75], [150, 90, 70], [70, 95, 85]]);
    // forme irrégulière du rocher, tirée une fois
    this.bosses = [];
    for (let i = 0; i < 14; i++) {
      this.bosses.push(random(0.82, 1.05));
    }
  }

  applyBehaviors(cible) {
    if (this.suitSouris) {
      this.applyForce(this.arrive(cible));
    }
  }

  update() {
    super.update();
    // un obstacle ne glisse pas : il s'arrête dès qu'il n'a plus de force
    if (!this.suitSouris) {
      this.vel.set(0, 0);
    }
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    if (!Vehicle.design) {
      fill(this.suitSouris ? color(144, 238, 144) : color(0, 128, 0));
      stroke(0);
      strokeWeight(3);
      circle(0, 0, this.r * 2);
      fill(0);
      circle(0, 0, 10);
      pop();
      return;
    }

    if (this.suitSouris) {
      // la "main" du plongeur : un anneau lumineux
      noFill();
      stroke(160, 255, 200, 150);
      strokeWeight(3);
      circle(0, 0, this.r * 2);
      stroke(160, 255, 200, 50);
      strokeWeight(10);
      circle(0, 0, this.r * 2);
      pop();
      return;
    }

    // rocher irrégulier avec un peu de relief
    let [rr, gg, bb] = this.teinte;
    noStroke();
    fill(rr * 0.6, gg * 0.6, bb * 0.6);
    this.forme(this.r);
    fill(rr, gg, bb);
    push();
    translate(-this.r * 0.08, -this.r * 0.08);
    this.forme(this.r * 0.9);
    pop();
    fill(255, 255, 255, 25);
    ellipse(-this.r * 0.3, -this.r * 0.3, this.r * 0.7, this.r * 0.45);
    pop();
  }

  forme(rayon) {
    beginShape();
    this.bosses.forEach((k, i) => {
      let a = (i / this.bosses.length) * TWO_PI;
      curveVertex(cos(a) * rayon * k, sin(a) * rayon * k);
    });
    for (let i = 0; i < 3; i++) {
      let a = (i / this.bosses.length) * TWO_PI;
      curveVertex(cos(a) * rayon * this.bosses[i], sin(a) * rayon * this.bosses[i]);
    }
    endShape();
  }
}
