// Un arbre (parcs de la ville et ceinture verte autour) : sous-classe de Vehicle, immobile
// (maxSpeed = 0) comme les obstacles du prof, mais animé : son feuillage se balance au vent.
class Arbre extends Vehicle {
  constructor(x, y, taille) {
    super(x, y);
    this.vel = createVector(0, 0);
    this.maxSpeed = 0;
    this.r = taille * random(0.28, 0.4);
    this.hauteur = taille * random(0.55, 0.85);
    this.phase = random(TWO_PI);
    this.vert = color(random(40, 80), random(110, 150), random(40, 70));
  }

  show3D() {
    let r = this.r;
    let vent = sin(frameCount * 0.02 + this.phase) * 0.06;
    push();
    noStroke();
    translate(this.pos.x, this.pos.y, 0);
    fill(0, 0, 0, 45);
    push();
    translate(r * 0.3, r * 0.2, 0.6);
    ellipse(0, 0, r * 2.4, r * 2);
    pop();
    // tronc
    push();
    translate(0, 0, this.hauteur * 0.3);
    rotateX(HALF_PI);
    fill(100, 70, 45);
    cylinder(r * 0.15, this.hauteur * 0.6, 6, 1);
    pop();
    // feuillage qui se balance
    rotateX(vent);
    rotateY(vent * 0.7);
    fill(this.vert);
    translate(0, 0, this.hauteur * 0.65);
    sphere(r, 8, 6);
    fill(red(this.vert) + 20, green(this.vert) + 20, blue(this.vert));
    translate(r * 0.3, -r * 0.2, r * 0.55);
    sphere(r * 0.65, 7, 5);
    pop();
  }
}
