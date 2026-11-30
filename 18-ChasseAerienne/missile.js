// Un missile (repris de 2-PursueEvade, passé en 3D) : sous-classe de Vehicle. Il POURSUIT
// sa cible (pursue : position future) et, tout près, il fait SEEK de la cible elle-même.
// Un leurre plus proche que sa cible peut le tromper. Il s'autodétruit au bout d'un moment.
class Missile extends Vehicle {
  constructor(lanceur, cible, ami) {
    super(lanceur.pos.x, lanceur.pos.y, lanceur.pos.z);
    this.ami = ami;
    this.cible = cible;
    this.r = 5;
    this.maxSpeed = ami ? 15 : 10.5;
    this.maxForce = ami ? 0.6 : 0.3;
    this.vel = lanceur.vel.copy().add(p5.Vector.sub(cible.pos, lanceur.pos).setMag(2));
    this.vie = ami ? 280 : 360;
    this.mort = false;
    this.trompe = false;
    this.trainee = [];
    this.afficherDebug = true;
  }

  // un leurre plus proche que la cible attire le missile
  choisirCible(leurres) {
    leurres.forEach((leurre) => {
      if (leurre.mort || leurre === this.cible) {
        return;
      }
      let dLeurre = p5.Vector.dist(this.pos, leurre.pos);
      if (dLeurre < 350 && dLeurre < p5.Vector.dist(this.pos, this.cible.pos)) {
        this.cible = leurre;
        this.trompe = true;
      }
    });
  }

  applyBehaviors(leurres) {
    if (this.ami) {
      this.choisirCible(leurres);
    }
    if (this.cible.mort) {
      this.mort = true;
      return;
    }
    let d = p5.Vector.dist(this.pos, this.cible.pos);
    this.applyForce(d < 120 ? this.seek(this.cible.pos) : this.pursue(this.cible));
  }

  touche() {
    return p5.Vector.dist(this.pos, this.cible.pos) < this.r + this.cible.r;
  }

  update() {
    super.update();
    this.vie -= 1;
    if (this.vie <= 0 || this.pos.z < 0) {
      this.mort = true;
    }
    this.trainee.push(this.pos.copy());
    if (this.trainee.length > 25) {
      this.trainee.shift();
    }
  }

  show3D() {
    push();
    noFill();
    stroke(220, 220, 220, 130);
    strokeWeight(3);
    beginShape();
    this.trainee.forEach((p) => vertex(p.x, p.y, p.z));
    endShape();
    pop();
    let horizontal = sqrt(this.vel.x * this.vel.x + this.vel.y * this.vel.y);
    push();
    noStroke();
    translate(this.pos.x, this.pos.y, this.pos.z);
    rotateZ(atan2(this.vel.y, this.vel.x));
    rotateY(-atan2(this.vel.z, horizontal));
    fill(this.ami ? color(235) : color(60));
    box(16, 3, 3);
    translate(-9, 0, 0);
    emissiveMaterial(255, 150, 40);
    fill(255, 200, 80);
    sphere(3, 6, 4);
    pop();
  }
}
