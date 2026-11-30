// L'avion du joueur (le chasseur) : sous-classe d'Avion. Le joueur ne le déplace jamais
// directement : les flèches changent le cap et le tangage VOULUS, qui donnent une vitesse
// désirée ; la force de pilotage = vitesse désirée − vitesse (comme seek), limitée à
// maxForce : l'avion tourne donc en douceur, comme un vrai avion.
class AvionJoueur extends Avion {
  constructor(x, y, z) {
    super(x, y, z, {
      fuselage: color(150, 160, 175), nez: color(60, 65, 75), ailes: color(120, 130, 145), bande: color(40, 110, 230),
    }, 34);
    this.vitesseBase = 7.5;
    this.maxSpeed = this.vitesseBase;
    this.maxForce = 0.38;
    this.vel = createVector(this.vitesseBase, 0, 0);
    this.capVoulu = 0;
    this.tangageVoulu = 0;
    this.recharge = 0;
    this.invincible = 0;
    this.afficherDebug = false;
  }

  // commande = { lacet : -1..1 (gauche / droite), profondeur : -1..1 (descendre / monter), boost }
  piloter(commande) {
    this.capVoulu += commande.lacet * 0.035;
    if (commande.profondeur !== 0) {
      this.tangageVoulu = constrain(this.tangageVoulu + commande.profondeur * 0.025, -0.9, 0.9);
    } else {
      // sans action, l'avion revient doucement à plat
      this.tangageVoulu *= 0.97;
    }
    this.postCombustion = commande.boost;
    this.maxSpeed = this.vitesseBase * (commande.boost ? 1.45 : 1);
    let direction = createVector(cos(this.tangageVoulu) * cos(this.capVoulu), cos(this.tangageVoulu) * sin(this.capVoulu), sin(this.tangageVoulu));
    let vitesseDesiree = direction.mult(this.maxSpeed);
    return p5.Vector.sub(vitesseDesiree, this.vel).limit(this.maxForce);
  }

  applyBehaviors(commande, boite) {
    this.applyForce(this.piloter(commande));
    // murs invisibles du ciel (containment doux)
    this.applyForce(this.resterDansBoite(boite, 200).mult(0.6));
  }

  update() {
    super.update();
    this.recharge = max(0, this.recharge - 1);
    this.invincible = max(0, this.invincible - 1);
  }

  show3D() {
    if (this.invincible > 0 && floor(frameCount / 5) % 2 === 0) {
      return;
    }
    super.show3D();
  }
}
