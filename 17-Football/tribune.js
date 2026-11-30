// Une tribune pleine de supporters : sous-classe de Vehicle, immobile (maxSpeed = 0), mais
// animée : après un but, le public saute (liesse).
class Tribune extends Vehicle {
  constructor(x, y, longueur, angle) {
    super(x, y);
    this.vel = createVector(0, 0);
    this.maxSpeed = 0;
    this.longueur = longueur;
    this.angle = angle;
    this.phase = random(TWO_PI);
  }

  // repère local : la tribune regarde le terrain vers -y
  show3D(liesse) {
    push();
    noStroke();
    translate(this.pos.x, this.pos.y, 0);
    rotateZ(this.angle);
    for (let rang = 0; rang < 4; rang++) {
      let hauteur = 12 + rang * 14;
      push();
      translate(0, rang * 22, hauteur / 2);
      fill(80, 82, 92);
      box(this.longueur, 22, hauteur);
      // les supporters (texture) sur le devant du gradin ; ils sautent après un but
      let saut = liesse > 0 ? abs(sin(frameCount * 0.35 + rang + this.phase)) * 5 * min(1, liesse / 60) : 0;
      translate(0, -11.2, hauteur / 2 + 6 + saut);
      rotateX(-HALF_PI);
      texture(textureFoule());
      plane(this.longueur, 12);
      pop();
    }
    // toit
    push();
    translate(0, 50, 105);
    fill(200, 205, 215);
    box(this.longueur + 10, 110, 4);
    pop();
    pop();
  }
}
