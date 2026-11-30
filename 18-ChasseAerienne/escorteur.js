// Un escorteur (à partir du niveau 3) : sous-classe d'Avion. Il protège les fugitifs : il
// POURSUIT le joueur (pursue) quand il le voit, sinon il patrouille (wander) ; quand le
// joueur est droit devant lui, il tire un missile (plus lent que ceux du joueur : on peut
// l'esquiver en virant serré).
class Escorteur extends Avion {
  constructor(x, y, z) {
    super(x, y, z, {
      fuselage: color(45, 48, 55), nez: color(200, 40, 40), ailes: color(35, 38, 45), bande: color(200, 40, 40),
    }, 32);
    this.vitesseBase = 6.6;
    this.maxSpeed = this.vitesseBase;
    this.maxForce = 0.26;
    this.vel = p5.Vector.random2D().mult(this.vitesseBase);
    this.vel.z = 0;
    this.recharge = 240;
  }

  // retourne un missile s'il tire (sinon null)
  applyBehaviors(contexte) {
    let joueur = contexte.joueur;
    let d = p5.Vector.dist(this.pos, joueur.pos);
    let force = d < 1500 ? this.pursue(joueur).mult(1.2) : this.wander();
    force.add(this.separation(this.voisins(contexte.escorteurs, 120)).mult(2));
    force.add(this.avoid(contexte.montagnes).mult(4));
    force.add(this.resterDansBoite(contexte.boite, 250).mult(3));
    force.add(this.eviterSol(140).mult(4));
    this.applyForce(force);

    this.recharge = max(0, this.recharge - 1);
    let versJoueur = p5.Vector.sub(joueur.pos, this.pos).normalize();
    if (this.recharge === 0 && d < 800 && this.avant().dot(versJoueur) > 0.95) {
      this.recharge = 300;
      return new Missile(this, joueur, false);
    }
    return null;
  }
}
