// Tâche 4 : un éclat de l'explosion de la cible.
// C'est un Vehicle : il est projeté avec une vitesse au hasard, puis une force
// de freinage (opposée à sa vitesse) le ralentit. Il s'efface et disparaît.
class Pixel extends Vehicle {
  constructor(x, y, couleur) {
    super(x, y);
    this.couleur = color(couleur);
    // taille du carré (pixel)
    this.r = floor(random(3, 7));
    this.maxSpeed = 12;
    this.maxForce = 1;

    // projection dans une direction au hasard
    this.vel = p5.Vector.random2D();
    this.vel.mult(random(2, 9));

    // freinage : force = -vitesse * coefficient
    this.coefficientFreinage = 0.04;

    this.dureeDeVie = random(900, 1600);
    this.naissance = millis();
    this.mort = false;
  }

  applyBehaviors() {
    let freinage = p5.Vector.mult(this.vel, -this.coefficientFreinage);
    this.applyForce(freinage);
  }

  update() {
    super.update();
    if (millis() - this.naissance > this.dureeDeVie) {
      this.mort = true;
    }
  }

  show() {
    // de plus en plus transparent jusqu'à disparaître
    let vieRestante = constrain(1 - (millis() - this.naissance) / this.dureeDeVie, 0, 1);
    push();
    noStroke();
    let c = color(red(this.couleur), green(this.couleur), blue(this.couleur), 255 * vieRestante);
    fill(c);
    rectMode(CENTER);
    // carré aligné sur une grille de 2 px pour un rendu "pixel"
    rect(round(this.pos.x / 2) * 2, round(this.pos.y / 2) * 2, this.r, this.r);
    pop();
  }
}
