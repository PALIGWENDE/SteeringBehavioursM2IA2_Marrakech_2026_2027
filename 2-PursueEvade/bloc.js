// Tâche 10 : un bloc derrière lequel les cibles peuvent se cacher.
// C'est un Vehicle immobile (maxSpeed = 0) : il pourrait devenir mobile plus tard.
// Pour les calculs (vue, collisions, évitement) c'est un cercle de rayon r ;
// il est dessiné comme un bloc aux coins arrondis.
class Bloc extends Vehicle {
  constructor(x, y, r) {
    super(x, y);
    this.r = r;
    this.maxSpeed = 0;
    // Tâche 19 : effets spéciaux (pulsation, onde de choc quand on le percute)
    this.dernierImpact = -Infinity;
    this.dureeImpact = 600;
    this.phase = random(TWO_PI);
  }

  // Tâche 19 : quelque chose vient de percuter le bloc
  impact() {
    this.dernierImpact = millis();
  }

  show() {
    let cote = this.r * 1.6;
    // Tâche 19 : onde de choc qui s'agrandit et s'efface après un impact
    let tempsImpact = millis() - this.dernierImpact;
    if (tempsImpact < this.dureeImpact) {
      let progression = tempsImpact / this.dureeImpact;
      push();
      noFill();
      stroke(255, 120, 60, 255 * (1 - progression));
      strokeWeight(4 * (1 - progression) + 1);
      circle(this.pos.x, this.pos.y, this.r * 2 + progression * this.r * 3);
      pop();
    }
    push();
    rectMode(CENTER);
    if (Vehicle.design) {
      // bloc métallique avec un liseré cyan lumineux qui pulse (rouge juste après un impact)
      let pulsation = (sin(millis() * 0.003 + this.phase) + 1) / 2;
      if (tempsImpact < this.dureeImpact) {
        Vehicle.lueur(30, 'rgba(255, 90, 50, 0.9)', this.pos.x, this.pos.y);
      } else {
        Vehicle.lueur(10 + 14 * pulsation, 'rgba(62, 224, 255, 0.35)', this.pos.x, this.pos.y);
      }
      fill(22, 36, 60);
      stroke(62, 224, 255, 150);
      strokeWeight(2);
      rect(this.pos.x, this.pos.y, cote, cote, this.r * 0.3);
      drawingContext.shadowBlur = 0;
      noFill();
      stroke(62, 224, 255, 50);
      strokeWeight(1);
      rect(this.pos.x, this.pos.y, cote * 0.7, cote * 0.7, this.r * 0.2);
    } else {
      fill(110);
      stroke(200);
      strokeWeight(2);
      rect(this.pos.x, this.pos.y, cote, cote);
    }
    pop();

    if (Vehicle.debug) {
      push();
      noFill();
      stroke(255, 255, 255, 60);
      circle(this.pos.x, this.pos.y, this.r * 2);
      pop();
    }
  }
}
