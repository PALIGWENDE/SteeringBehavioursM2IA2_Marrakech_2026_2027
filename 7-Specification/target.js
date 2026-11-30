// Une cible EST un Vehicle :
// - Tâche 3 : elle rebondit sur les bords du canvas
//   (méthode reprise de 2-PursueEvade/bouncingBall.js)
// - elle peut FUIR les vaisseaux qui entrent dans sa distance de panique (flee)
class Target extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.r = 16;
    this.maxSpeed = 3.5;
    this.maxForce = 0.2;

    // fuite
    this.distancePanique = 120;
    this.enFuite = false;

    // vitesse initiale au hasard (comme dans 2-PursueEvade/target.js)
    this.vel = p5.Vector.random2D();
    this.vel.mult(random(2, this.maxSpeed));
  }

  // fuit tous les vaisseaux proches (somme des forces de fuite)
  applyBehaviors(vaisseaux, fuiteActive) {
    this.enFuite = false;
    if (!fuiteActive) {
      return;
    }

    let forceFuite = createVector(0, 0);
    vaisseaux.forEach((vaisseau) => {
      forceFuite.add(this.flee(vaisseau.pos, this.distancePanique));
    });

    if (forceFuite.magSq() > 0) {
      this.enFuite = true;
      forceFuite.limit(this.maxForce);
      this.applyForce(forceFuite);
    }
  }

  // la cible a été touchée : elle disparaît et réapparaît ailleurs
  // (réinitialisation de la position = exception autorisée par ARCHITECTURE.md R5)
  reapparaitre() {
    this.pos.set(random(this.r, width - this.r), random(this.r, height - this.r));
    this.vel = p5.Vector.random2D();
    this.vel.mult(random(2, this.maxSpeed));
  }

  update() {
    // tient compte des comportements (forces appliquées)
    super.update();

    // teste la collision avec les bords du canvas
    this.testeCollisionAvecBordsDuCanvas();
  }

  testeCollisionAvecBordsDuCanvas() {
    // si on atteint un bord, on se remet au point de contact
    // et on inverse la composante de la vitesse correspondante
    if (this.pos.x + this.r >= width) {
      this.pos.x = width - this.r;
      this.vel.x = -this.vel.x;
    }
    if (this.pos.x - this.r <= 0) {
      this.pos.x = this.r;
      this.vel.x = -this.vel.x;
    }
    if (this.pos.y + this.r >= height) {
      this.pos.y = height - this.r;
      this.vel.y = -this.vel.y;
    }
    if (this.pos.y - this.r <= 0) {
      this.pos.y = this.r;
      this.vel.y = -this.vel.y;
    }
  }

  show() {
    if (Vehicle.debug) {
      // cercle de panique
      push();
      noFill();
      stroke(255, 255, 0, 120);
      circle(this.pos.x, this.pos.y, this.distancePanique * 2);
      pop();
    }

    push();
    // jaune quand la cible fuit, rouge sinon
    fill(this.enFuite ? 'yellow' : 'red');
    stroke('white');
    strokeWeight(2);
    circle(this.pos.x, this.pos.y, this.r * 2);
    pop();

    if (Vehicle.debug) {
      this.drawVelocityVector();
    }
  }
}
