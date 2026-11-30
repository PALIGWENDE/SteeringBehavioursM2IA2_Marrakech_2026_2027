// Un chat (classe reprise de 9-SourisChats) : sous-classe de Vehicle.
// 16-Labyrinthe (voleurs et policiers) : Policier en hérite (rôle du prédateur : il rôde,
// voit dans un arc, poursuit) ; ajout de regler(), voitLaCible(), forcesCommunes(), update(labyrinthe).
// Comportement d'origine (couche "action selection" de Reynolds) :
// - il RÔDE (wander) tant qu'il ne voit pas de souris ;
// - dès qu'une souris entre dans son champ de vision (arc devant lui), il la
//   POURSUIT (pursuit : seek de sa position future) à sa vitesse de chasse ;
// - s'il la touche, il la mange, puis fait la SIESTE 2 s (immobile) ;
// - il garde ses distances avec les autres chats (séparation) et reste dans la pièce.
// Il va plus vite que les souris mais tourne moins bien (maxForce plus faible) :
// une souris peut lui échapper en faisant un crochet.
class Chat extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.r = 16;
    this.vitesseRode = 1.5;
    this.vitesseChasse = 4.6;
    this.maxSpeed = this.vitesseRode;
    this.maxForce = 0.12;
    this.vel.mult(this.vitesseRode);
    this.rayonVision = 220;
    this.angleVision = 160;
    this.proie = null;
    this.finSieste = 0;
    this.distanceCercle = 80;
    this.wanderRadius = 30;
    this.nbMangees = 0;

    this.chasse = false;
    this.voitCible = false;
  }

  // tailles et vitesses à l'échelle du labyrinthe (taille = côté d'une case)
  regler(taille, vitesse) {
    this.r = taille * 0.27;
    this.vitesseChasse = vitesse;
    this.vitesseRode = vitesse * 0.6;
    this.maxSpeed = this.vitesseRode;
    // comme en 9 : le chat tourne moins bien que la souris (maxForce plus faible)
    this.maxForce = vitesse * 0.15;
    this.vel = createVector(0, 0);
    this.rayonVision = taille * 5;
    this.distanceCercle = taille;
    this.wanderRadius = taille * 0.4;
    this.rayonFreinage = taille * 1.5;
  }

  // la cible est-elle dans son voisinage (cercle ou arc, Reynolds) ET pas cachée par un mur ?
  voitLaCible(cible, labyrinthe, rayon, angle) {
    return this.voisins([cible], rayon, angle).length > 0 && labyrinthe.voit(this.pos, cible.pos);
  }

  // forces que tous les prédateurs ajoutent : murs (containment), séparation entre eux,
  // évitement des obstacles (avoid du prof)
  forcesCommunes(contexte) {
    let taille = contexte.labyrinthe.taille;
    this.applyForce(this.eviterMurs(contexte.labyrinthe, taille * 0.3).mult(2.5));
    this.applyForce(this.separation(this.voisins(contexte.policiers, taille * 0.9)).mult(1.2));
    this.applyForce(this.avoid(contexte.obstacles).mult(2));
  }

  update(labyrinthe, obstacles) {
    super.update();
    this.collisionMurs(labyrinthe);
    obstacles.forEach((o) => {
      if (!o.mobile) {
        this.collisionCercle(o);
      }
    });
  }

  dort() {
    return millis() < this.finSieste;
  }

  // renvoie la souris mangée (ou null)
  applyBehaviors(souris, chats) {
    if (this.dort()) {
      this.vel.mult(0.9);
      return null;
    }

    // garder sa proie si elle est encore vivante et pas trop loin, sinon en chercher une
    if (this.proie !== null && (this.proie.mort || p5.Vector.dist(this.pos, this.proie.pos) > this.rayonVision * 1.3)) {
      this.proie = null;
    }
    if (this.proie === null) {
      let visibles = this.voisins(souris, this.rayonVision, this.angleVision);
      let record = Infinity;
      visibles.forEach((s) => {
        let d = p5.Vector.dist(this.pos, s.pos);
        if (d < record) {
          record = d;
          this.proie = s;
        }
      });
    }

    if (this.proie !== null) {
      this.maxSpeed = this.vitesseChasse;
      this.applyForce(this.pursue(this.proie));
    } else {
      this.maxSpeed = this.vitesseRode;
      this.applyForce(this.wander());
    }
    this.applyForce(this.separation(this.voisins(chats, 60, 360), 60).mult(1.5));
    this.applyForce(this.boundaries().mult(3));

    // la proie est attrapée
    if (this.proie !== null && p5.Vector.dist(this.pos, this.proie.pos) < this.r + this.proie.r) {
      let mangee = this.proie;
      mangee.mort = true;
      this.proie = null;
      this.nbMangees += 1;
      this.finSieste = millis() + 2000;
      return mangee;
    }
    return null;
  }

  show() {
    let r = this.r;
    if (Vehicle.debug) {
      this.dessinerVoisinage(this.rayonVision, this.angleVision,
        this.proie !== null ? color(255, 80, 80, 30) : color(255, 200, 80, 18));
      if (this.proie !== null) {
        push();
        stroke(255, 80, 80, 160);
        line(this.pos.x, this.pos.y, this.proie.pos.x, this.proie.pos.y);
        let futur = this.positionFuture(this.proie);
        noStroke();
        fill(0, 255, 0);
        circle(futur.x, futur.y, 6);
        pop();
      }
    }

    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.magSq() > 0.01 ? this.vel.heading() : 0);

    // queue
    noFill();
    stroke(Vehicle.design ? color(220, 130, 40) : color(200, 120, 40));
    strokeWeight(4);
    let balancement = sin(frameCount * 0.15) * r * 0.6;
    bezier(-r, 0, -r * 1.6, balancement, -r * 2, -balancement, -r * 2.4, balancement);

    // corps
    noStroke();
    fill(Vehicle.design ? color(235, 145, 50) : color(210, 130, 50));
    ellipse(0, 0, r * 2.4, r * 1.6);
    // rayures
    fill(170, 90, 25);
    for (let i = -1; i <= 1; i++) {
      rect(i * r * 0.5 - r * 0.08, -r * 0.75, r * 0.16, r * 1.5, 2);
    }
    // tête et oreilles
    fill(Vehicle.design ? color(240, 155, 60) : color(215, 135, 55));
    circle(r * 1.15, 0, r * 1.3);
    triangle(r * 0.8, -r * 0.5, r * 1.1, -r * 0.95, r * 1.35, -r * 0.45);
    triangle(r * 0.8, r * 0.5, r * 1.1, r * 0.95, r * 1.35, r * 0.45);
    // yeux (fermés pendant la sieste)
    if (this.dort()) {
      stroke(40);
      strokeWeight(1.5);
      line(r * 1.3, -r * 0.3, r * 1.45, -r * 0.25);
      line(r * 1.3, r * 0.3, r * 1.45, r * 0.25);
    } else {
      noStroke();
      fill(120, 220, 80);
      ellipse(r * 1.35, -r * 0.28, r * 0.32, r * 0.24);
      ellipse(r * 1.35, r * 0.28, r * 0.32, r * 0.24);
      fill(0);
      ellipse(r * 1.38, -r * 0.28, r * 0.08, r * 0.2);
      ellipse(r * 1.38, r * 0.28, r * 0.08, r * 0.2);
    }
    pop();

    if (this.dort()) {
      push();
      noStroke();
      fill(255, 255, 255, 200);
      textSize(14);
      text('z z z', this.pos.x + r, this.pos.y - r - 4);
      pop();
    }
  }
}
