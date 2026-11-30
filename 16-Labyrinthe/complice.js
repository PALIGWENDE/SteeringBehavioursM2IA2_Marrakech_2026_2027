// Un complice caché (bonus) : sous-classe de Souris (9-SourisChats), donc de Vehicle.
// Tant qu'on ne l'a pas trouvé, il fait les cent pas (wander). Quand le voleur le touche,
// il le SUIT : ARRIVE juste derrière lui s'il le voit, sinon il suit le champ de flux
// vers lui ; SÉPARATION avec les autres ; EVADE des policiers proches (comme les souris
// fuient les chats en 9). Un policier qui le touche l'arrête.
class Complice extends Souris {
  constructor(x, y, taille, vitesse) {
    super(x, y, 1, color(255, 215, 80));
    this.taille = taille;
    this.r = taille * 0.16;
    this.vitesseNormale = vitesse * 0.95;
    this.vitessePanique = vitesse * 1.15;
    this.maxSpeed = this.vitesseNormale;
    this.maxForce = vitesse * 0.25;
    this.vel = createVector(0, 0);
    this.distanceCercle = taille * 0.6;
    this.wanderRadius = taille * 0.3;
    this.rayonFreinage = taille;
    this.suit = false;
    this.marche = 0;
    this.tenue = {
      haut: color(230, 120, 30), bas: color(40, 40, 60), peau: color(200, 150, 110),
      rayures: color(250, 230, 200), masque: true, chapeau: 'bonnet', couleurChapeau: color(120, 30, 30), sac: false,
    };
  }

  applyBehaviors(contexte, complices) {
    let lab = contexte.labyrinthe;
    let voleur = contexte.joueur;
    if (!this.suit) {
      this.maxSpeed = this.vitesseNormale * 0.25;
      this.applyForce(this.wander().mult(0.6));
      this.applyForce(this.eviterMurs(lab, this.taille * 0.25).mult(2));
      return;
    }

    let proches = contexte.policiers.filter((p) => p5.Vector.dist(this.pos, p.pos) < this.taille * 1.5);
    this.peur = proches.length > 0;
    this.maxSpeed = this.peur ? this.vitessePanique : this.vitesseNormale;
    proches.forEach((p) => this.applyForce(this.evade(p).mult(1.5)));

    let derriere = p5.Vector.fromAngle(voleur.cap + PI).mult(this.taille * 0.6).add(voleur.pos);
    let force = lab.voit(this.pos, voleur.pos) ? this.arrive(derriere) : this.suivreChamp(lab, contexte.champJoueur);
    this.applyForce(force !== null ? force : this.arrive(derriere));
    this.applyForce(this.separation(this.voisins(complices.concat([voleur]), this.taille * 0.45)).mult(1.5));
    this.applyForce(this.eviterMurs(lab, this.taille * 0.15).mult(1.5));
  }

  update(labyrinthe, obstacles) {
    super.update();
    this.collisionMurs(labyrinthe);
    obstacles.forEach((o) => {
      if (!o.mobile) {
        this.collisionCercle(o);
      }
    });
    this.marche += this.vel.mag() * 0.15;
  }

  show3D() {
    push();
    translate(this.pos.x, this.pos.y, 0);
    rotateZ(this.angleAffiche());
    dessinerHumain(this.r, this.tenue, this.marche);
    pop();
    // pas encore trouvé : anneau jaune au sol qui pulse
    if (!this.suit) {
      push();
      noFill();
      stroke(255, 215, 80);
      strokeWeight(2);
      translate(0, 0, 1);
      circle(this.pos.x, this.pos.y, this.taille * (0.6 + 0.15 * sin(frameCount * 0.1)));
      pop();
    }
  }
}
