// Serpent : sous-classe de Vehicle.
// - Le Snake LUI-MÊME est la tête : il fait arrive() vers la souris.
// - Chaque anneau est un Vehicle qui fait arrive() vers la position de l'anneau
//   précédent (la tête pour le premier anneau), en s'arrêtant à "espacement"
//   pixels de lui (2e paramètre d de arrive, cf. vehicle.js).
class Snake extends Vehicle {
  constructor(x, y, nbAnneaux = 20, espacement = 20) {
    super(x, y);
    // la tête
    this.r = 16;
    this.maxSpeed = 6;
    this.maxForce = 0.4;

    // distance entre deux anneaux
    this.espacement = espacement;

    // les anneaux (des Vehicle), du cou vers la queue
    this.anneaux = [];
    for (let i = 0; i < nbAnneaux; i++) {
      let anneau = new Vehicle(x - (i + 1) * espacement, y);
      // les anneaux doivent pouvoir aller plus vite que la tête pour ne pas décrocher
      anneau.maxSpeed = 10;
      anneau.maxForce = 1.5;
      // petite zone de freinage : l'anneau ne ralentit qu'à l'approche de l'espacement
      // voulu (sinon le serpent s'étire quand il avance)
      anneau.rayonZoneDeFreinage = espacement * 1.5;
      // les anneaux rétrécissent vers la queue
      anneau.r = map(i, 0, nbAnneaux, this.r * 0.9, this.r * 0.35);
      this.anneaux.push(anneau);
    }
  }

  applyBehaviors(cible) {
    // la tête : arrival sur la souris
    let forceTete = this.arrive(cible);
    this.applyForce(forceTete);

    // chaque anneau : arrival sur l'anneau précédent, à "espacement" pixels
    this.anneaux.forEach((anneau, index) => {
      let precedent = index === 0 ? this : this.anneaux[index - 1];
      let force = anneau.arrive(precedent.pos, this.espacement);
      anneau.applyForce(force);
    });
  }

  update() {
    // la tête
    super.update();
    // les anneaux
    this.anneaux.forEach((anneau) => {
      anneau.update();
    });
  }

  show() {
    // le corps, dessiné de la queue vers la tête (la tête passe par-dessus)
    for (let i = this.anneaux.length - 1; i >= 0; i--) {
      let anneau = this.anneaux[i];
      let teinte = map(i, 0, this.anneaux.length, 0, 1);
      push();
      noStroke();
      fill(lerpColor(color(60, 220, 120), color(20, 90, 60), teinte));
      circle(anneau.pos.x, anneau.pos.y, anneau.r * 2);
      pop();
    }

    // la tête, orientée dans le sens du déplacement
    push();
    translate(this.pos.x, this.pos.y);
    if (this.vel.mag() > 0.2) {
      rotate(this.vel.heading());
    }
    noStroke();
    fill(90, 240, 140);
    ellipse(0, 0, this.r * 2.4, this.r * 2);

    // les yeux
    fill(255);
    circle(this.r * 0.4, -this.r * 0.45, this.r * 0.6);
    circle(this.r * 0.4, this.r * 0.45, this.r * 0.6);
    fill(0);
    circle(this.r * 0.5, -this.r * 0.45, this.r * 0.28);
    circle(this.r * 0.5, this.r * 0.45, this.r * 0.28);
    pop();

    // debug : la chaîne des cibles (chaque anneau vise le précédent)
    if (Vehicle.debug) {
      push();
      stroke(255, 255, 255, 120);
      noFill();
      let precedent = this.pos;
      this.anneaux.forEach((anneau) => {
        line(anneau.pos.x, anneau.pos.y, precedent.x, precedent.y);
        precedent = anneau.pos;
      });
      pop();
    }
  }
}
