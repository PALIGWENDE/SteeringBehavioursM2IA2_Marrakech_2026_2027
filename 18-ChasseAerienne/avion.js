// Un avion : sous-classe de Vehicle (3D). Ce qui est commun à tous les avions : l'orientation
// calculée à partir de la vitesse (cap, tangage) et de l'accélération latérale (roulis :
// l'avion s'incline dans les virages), la traînée blanche, l'évitement du sol et le dessin.
class Avion extends Vehicle {
  constructor(x, y, z, couleurs, taille) {
    super(x, y, z);
    this.taille = taille;
    this.r = taille * 0.8;
    this.couleurs = couleurs;
    this.vitesseBase = 6;
    this.maxSpeed = this.vitesseBase;
    this.vel = createVector(1, 0, 0).mult(this.maxSpeed);
    this.cap = 0;
    this.tangage = 0;
    this.roulis = 0;
    this.trainee = [];
    this.postCombustion = false;
    this.mort = false;
    this.distanceCercle = 200;
    this.wanderRadius = 80;
    this.rayonFreinage = 150;
  }

  // ÉVITER LE SOL : sous l'altitude minimale, la vitesse désirée remonte (comme boundaries)
  eviterSol(altitudeMin) {
    if (this.pos.z > altitudeMin) {
      return createVector(0, 0, 0);
    }
    let desiree = this.vel.copy();
    desiree.z = this.maxSpeed * 0.8;
    desiree.setMag(this.maxSpeed);
    return p5.Vector.sub(desiree, this.vel).limit(this.maxForce);
  }

  update() {
    super.update();
    let horizontal = sqrt(this.vel.x * this.vel.x + this.vel.y * this.vel.y);
    this.cap = atan2(this.vel.y, this.vel.x);
    this.tangage = atan2(this.vel.z, horizontal);
    // roulis : accélération latérale (vers la gauche de l'avion) -> il penche dans le virage
    let gauche = createVector(-sin(this.cap), cos(this.cap), 0);
    let lateral = this.derniereAcc ? this.derniereAcc.dot(gauche) : 0;
    this.roulis = lerp(this.roulis, constrain(-lateral * 4, -1.2, 1.2), 0.1);
    if (frameCount % 2 === 0) {
      this.trainee.push(this.pos.copy());
      if (this.trainee.length > 40) {
        this.trainee.shift();
      }
    }
  }

  // direction avant (vecteur unitaire)
  avant() {
    return this.vel.copy().normalize();
  }

  show3D() {
    // traînée de condensation
    if (this.trainee.length > 1) {
      push();
      noFill();
      stroke(255, 255, 255, 110);
      strokeWeight(2);
      beginShape();
      this.trainee.forEach((p) => vertex(p.x, p.y, p.z));
      endShape();
      pop();
    }
    push();
    translate(this.pos.x, this.pos.y, this.pos.z);
    rotateZ(this.cap);
    rotateY(-this.tangage);
    rotateX(this.roulis);
    dessinerAvion(this.taille, this.couleurs, this.postCombustion);
    pop();
  }
}

// dessin 3D d'un avion de chasse (repère local : +x vers l'avant, z vers le haut)
function dessinerAvion(s, c, postCombustion) {
  noStroke();
  fill(c.fuselage);
  ellipsoid(s, s * 0.16, s * 0.16, 12, 8);
  // nez
  push();
  translate(s * 0.92, 0, 0);
  fill(c.nez);
  ellipsoid(s * 0.18, s * 0.1, s * 0.1, 8, 6);
  pop();
  // verrière du cockpit
  push();
  translate(s * 0.45, 0, s * 0.12);
  fill(60, 130, 200);
  specularMaterial(200);
  ellipsoid(s * 0.26, s * 0.09, s * 0.08, 8, 6);
  pop();
  // ailes et bandes en bout d'aile
  push();
  translate(-s * 0.12, 0, 0);
  fill(c.ailes);
  box(s * 0.55, s * 1.9, s * 0.04);
  fill(c.bande);
  [-1, 1].forEach((cote) => {
    push();
    translate(0, cote * s * 0.85, s * 0.01);
    box(s * 0.5, s * 0.16, s * 0.05);
    pop();
  });
  pop();
  // empennage
  push();
  translate(-s * 0.85, 0, 0);
  fill(c.ailes);
  box(s * 0.25, s * 0.75, s * 0.03);
  translate(0, 0, s * 0.18);
  box(s * 0.3, s * 0.03, s * 0.36);
  pop();
  // réacteur
  push();
  translate(-s * 1.0, 0, 0);
  emissiveMaterial(255, 140, 30);
  fill(255, 170, 60);
  sphere(s * (postCombustion ? 0.16 : 0.09), 6, 4);
  pop();
}
