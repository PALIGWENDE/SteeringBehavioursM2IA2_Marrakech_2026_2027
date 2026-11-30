// Un pigeon de la ville : sous-classe de Poisson (10-Boids), donc un « boid » de Reynolds.
// En vol, il fait exactement ce que fait le banc de poissons : ALIGNEMENT + COHÉSION +
// SÉPARATION avec les autres oiseaux en vol (mêmes poids que 10-Boids), confinement au-dessus
// de la ville, et FUITE dans le rayon du faucon (fleeDansRayon, comme les poissons et le requin).
// Posé sur une place, il picore (wander lent, ARRIVE vers son perchoir) ; si quelqu'un passe
// trop près, il s'envole (flee) et rejoint la volée ; au bout d'un moment il revient se poser
// (ARRIVE sur une place en descendant).
class Oiseau extends Poisson {
  constructor(x, y, perchoir) {
    super(x, y, color(random(110, 150), random(110, 150), random(125, 165)));
    this.r = random(3.2, 4.4);
    this.vitesseVol = random(2.6, 3.4);
    this.maxSpeed = this.vitesseVol;
    this.maxForce = 0.1;
    this.distanceCercle = 40;
    this.wanderRadius = 18;
    this.displaceRange = 0.3;
    this.rayonFreinage = 120;
    this.perchoir = perchoir;
    this.etat = perchoir !== null ? 'pose' : 'vol';
    this.z = this.etat === 'pose' ? 0 : random(90, 150);
    this.altitudeVoulue = this.z;
    this.tempsVol = random(400, 900);
    if (this.etat === 'pose') {
      this.vel.setMag(0.1);
    }
  }

  // personnages = voleur, policiers… (ceux qui font s'envoler les pigeons)
  applyBehaviors(oiseaux, faucons, personnages, zone, perchoirs) {
    if (this.etat === 'pose') {
      this.maxSpeed = 0.3;
      this.applyForce(this.wander().mult(0.4));
      this.applyForce(this.arrive(this.perchoir).mult(0.3));
      let derange = personnages.find((p) => p5.Vector.dist(p.pos, this.pos) < 70) ||
        faucons.find((f) => p5.Vector.dist(f.pos, this.pos) < 120);
      if (derange) {
        this.senvoler(derange.pos);
      }
      return;
    }

    // vol : flocking (poids de 10-Boids : alignement 1,5, cohésion 1, séparation 3, bords 10)
    let enVol = oiseaux.filter((o) => o.etat !== 'pose');
    let proches = this.voisins(enVol, 120, 300);
    let tresProches = proches.filter((o) => p5.Vector.dist(o.pos, this.pos) < 60);
    this.maxSpeed = this.vitesseVol;
    this.applyForce(this.align(tresProches).mult(1.5));
    this.applyForce(this.cohesion(proches).mult(1));
    this.applyForce(this.separation(tresProches).mult(3));
    this.applyForce(this.resterDansZone(zone, 80).mult(10));
    this.applyForce(this.wander().mult(0.2));
    this.peur = false;
    faucons.forEach((faucon) => {
      let fuite = this.fleeDansRayon(faucon, 70);
      if (fuite.magSq() > 0) {
        this.peur = true;
        this.applyForce(fuite.mult(5));
      }
    });

    // retour au sol après un moment
    this.tempsVol -= 1;
    if (this.etat === 'vol' && this.tempsVol <= 0 && perchoirs.length > 0) {
      this.etat = 'atterrissage';
      this.perchoir = random(perchoirs).copy().add(random(-15, 15), random(-15, 15));
    }
    if (this.etat === 'atterrissage') {
      let d = p5.Vector.dist(this.pos, this.perchoir);
      this.applyForce(this.arrive(this.perchoir).mult(4));
      this.altitudeVoulue = map(d, 0, 250, 0, 110, true);
      if (d < 6 && this.z < 4) {
        this.etat = 'pose';
        this.vel.setMag(0.1);
      }
    }
  }

  senvoler(depuis) {
    this.etat = 'vol';
    this.tempsVol = random(500, 1100);
    this.altitudeVoulue = random(90, 150);
    this.maxSpeed = this.vitesseVol;
    this.applyForce(this.flee(depuis).mult(10));
  }

  update() {
    super.update();
    let cible = this.etat === 'vol' ? this.altitudeVoulue + sin(frameCount * 0.03 + this.phase) * 8 : this.altitudeVoulue;
    if (this.etat === 'pose') {
      cible = 0;
    }
    this.z = lerp(this.z, cible, this.etat === 'vol' ? 0.04 : 0.06);
  }

  show3D() {
    let r = this.r;
    let enVol = this.etat !== 'pose' || this.z > 2;
    push();
    noStroke();
    // ombre sur le sol
    fill(0, 0, 0, enVol ? 35 : 60);
    push();
    translate(this.pos.x, this.pos.y, 0.6);
    ellipse(0, 0, r * 2.4, r * 1.4);
    pop();

    translate(this.pos.x, this.pos.y, this.z + r * 0.6);
    rotateZ(this.vel.heading());
    fill(this.couleur);
    ellipsoid(r * 1.1, r * 0.45, r * 0.42, 6, 4);
    // tête, bec, cou irisé
    push();
    translate(r * 1.0, 0, r * 0.35);
    fill(90, 120, 110);
    sphere(r * 0.38, 6, 4);
    fill(230, 160, 60);
    translate(r * 0.38, 0, 0);
    box(r * 0.3, r * 0.1, r * 0.1);
    pop();
    // queue
    push();
    translate(-r * 1.15, 0, 0);
    fill(80, 80, 95);
    box(r * 0.7, r * 0.55, r * 0.06);
    pop();
    // ailes : battent en vol (plus vite quand il fuit), repliées au sol
    let angle = enVol ? sin(frameCount * (this.peur ? 0.9 : 0.5) + this.phase) * 0.9 : 1.3;
    fill(red(this.couleur) - 25, green(this.couleur) - 25, blue(this.couleur) - 15);
    [-1, 1].forEach((cote) => {
      push();
      rotateX(cote * angle);
      translate(0, cote * r * 0.95, 0);
      box(r * 0.9, r * 1.9, r * 0.06);
      pop();
    });
    pop();
  }
}
