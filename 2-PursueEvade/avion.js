// Tâche 8 (design) : l'attaquant dessiné comme un avion de chasse.
// Sous-classe de Vehicle : même comportement, seule l'apparence change.
class Avion extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.r = 18;
  }

  show() {
    // Tâche 9 : scène sans design -> triangle d'origine de Vehicle
    if (!Vehicle.design) {
      super.show();
      return;
    }

    let r = this.r;
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.heading());

    // flamme du réacteur : plus longue quand l'avion va vite, et qui scintille
    let longueurFlamme = map(this.vel.mag(), 0, this.maxSpeed, 4, 16) * random(0.75, 1.15);
    noStroke();
    fill(255, 140, 40, 200);
    triangle(-r * 0.8, -r * 0.16, -r * 0.8, r * 0.16, -r * 0.8 - longueurFlamme, 0);
    fill(255, 240, 180, 230);
    triangle(-r * 0.8, -r * 0.08, -r * 0.8, r * 0.08, -r * 0.8 - longueurFlamme * 0.5, 0);

    // halo rouge autour de l'avion
    Vehicle.lueur(18, 'rgba(255, 70, 90, 0.85)', this.pos.x, this.pos.y);

    // fuselage + ailes (silhouette symétrique)
    fill(225, 232, 245);
    stroke(255, 70, 90);
    strokeWeight(1.2);
    beginShape();
    vertex(r * 1.1, 0);
    vertex(r * 0.35, -r * 0.16);
    vertex(-r * 0.05, -r * 0.95);
    vertex(-r * 0.35, -r * 0.95);
    vertex(-r * 0.25, -r * 0.2);
    vertex(-r * 0.7, -r * 0.5);
    vertex(-r * 0.9, -r * 0.5);
    vertex(-r * 0.8, 0);
    vertex(-r * 0.9, r * 0.5);
    vertex(-r * 0.7, r * 0.5);
    vertex(-r * 0.25, r * 0.2);
    vertex(-r * 0.35, r * 0.95);
    vertex(-r * 0.05, r * 0.95);
    vertex(r * 0.35, r * 0.16);
    endShape(CLOSE);

    // cockpit
    drawingContext.shadowBlur = 0;
    noStroke();
    fill(255, 70, 90);
    ellipse(r * 0.45, 0, r * 0.5, r * 0.18);
    pop();

    // vecteur vitesse (en mode debug), comme Vehicle.show()
    if (Vehicle.debug) {
      this.drawVector(this.pos, this.vel.copy().mult(10));
    }
  }
}
