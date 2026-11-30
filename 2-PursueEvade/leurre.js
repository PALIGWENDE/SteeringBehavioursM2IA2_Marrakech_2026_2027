// Tâche 1 : leurre lancé par la cible poursuivie pour tromper les missiles.
// C'est un Vehicle : il part sur le côté de la cible et va vers un point
// éloigné avec seek(). Il disparaît au bout de quelques secondes.
class Leurre extends Vehicle {
  constructor(lanceur) {
    super(lanceur.pos.x, lanceur.pos.y);
    this.maxSpeed = 5;
    this.maxForce = 0.3;
    this.r = 8;

    // direction perpendiculaire à la vitesse du lanceur (à gauche ou à droite au hasard)
    let direction = lanceur.vel.copy();
    if (direction.magSq() === 0) {
      direction = p5.Vector.random2D();
    }
    direction.normalize();
    direction.rotate(random([HALF_PI, -HALF_PI]));

    this.vel = p5.Vector.mult(direction, 4);
    this.destination = p5.Vector.add(this.pos, p5.Vector.mult(direction, 300));
    // Tâche 6 : la destination reste dans l'écran
    this.destination.x = constrain(this.destination.x, this.margeEcran, width - this.margeEcran);
    this.destination.y = constrain(this.destination.y, this.margeEcran, height - this.margeEcran);

    this.dureeDeVie = 3000;
    this.naissance = millis();
    this.mort = false;
  }

  applyBehaviors() {
    this.applyForce(this.seek(this.destination));

    // Tâche 6 : le leurre reste dans l'écran
    let forceBords = this.boundaries();
    forceBords.mult(2);
    this.applyForce(forceBords);
  }

  update() {
    super.update();
    // Tâche 6 : sécurité, ne jamais sortir de l'écran
    this.contraindreDansEcran();
    if (millis() - this.naissance > this.dureeDeVie) {
      this.mort = true;
    }
  }

  show() {
    // le leurre clignote et s'efface avec le temps
    let vieRestante = 1 - (millis() - this.naissance) / this.dureeDeVie;
    let clignote = frameCount % 10 < 5;

    // debug : destination visée par le leurre (seek)
    if (Vehicle.debug) {
      push();
      stroke(255, 255, 0, 100);
      drawingContext.setLineDash([4, 6]);
      line(this.pos.x, this.pos.y, this.destination.x, this.destination.y);
      drawingContext.setLineDash([]);
      noFill();
      circle(this.destination.x, this.destination.y, 10);
      pop();
    }

    push();
    noStroke();
    // Tâche 8 (design) : halo lumineux de fusée éclairante (scène 1 seulement)
    if (Vehicle.design) {
      Vehicle.lueur(30 * vieRestante, 'rgba(255, 230, 120, 0.9)', this.pos.x, this.pos.y);
    }
    fill(255, 255, 0, 60 * vieRestante);
    circle(this.pos.x, this.pos.y, this.r * 5);
    fill(clignote ? color(255, 255, 0, 255 * vieRestante) : color(255, 255, 255, 255 * vieRestante));
    circle(this.pos.x, this.pos.y, this.r * 2);
    pop();
  }
}
