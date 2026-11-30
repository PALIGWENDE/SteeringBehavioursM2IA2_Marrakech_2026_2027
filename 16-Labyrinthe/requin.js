// (Classe reprise telle quelle de 10-Boids : base du faucon de 16-Labyrinthe, voir faucon.js.)
// Le requin prédateur (comme en 7-Boids chez le prof), sous-classe de Vehicle :
// - wander en permanence ;
// - si le poisson le plus proche est à moins du rayon de détection : seek × 7 vers lui ;
// - s'il l'atteint, il le mange et grossit.
// Bords en tore (edges du prof).
class Requin extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.r = 30;
    this.rMax = 70;
    this.maxSpeed = 7;
    this.maxForce = 0.5;
    this.rayonDetection = 70;
    this.poidsWander = 1;
    this.poidsChasse = 7;
    this.enChasse = false;
    this.proie = null;
    this.phase = random(TWO_PI);
    this.momentRepas = -10000;
    // après un repas, le requin digère : il erre sans chasser
    this.dureeDigestion = 1000;
  }

  enDigestion() {
    return millis() - this.momentRepas < this.dureeDigestion;
  }

  // retourne le poisson mangé (ou null)
  applyBehaviors(poissons, bruitages) {
    this.applyForce(this.wander().mult(this.poidsWander));

    this.enChasse = false;
    if (this.enDigestion()) {
      return null;
    }
    this.proie = this.lePlusProche(poissons);
    if (this.proie === null) {
      return null;
    }
    let d = p5.Vector.dist(this.pos, this.proie.pos);
    if (d < this.rayonDetection) {
      this.enChasse = true;
      bruitages.jouer('attaque', false);
      this.applyForce(this.seek(this.proie.pos).mult(this.poidsChasse));
    }
    // la gueule est à l'avant du requin
    let gueule = p5.Vector.add(this.pos, this.vel.copy().setMag(this.r * 0.7));
    if (p5.Vector.dist(gueule, this.proie.pos) < this.r * 0.45 + this.proie.r * 0.5) {
      this.proie.mort = true;
      this.r = min(this.r + 1, this.rMax);
      this.momentRepas = millis();
      bruitages.jouer('mange', true);
      bruitages.jouer('aie', true);
      return this.proie;
    }
    return null;
  }

  show() {
    if (Vehicle.debug) {
      push();
      noFill();
      stroke(this.enChasse ? color(255, 80, 80) : this.enDigestion() ? color(120, 120, 255) : color(255, 230, 0));
      circle(this.pos.x, this.pos.y, this.rayonDetection * 2);
      if (this.enChasse) {
        line(this.pos.x, this.pos.y, this.proie.pos.x, this.proie.pos.y);
      }
      pop();
    }

    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.heading());
    let L = this.r;

    if (!Vehicle.design) {
      noStroke();
      fill(this.enChasse ? color(255, 80, 80) : color(160));
      triangle(-L, -L / 2, -L, L / 2, L, 0);
      pop();
      return;
    }

    let battement = sin(frameCount * 0.18 + this.phase) * 0.35;
    noStroke();

    // queue en croissant
    push();
    translate(-L * 0.95, 0);
    rotate(battement);
    fill(95, 105, 120);
    triangle(0, 0, -L * 0.55, -L * 0.6, -L * 0.25, 0);
    triangle(0, 0, -L * 0.45, L * 0.45, -L * 0.25, 0);
    pop();

    // nageoires pectorales
    fill(85, 95, 110);
    triangle(L * 0.1, L * 0.2, -L * 0.25, L * 0.75, -L * 0.15, L * 0.15);
    triangle(L * 0.1, -L * 0.2, -L * 0.25, -L * 0.75, -L * 0.15, -L * 0.15);

    // corps fuselé
    fill(110, 122, 138);
    beginShape();
    vertex(L * 1.05, 0);
    bezierVertex(L * 0.8, -L * 0.42, -L * 0.3, -L * 0.42, -L, 0);
    bezierVertex(-L * 0.3, L * 0.42, L * 0.8, L * 0.42, L * 1.05, 0);
    endShape(CLOSE);
    // ventre blanc
    fill(225, 230, 236);
    beginShape();
    vertex(L * 1.0, L * 0.02);
    bezierVertex(L * 0.7, L * 0.3, -L * 0.2, L * 0.3, -L * 0.8, L * 0.06);
    bezierVertex(-L * 0.2, L * 0.12, L * 0.6, L * 0.12, L * 1.0, L * 0.02);
    endShape(CLOSE);
    // aileron dorsal (vu de dessus : une arête sombre)
    fill(70, 80, 95);
    ellipse(-L * 0.05, 0, L * 0.7, L * 0.12);

    // yeux, rouges en chasse
    fill(this.enChasse ? color(255, 40, 40) : color(15));
    circle(L * 0.72, -L * 0.17, L * 0.11);
    circle(L * 0.72, L * 0.17, L * 0.11);

    // gueule ouverte juste après un repas
    if (millis() - this.momentRepas < 300) {
      fill(170, 20, 30);
      arc(L * 1.0, 0, L * 0.35, L * 0.3, HALF_PI, PI + HALF_PI, PIE);
    }
    pop();
  }
}
