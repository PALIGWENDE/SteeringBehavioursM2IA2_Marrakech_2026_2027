// Une montagne : sous-classe de Vehicle, immobile (maxSpeed = 0), comme les obstacles du prof.
// C'est un cône (rayon à la base, hauteur) avec un sommet enneigé. Les avions l'évitent
// (avoid) ; les fugitifs malins se cachent derrière (hide). La toucher = s'écraser.
class Montagne extends Vehicle {
  constructor(x, y, rayon, hauteur) {
    super(x, y, 0);
    this.vel = createVector(0, 0, 0);
    this.maxSpeed = 0;
    this.rayon = rayon;
    this.hauteur = hauteur;
    this.r = rayon;
    this.teinte = random(-15, 15);
  }

  // rayon du cône à l'altitude z (0 au-dessus du sommet)
  rayonA(z) {
    return z >= this.hauteur ? 0 : this.rayon * (1 - max(0, z) / this.hauteur);
  }

  // un point (x, y, z) est-il dans la montagne ?
  contient(p) {
    let dx = p.x - this.pos.x;
    let dy = p.y - this.pos.y;
    return sqrt(dx * dx + dy * dy) < this.rayonA(p.z);
  }

  show3D() {
    push();
    noStroke();
    translate(this.pos.x, this.pos.y, this.hauteur / 2);
    // la pointe du cône de p5 est vers +y : rotateX(HALF_PI) la met vers le haut (+z)
    rotateX(HALF_PI);
    fill(110 + this.teinte, 100 + this.teinte, 90 + this.teinte);
    cone(this.rayon, this.hauteur, 14, 1, false);
    // neige au sommet
    translate(0, this.hauteur * 0.3, 0);
    fill(245);
    cone(this.rayon * 0.43, this.hauteur * 0.4, 14, 1, false);
    pop();
  }
}
