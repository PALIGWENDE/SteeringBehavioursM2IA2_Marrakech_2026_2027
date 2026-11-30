// Le faucon : sous-classe de Requin (10-Boids), le prédateur des pigeons. Comme le requin :
// WANDER en permanence ; si l'oiseau en vol le plus proche est dans son rayon de détection,
// SEEK × 7 vers lui ; s'il l'attrape, il digère (il erre sans chasser) pendant un moment.
// Il plane plus haut que les pigeons et pique sur sa proie.
class Faucon extends Requin {
  constructor(x, y) {
    super(x, y);
    this.r = 11;
    this.rMax = 11;
    this.maxSpeed = 3.6;
    this.maxForce = 0.12;
    this.rayonDetection = 130;
    this.distanceCercle = 80;
    this.wanderRadius = 35;
    this.displaceRange = 0.2;
    this.dureeDigestion = 6000;
    this.z = 200;
  }

  // retourne l'oiseau attrapé (ou null)
  applyBehaviors(oiseaux, zone) {
    this.applyForce(this.wander().mult(this.poidsWander));
    this.applyForce(this.resterDansZone(zone, 120).mult(5));
    this.enChasse = false;
    let altitude = 200;
    let enVol = oiseaux.filter((o) => o.etat !== 'pose');
    if (!this.enDigestion() && enVol.length > 0) {
      this.proie = this.lePlusProche(enVol);
      let d = p5.Vector.dist(this.pos, this.proie.pos);
      if (d < this.rayonDetection) {
        this.enChasse = true;
        this.applyForce(this.seek(this.proie.pos).mult(this.poidsChasse));
        altitude = this.proie.z + 10;
        if (d < this.r + this.proie.r && abs(this.z - this.proie.z) < 30) {
          this.proie.mort = true;
          this.momentRepas = millis();
          return this.proie;
        }
      }
    }
    this.z = lerp(this.z, altitude, this.enChasse ? 0.08 : 0.02);
    return null;
  }

  show3D() {
    let r = this.r;
    push();
    noStroke();
    fill(0, 0, 0, 30);
    push();
    translate(this.pos.x, this.pos.y, 0.7);
    ellipse(0, 0, r * 4, r * 1.6);
    pop();
    translate(this.pos.x, this.pos.y, this.z);
    rotateZ(this.vel.heading());
    fill(120, 85, 55);
    ellipsoid(r * 1.0, r * 0.35, r * 0.35, 6, 4);
    push();
    translate(r * 0.9, 0, r * 0.15);
    fill(235, 225, 205);
    sphere(r * 0.3, 6, 4);
    fill(240, 190, 40);
    translate(r * 0.3, 0, -r * 0.05);
    box(r * 0.2, r * 0.1, r * 0.12);
    pop();
    // grandes ailes : planent, battent quand il pique
    let angle = this.enChasse ? sin(frameCount * 0.6) * 0.7 : 0.12 + sin(frameCount * 0.05) * 0.08;
    fill(95, 65, 40);
    [-1, 1].forEach((cote) => {
      push();
      rotateX(cote * angle);
      translate(-r * 0.1, cote * r * 1.6, 0);
      box(r * 1.0, r * 3.2, r * 0.06);
      pop();
    });
    push();
    translate(-r * 1.1, 0, 0);
    box(r * 0.8, r * 0.8, r * 0.06);
    pop();
    pop();
  }
}
