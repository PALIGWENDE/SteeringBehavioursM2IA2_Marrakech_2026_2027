// Le voleur (le joueur) : sous-classe de Souris (9-SourisChats), donc de Vehicle.
// Il a le rôle de la proie. Le joueur ne le déplace jamais directement : les flèches
// donnent une VITESSE DÉSIRÉE (vers son cap), et la force de pilotage = vitesse désirée
// − vitesse (comme seek), limitée à maxForce. Il évite les murs (containment), il est
// arrêté par les murs et les plots, et étourdi par les drones.
class Voleur extends Souris {
  constructor(x, y, taille) {
    super(x, y, 0, color(60, 200, 255));
    this.taille = taille;
    this.r = taille * 0.2;
    this.vitesseNormale = taille * 0.075;
    this.maxSpeed = this.vitesseNormale;
    this.maxForce = this.vitesseNormale * 0.2;
    this.vel = createVector(0, 0);
    this.cap = 0;
    this.vitesseRotation = 0.065;
    this.sprint = 0;
    this.rechargeSprint = 0;
    this.etourdi = 0;
    this.invincible = 0;
    this.marche = 0;
    this.cache = false;
    this.tenue = {
      haut: color(30, 30, 35), bas: color(40, 40, 60), peau: color(235, 190, 150),
      rayures: color(240), masque: true, chapeau: 'bonnet', couleurChapeau: color(25), sac: true,
    };
  }

  // force de pilotage vers la direction demandée (vecteur de longueur 0 à 1)
  piloter(direction) {
    let vitesseDesiree = p5.Vector.mult(direction, this.maxSpeed);
    let force = p5.Vector.sub(vitesseDesiree, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // commande = { tourner, avancer } (vue poursuite) ou { absolue: vecteur } (vue de dessus)
  applyBehaviors(commande, labyrinthe, policiers) {
    let direction;
    if (commande.absolue) {
      direction = commande.absolue.copy();
      if (direction.magSq() > 0) {
        direction.normalize();
      }
      if (this.vel.magSq() > 0.2) {
        let ecart = this.vel.heading() - this.cap;
        this.cap += atan2(sin(ecart), cos(ecart)) * 0.25;
      }
    } else {
      this.cap += commande.tourner * this.vitesseRotation;
      let avance = commande.avancer > 0 ? 1 : (commande.avancer < 0 ? -0.6 : 0);
      direction = p5.Vector.fromAngle(this.cap).mult(avance);
    }
    this.applyForce(this.piloter(direction));
    this.applyForce(this.eviterMurs(labyrinthe, this.taille * 0.12));
    this.peur = policiers.some((p) => p.chasse && p5.Vector.dist(p.pos, this.pos) < this.taille * 2.5);
  }

  sprinter() {
    if (this.rechargeSprint === 0 && this.etourdi === 0) {
      this.sprint = 28;
      this.rechargeSprint = 180;
    }
  }

  // touché par un drone : ébloui 1 s et repoussé (flee)
  etourdir(obstacle) {
    if (this.etourdi > 0 || this.invincible > 0) {
      return false;
    }
    this.etourdi = 60;
    this.applyForce(this.flee(obstacle.pos).mult(6));
    return true;
  }

  update(labyrinthe, obstacles) {
    this.sprint = max(0, this.sprint - 1);
    this.rechargeSprint = max(0, this.rechargeSprint - 1);
    this.etourdi = max(0, this.etourdi - 1);
    this.invincible = max(0, this.invincible - 1);
    let facteur = (this.sprint > 0 ? 1.8 : 1) * (this.etourdi > 0 ? 0.35 : 1);
    this.maxSpeed = this.vitesseNormale * facteur;
    this.maxForce = this.vitesseNormale * (this.sprint > 0 ? 0.45 : 0.2);
    super.update();
    this.collisionMurs(labyrinthe);
    obstacles.forEach((o) => {
      if (!o.mobile) {
        this.collisionCercle(o);
      }
    });
    this.marche += this.vel.mag() * 0.12;
  }

  angleAffiche() {
    return this.cap;
  }

  show3D() {
    // monté dans le fourgon : on ne le voit plus
    if (this.cache) {
      return;
    }
    // clignote quand il est invincible (juste après une arrestation)
    if (this.invincible > 0 && floor(frameCount / 5) % 2 === 0) {
      return;
    }
    push();
    translate(this.pos.x, this.pos.y, 0);
    rotateZ(this.cap);
    dessinerHumain(this.r, this.tenue, this.marche);
    pop();
    // étoiles qui tournent quand il est ébloui
    if (this.etourdi > 0) {
      push();
      noStroke();
      fill(255, 230, 60);
      for (let i = 0; i < 3; i++) {
        let a = frameCount * 0.15 + i * TWO_PI / 3;
        push();
        translate(this.pos.x + cos(a) * this.r, this.pos.y + sin(a) * this.r, this.r * 3.6);
        sphere(this.r * 0.15, 5, 3);
        pop();
      }
      pop();
    }
    // « ! » rouge au-dessus de la tête quand un policier le chasse de près
    if (this.peur) {
      push();
      translate(0, 0, this.r * 1.6);
      this.dessinerAlerte3D(color(255, 80, 80));
      pop();
    }
  }
}
