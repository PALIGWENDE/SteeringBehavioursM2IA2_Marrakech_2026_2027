// Le fourgon de fuite = la sortie du niveau. Sous-classe de Target (classe du prof,
// 5-ObstacleAvoidance), donc un Vehicle : il ne bouge pas « à la main », il reste
// accroché à sa place grâce au comportement arrive() hérité de Target.
class Fourgon extends Target {
  constructor(x, y, taille, angle) {
    super(x, y);
    this.taille = taille;
    this.r = taille * 0.3;
    this.vel = createVector(0, 0);
    this.maxSpeed = taille * 0.05;
    this.maxForce = taille * 0.005;
    this.rayonFreinage = taille;
    this.ancre = createVector(x, y);
    this.angle = angle;
  }

  applyBehaviors() {
    super.applyBehaviors(this.ancre);
  }

  // fuite : la nouvelle ancre est une case plus loin, droit devant ; arrive() fait le reste
  // (il accélère puis freine)
  demarrer() {
    this.maxSpeed = this.taille * 0.06;
    this.maxForce = this.taille * 0.003;
    this.ancre = p5.Vector.fromAngle(this.angle).mult(this.taille).add(this.pos);
  }

  show3D() {
    let t = this.taille;
    push();
    noStroke();
    translate(this.pos.x, this.pos.y, 0);
    rotateZ(this.angle);
    // carrosserie
    push();
    translate(0, 0, t * 0.3);
    fill(235, 235, 240);
    box(t * 0.75, t * 0.45, t * 0.38);
    fill(40, 160, 90);
    box(t * 0.76, t * 0.46, t * 0.06);
    pop();
    // pare-brise et phares (allumés : le moteur tourne)
    push();
    translate(t * 0.38, 0, t * 0.38);
    fill(60, 90, 120);
    box(t * 0.02, t * 0.4, t * 0.14);
    pop();
    emissiveMaterial(255, 240, 160);
    fill(255, 250, 200);
    [-1, 1].forEach((cote) => {
      push();
      translate(t * 0.38, cote * t * 0.16, t * 0.2);
      box(t * 0.03, t * 0.07, t * 0.05);
      pop();
    });
    pop();
    // roues
    push();
    noStroke();
    translate(this.pos.x, this.pos.y, 0);
    rotateZ(this.angle);
    fill(20);
    [[-0.24, -0.23], [-0.24, 0.23], [0.24, -0.23], [0.24, 0.23]].forEach(([x, y]) => {
      push();
      translate(x * t, y * t, t * 0.1);
      cylinder(t * 0.1, t * 0.06, 10, 1);
      pop();
    });
    pop();
  }

  // colonne de lumière verte : on voit la sortie de loin, au-dessus des immeubles
  dessinerFaisceau() {
    push();
    noStroke();
    translate(this.pos.x, this.pos.y, 400);
    rotateX(HALF_PI);
    emissiveMaterial(60, 255, 120);
    fill(60, 255, 120, 45);
    cylinder(this.r * 0.6, 800, 12, 1, false, false);
    pop();
  }
}
