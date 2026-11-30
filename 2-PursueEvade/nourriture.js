// Tâche 17 (jeu du serpent) : la nourriture que le serpent mange pour grandir.
// C'est un Vehicle immobile (maxSpeed = 0) : elle pourrait se déplacer plus tard.
class Nourriture extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.r = 10;
    this.maxSpeed = 0;
  }

  show() {
    // elle "respire" pour attirer l'œil
    let pulsation = 1 + 0.15 * sin(millis() * 0.008);
    let rayon = this.r * pulsation;
    push();
    noStroke();
    if (Vehicle.design) {
      Vehicle.lueur(25, 'rgba(255, 200, 60, 0.9)', this.pos.x, this.pos.y);
      fill(255, 200, 60);
      circle(this.pos.x, this.pos.y, rayon * 2);
      drawingContext.shadowBlur = 0;
      fill(255, 245, 200);
      circle(this.pos.x - rayon * 0.3, this.pos.y - rayon * 0.3, rayon * 0.6);
    } else {
      fill(230, 40, 40);
      circle(this.pos.x, this.pos.y, rayon * 2);
    }
    pop();
  }
}
