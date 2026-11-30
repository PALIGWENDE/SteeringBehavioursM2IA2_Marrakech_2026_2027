// Un segment [a, b] du circuit : un mur ou un checkpoint.
// Équivalent de la classe Boundary du professeur (9 et 9b). Ce n'est pas un
// élément animé : c'est le circuit (circuit.js) qui le dessine.
class Bordure {
  constructor(x1, y1, x2, y2) {
    this.a = createVector(x1, y1);
    this.b = createVector(x2, y2);
  }

  midpoint() {
    return createVector((this.a.x + this.b.x) * 0.5, (this.a.y + this.b.y) * 0.5);
  }
}
