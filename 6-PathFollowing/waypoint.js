// Un point de passage du chemin EST un Vehicle : immobile par défaut
// (maxSpeed = 0). Quand on le saisit à la souris, il "arrive" vers
// le curseur grâce au comportement arrive() — pas de téléportation.
class Waypoint extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.r = 8;
    this.maxSpeed = 0;
    this.maxForce = 3;
    this.rayonZoneDeFreinage = 40;
    this.selectionne = false;
  }

  saisir() {
    this.selectionne = true;
    this.maxSpeed = 25;
  }

  lacher() {
    this.selectionne = false;
    // maxSpeed = 0 : la vitesse sera ramenée à zéro au prochain update()
    this.maxSpeed = 0;
  }

  contient(x, y) {
    return dist(x, y, this.pos.x, this.pos.y) <= this.r * 2;
  }

  applyBehaviors(positionSouris) {
    if (this.selectionne) {
      this.applyForce(this.arrive(positionSouris));
    }
  }

  show() {
    push();
    stroke(255);
    strokeWeight(2);
    fill(this.selectionne ? '#FFD23F' : '#3A86FF');
    circle(this.pos.x, this.pos.y, this.r * 2);
    pop();
  }
}
