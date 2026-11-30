// (Classe reprise telle quelle de 10-Boids : base des oiseaux de 16-Labyrinthe, voir oiseau.js.)
// Un poisson du banc : un "boid" de Reynolds, sous-classe de Vehicle.
// Combinaison pondérée (comme flock() du prof en 7-Boids) :
// alignement + cohésion + séparation + confinement (boundaries) + évitement d'obstacles,
// plus la fuite des requins et de la souris (fleeWithTargetRadius du prof)
// et, dans le scénario 3, arrive vers la souris.
class Poisson extends Vehicle {
  constructor(x, y, couleur) {
    super(x, y);
    this.vel.setMag(random(2, 4));
    this.maxSpeed = 5;
    this.maxForce = 0.2;
    this.r = random(6, 14);
    this.couleur = couleur;
    this.phase = random(TWO_PI);
    this.peur = false;
    this.mort = false;
  }

  // reglages : poids et rayons venant du panneau ; menaces = requins + obstacle souris
  applyBehaviors(poissons, obstacles, menaces, cibleSouris, reglages) {
    // voisinage : cohésion sur 2 × perception (comme le prof), les autres sur perception
    let proches = this.voisins(poissons, reglages.perception * 2, reglages.angle);
    let rayon2 = reglages.perception * reglages.perception;
    let voisinsProches = proches.filter((p) => p5.Vector.sub(p.pos, this.pos).magSq() < rayon2);

    let alignement = this.align(voisinsProches).mult(reglages.poidsAlignement);
    let cohesion = this.cohesion(proches).mult(reglages.poidsCohesion);
    let separation = this.separation(voisinsProches).mult(reglages.poidsSeparation);
    let confinement = this.boundaries().mult(reglages.poidsBords);
    let evitement = this.avoid(obstacles).mult(reglages.poidsEvitement);

    this.applyForce(alignement);
    this.applyForce(cohesion);
    this.applyForce(separation);
    this.applyForce(confinement);
    this.applyForce(evitement);

    // fuite : seulement dans le rayon de la menace (+ marge)
    this.peur = false;
    menaces.forEach((menace) => {
      let fuite = this.fleeDansRayon(menace, reglages.margeFuite);
      if (fuite.magSq() > 0) {
        this.peur = true;
        this.applyForce(fuite.mult(reglages.poidsFuite));
      }
    });

    // scénario 3 : le banc suit la souris
    if (cibleSouris !== null) {
      this.applyForce(this.arrive(cibleSouris).mult(reglages.poidsSuivi));
    }
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.heading());
    let L = this.r;

    if (!Vehicle.design) {
      // apparence simple : un triangle
      noStroke();
      fill(this.peur ? color(255, 90, 90) : color(255));
      triangle(-L, -L / 2, -L, L / 2, L, 0);
      pop();
      return;
    }

    // la queue bat plus vite quand le poisson nage vite
    let battement = sin(frameCount * 0.25 * (0.5 + this.vel.mag() / this.maxSpeed) + this.phase) * 0.45;
    noStroke();
    fill(this.couleur);
    push();
    translate(-L * 0.8, 0);
    rotate(battement);
    triangle(0, 0, -L * 0.9, -L * 0.6, -L * 0.9, L * 0.6);
    pop();

    // corps
    ellipse(0, 0, L * 2, L * 1.1);
    // ventre plus clair
    fill(255, 255, 255, 60);
    ellipse(L * 0.1, L * 0.18, L * 1.4, L * 0.45);
    // nageoire dorsale
    fill(0, 0, 0, 50);
    triangle(-L * 0.3, 0, L * 0.2, 0, -L * 0.2, -L * 0.75 * (1 + battement * 0.3));
    // oeil
    fill(255);
    circle(L * 0.55, -L * 0.15, L * 0.38);
    fill(this.peur ? color(200, 0, 0) : color(10));
    circle(L * 0.6, -L * 0.15, L * 0.2);
    pop();
  }
}
