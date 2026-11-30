// Un lampadaire aux carrefours : sous-classe de Vehicle, immobile (maxSpeed = 0). La nuit,
// il s'allume (halo au sol) et certains grésillent (clignotement aléatoire).
class Lampadaire extends Vehicle {
  constructor(x, y, taille) {
    super(x, y);
    this.vel = createVector(0, 0);
    this.maxSpeed = 0;
    this.taille = taille;
    this.r = 2;
    this.defectueux = random() < 0.2;
    this.allume = true;
  }

  update() {
    if (this.defectueux) {
      this.allume = random() > 0.08;
    }
  }

  show3D(nuit) {
    let t = this.taille;
    let hauteur = t * 0.75;
    push();
    noStroke();
    translate(this.pos.x, this.pos.y, 0);
    // halo de lumière au sol
    if (nuit && this.allume) {
      push();
      translate(0, 0, 0.8);
      emissiveMaterial(110, 90, 40);
      fill(255, 220, 130, 45);
      circle(0, 0, t * 1.5);
      fill(255, 225, 150, 40);
      circle(0, 0, t * 0.8);
      pop();
    }
    // mât
    push();
    translate(0, 0, hauteur / 2);
    rotateX(HALF_PI);
    fill(45, 50, 55);
    cylinder(1.4, hauteur, 6, 1);
    pop();
    // lanterne
    translate(0, 0, hauteur);
    if (nuit && this.allume) {
      emissiveMaterial(255, 230, 160);
      fill(255, 240, 190);
    } else {
      fill(180, 180, 170);
    }
    sphere(3.5, 6, 4);
    pop();
  }
}
