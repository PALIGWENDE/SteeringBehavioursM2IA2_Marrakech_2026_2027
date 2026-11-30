// Une souris (classe reprise de 9-SourisChats) : sous-classe de Vehicle.
// 16-Labyrinthe (voleurs et policiers) : Voleur et Complice en héritent (rôle de la proie :
// elle fuit le prédateur) ; ajout de angleAffiche() et dessinerAlerte3D().
// Elle vit en groupe (flocking de Reynolds) :
// - SÉPARATION avec toutes les souris proches (on ne se marche pas dessus) ;
// - ALIGNEMENT et COHÉSION avec les voisines de SON groupe (cercle ou arc de vision) ;
// - WANDER léger pour que le groupe se promène ;
// - EVASION (fuite de la position future) de tout chat dans la distance de panique,
//   en accélérant (vitessePanique) ;
// - BOUNDARIES pour rester dans la pièce.
class Souris extends Vehicle {
  constructor(x, y, groupe, couleur) {
    super(x, y);
    this.groupe = groupe;
    this.couleur = couleur;
    this.r = 7;
    this.vitesseNormale = 2.2;
    this.vitessePanique = 4;
    this.maxSpeed = this.vitesseNormale;
    this.maxForce = 0.25;
    this.vel.mult(this.vitesseNormale);
    this.peur = false;
    this.mort = false;
    this.derniersVoisins = [];
  }

  // reglages : { rayon, angle, poidsSeparation, poidsAlignement, poidsCohesion,
  //              poidsFuite, poidsWander, distancePanique, distanceSeparation }
  applyBehaviors(toutesLesSouris, chats, reglages) {
    let memeGroupe = toutesLesSouris.filter((s) => s.groupe === this.groupe);
    let voisinsGroupe = this.voisins(memeGroupe, reglages.rayon, reglages.angle);
    let voisinsProches = this.voisins(toutesLesSouris, reglages.distanceSeparation, 360);
    this.derniersVoisins = voisinsGroupe;

    // fuite des chats proches (avant tout le reste : c'est elle qui fixe la vitesse max)
    let chatsProches = chats.filter((chat) => p5.Vector.dist(this.pos, chat.pos) < reglages.distancePanique);
    this.peur = chatsProches.length > 0;
    this.maxSpeed = this.peur ? this.vitessePanique : this.vitesseNormale;
    chatsProches.forEach((chat) => {
      this.applyForce(this.evade(chat).mult(reglages.poidsFuite));
    });

    this.applyForce(this.separation(voisinsProches, reglages.distanceSeparation).mult(reglages.poidsSeparation));
    this.applyForce(this.align(voisinsGroupe).mult(reglages.poidsAlignement));
    this.applyForce(this.cohesion(voisinsGroupe).mult(reglages.poidsCohesion));
    this.applyForce(this.wander().mult(reglages.poidsWander));
    this.applyForce(this.boundaries().mult(3));
  }

  show() {
    let r = this.r;
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.heading());

    // queue qui ondule
    noFill();
    stroke(170, 140, 140);
    strokeWeight(1.5);
    let ondulation = sin(frameCount * 0.3 + this.pos.x * 0.1) * r * 0.5;
    bezier(-r, 0, -r * 2, ondulation, -r * 2.6, -ondulation, -r * 3.4, ondulation * 0.5);

    // corps
    noStroke();
    fill(Vehicle.design ? color(150, 150, 160) : color(170));
    ellipse(0, 0, r * 2.4, r * 1.5);
    // oreilles roses
    fill(240, 170, 180);
    circle(r * 0.4, -r * 0.65, r * 0.75);
    circle(r * 0.4, r * 0.65, r * 0.75);
    // museau et yeux
    fill(240, 170, 180);
    circle(r * 1.2, 0, r * 0.35);
    fill(0);
    circle(r * 0.75, -r * 0.3, r * 0.25);
    circle(r * 0.75, r * 0.3, r * 0.25);
    // collier de la couleur du groupe
    fill(this.couleur);
    rect(r * 0.05, -r * 0.6, r * 0.2, r * 1.2);
    pop();

    if (this.peur) {
      push();
      noStroke();
      fill(255, 80, 80);
      textAlign(CENTER, BOTTOM);
      textSize(11);
      text('!', this.pos.x, this.pos.y - r - 2);
      pop();
    }
  }

  // angle d'affichage : celui de la vitesse (on garde le dernier quand elle s'arrête)
  angleAffiche() {
    if (this.vel.magSq() > 0.05) {
      this.dernierAngle = this.vel.heading();
    }
    return this.dernierAngle || 0;
  }

  // le « ! » de la souris qui a peur, au-dessus de sa tête
  dessinerAlerte3D(couleur) {
    let r = this.r;
    push();
    translate(this.pos.x, this.pos.y, r * 2.6);
    noStroke();
    fill(couleur);
    box(r * 0.22, r * 0.22, r * 0.7);
    translate(0, 0, -r * 0.65);
    sphere(r * 0.13, 6, 4);
    pop();
  }
}
