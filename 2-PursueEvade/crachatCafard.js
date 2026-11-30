// Tâche 19 (arène) : crachat tiré par un soldat cafard sur ordre du chef.
// C'est un Vehicle : il vise un anneau du serpent du joueur (seek) pendant 1,5 s.
class CrachatCafard extends Vehicle {
  constructor(x, y, cible) {
    super(x, y);
    this.cible = cible;
    this.r = 4;
    this.maxSpeed = 6;
    this.maxForce = 0.5;
    this.vel = p5.Vector.sub(cible.pos, this.pos).setMag(3);
    this.dureeDeVie = 1500;
    this.naissance = millis();
    this.mort = false;
    this.trainee = [];
  }

  applyBehaviors() {
    this.applyForce(this.seek(this.cible.pos));
  }

  update() {
    super.update();
    this.trainee.push(this.pos.copy());
    if (this.trainee.length > 6) {
      this.trainee.shift();
    }
    if (millis() - this.naissance > this.dureeDeVie) {
      this.mort = true;
    }
  }

  show() {
    push();
    noStroke();
    this.trainee.forEach((point, index) => {
      fill(170, 220, 60, map(index, 0, this.trainee.length, 20, 140));
      circle(point.x, point.y, this.r * 1.2);
    });
    if (Vehicle.design) {
      Vehicle.lueur(10, 'rgba(190, 255, 60, 0.9)', this.pos.x, this.pos.y);
    }
    fill(190, 240, 60);
    circle(this.pos.x, this.pos.y, this.r * 2);
    pop();
  }
}
