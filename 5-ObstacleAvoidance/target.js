// La cible EST un Vehicle : elle ne se téléporte pas sous la souris,
// elle y "arrive" grâce au comportement arrive().
class Target extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.r = 12;
    this.maxSpeed = 12;
    this.maxForce = 1.5;
    this.rayonZoneDeFreinage = 80;
  }

  applyBehaviors(positionSouris) {
    this.applyForce(this.arrive(positionSouris));
  }

  show() {
    push();
    stroke(255);
    strokeWeight(2);
    fill('#F063A4');
    circle(this.pos.x, this.pos.y, this.r * 2);
    pop();
  }
}
