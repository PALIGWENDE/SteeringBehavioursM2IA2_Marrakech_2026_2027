// Le ballon : sous-classe de Vehicle. Il n'a pas de « volonté » : il roule et ralentit
// (frottement), rebondit, et on le frappe (vitesse + hauteur). Quand un joueur le conduit,
// le ballon fait ARRIVE vers le point juste devant les pieds du joueur : c'est le dribble.
class Ballon extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.vel = createVector(0, 0);
    this.r = 5;
    this.maxSpeed = 15;
    this.maxForce = 3;
    this.rayonFreinage = 20;
    this.z = 0;
    this.vz = 0;
    this.roulis = 0;
    this.conduit = false;
  }

  // dribble : arrive au point devant le joueur (dans la direction de son cap) ; le gardien,
  // lui, tient le ballon tourné vers le terrain (jamais vers sa ligne de but)
  conduire(joueur) {
    let angle = joueur.role === 'gardien' ? (joueur.equipe.sens > 0 ? 0 : PI) : joueur.cap;
    let devant = p5.Vector.fromAngle(angle).mult(joueur.r + this.r + 2).add(joueur.pos);
    this.conduit = true;
    this.z = 0;
    this.vz = 0;
    this.applyForce(this.arrive(devant));
  }

  // frappe : direction, vitesse au sol et vitesse verticale
  frapper(direction, vitesse, vitesseVerticale) {
    this.vel = direction.copy().setMag(min(vitesse, this.maxSpeed));
    this.vz = vitesseVerticale;
    this.conduit = false;
  }

  update() {
    super.update();
    if (!this.conduit) {
      // frottement (plus fort au sol que dans l'air)
      this.vel.mult(this.z > 0.5 ? 0.995 : 0.982);
    }
    this.conduit = false;
    this.z += this.vz;
    this.vz -= 0.3;
    if (this.z < 0) {
      this.z = 0;
      this.vz = this.vz < -1.5 ? -this.vz * 0.45 : 0;
    }
    this.roulis += this.vel.mag() / this.r;
  }

  show3D() {
    push();
    noStroke();
    fill(0, 0, 0, 80);
    push();
    translate(this.pos.x, this.pos.y, 0.6);
    circle(0, 0, this.r * 2.2 * max(0.4, 1 - this.z / 120));
    pop();
    translate(this.pos.x, this.pos.y, this.z + this.r);
    rotateZ(this.vel.heading());
    rotateY(this.roulis);
    texture(textureBallon());
    sphere(this.r, 12, 8);
    pop();
  }
}
