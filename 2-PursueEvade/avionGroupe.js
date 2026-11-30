// Tâche 22 : un avion qui vole en groupe (scénarios 4 Alignement et 5 Cohésion).
// Sous-classe d'Avion (même dessin). Ses forces, pondérées puis additionnées :
// ALIGNEMENT (vitesse moyenne des voisins), COHÉSION (barycentre des voisins),
// SÉPARATION (ne pas se rentrer dedans). Les voisins sont détectés dans un cercle
// ou dans un arc de cercle devant l'avion (cf. Vehicle.voisins).
// Un avion peut être DISTRAIT : il quitte le groupe quelques secondes (seek d'un
// point au loin), puis les comportements de groupe le font revenir.
class AvionGroupe extends Avion {
  constructor(x, y) {
    super(x, y);
    this.r = 14;
    this.maxSpeed = 3;
    this.maxForce = 0.08;
    this.vel = p5.Vector.random2D().mult(2);
    this.distrait = false;
    this.finDistraction = 0;
    this.pointDistraction = null;
    // gardés pour le debug
    this.derniersVoisins = [];
  }

  // l'avion part à 45° de sa route pendant "duree" ms. Il reste ainsi à portée de
  // ses voisins (rayon du voisinage), sinon la cohésion de Reynolds, qui n'agit
  // que sur les voisins, ne pourrait pas le ramener.
  distraire(duree) {
    this.distrait = true;
    this.finDistraction = millis() + duree;
    let ecart = this.vel.copy().setMag(400).rotate(random([QUARTER_PI, -QUARTER_PI]));
    this.pointDistraction = p5.Vector.add(this.pos, ecart);
    this.pointDistraction.x = constrain(this.pointDistraction.x, 60, width - 60);
    this.pointDistraction.y = constrain(this.pointDistraction.y, 60, height - 60);
  }

  // reglages : { rayon, angle, poidsAlignement, poidsCohesion, poidsSeparation, distanceSeparation }
  applyBehaviors(groupe, reglages) {
    if (this.distrait && millis() > this.finDistraction) {
      this.distrait = false;
    }

    let voisins = this.voisins(groupe, reglages.rayon, reglages.angle);
    this.derniersVoisins = voisins;

    if (this.distrait) {
      // distrait : il ignore le groupe et file vers son point
      this.applyForce(this.seek(this.pointDistraction));
    } else {
      let alignement = this.align(voisins);
      alignement.mult(reglages.poidsAlignement);
      this.applyForce(alignement);

      let cohesion = this.cohesion(voisins);
      cohesion.mult(reglages.poidsCohesion);
      this.applyForce(cohesion);

      let separation = this.separation(voisins, reglages.distanceSeparation);
      separation.mult(reglages.poidsSeparation);
      this.applyForce(separation);
    }

    // rester dans l'écran
    let bords = this.boundaries();
    bords.mult(2);
    this.applyForce(bords);
  }

  show(reglages) {
    if (Vehicle.debug) {
      this.dessinerVoisinage(reglages.rayon, reglages.angle,
        this.distrait ? color(255, 80, 80, 25) : color(62, 224, 255, 18));
      push();
      stroke(62, 224, 255, 80);
      this.derniersVoisins.forEach((voisin) => line(this.pos.x, this.pos.y, voisin.pos.x, voisin.pos.y));
      pop();
    }
    super.show();
    if (this.distrait) {
      push();
      noStroke();
      fill(255, 90, 90);
      textAlign(CENTER, BOTTOM);
      textSize(13);
      text('distrait !', this.pos.x, this.pos.y - this.r - 6);
      if (Vehicle.debug && this.pointDistraction !== null) {
        noFill();
        stroke(255, 90, 90, 120);
        circle(this.pointDistraction.x, this.pointDistraction.y, 12);
      }
      pop();
    }
  }
}
