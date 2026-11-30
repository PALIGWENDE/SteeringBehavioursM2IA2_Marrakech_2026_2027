// Un leurre thermique (repris de 2-PursueEvade, passé en 3D) : sous-classe de Vehicle. Le
// fugitif le lâche sur le côté ; le leurre fait SEEK vers un point éloigné, tombe doucement
// et brille. Un missile du joueur qui passe près de lui peut le suivre au lieu du fugitif.
class Leurre extends Vehicle {
  constructor(lanceur) {
    super(lanceur.pos.x, lanceur.pos.y, lanceur.pos.z);
    this.maxSpeed = 6;
    this.maxForce = 0.3;
    this.r = 8;
    let cote = createVector(-lanceur.vel.y, lanceur.vel.x, 0).normalize().mult(random([-1, 1]));
    this.vel = p5.Vector.mult(lanceur.vel, 0.4).add(p5.Vector.mult(cote, 3));
    this.destination = p5.Vector.add(this.pos, p5.Vector.mult(cote, 400)).add(0, 0, -150);
    this.vie = 150;
    this.mort = false;
  }

  applyBehaviors() {
    this.applyForce(this.seek(this.destination));
  }

  update() {
    super.update();
    this.vie -= 1;
    if (this.vie <= 0) {
      this.mort = true;
    }
  }

  show3D() {
    push();
    noStroke();
    translate(this.pos.x, this.pos.y, this.pos.z);
    emissiveMaterial(255, 230, 150);
    fill(255, 250, 220);
    sphere(5 + sin(frameCount * 0.8) * 1.5, 6, 4);
    fill(255, 200, 80, 60);
    sphere(14, 8, 6);
    pop();
  }
}
