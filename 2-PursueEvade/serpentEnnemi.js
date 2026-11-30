// Tâche 19 (arène) : serpent ennemi, sous-classe de Snake.
// Sa tête a une IA (couche "action selection" de Reynolds) :
// - un serpent PLUS LONG que lui est proche -> il le FUIT (flee) ;
// - un serpent PLUS COURT que lui est proche -> il le CHASSE (seek) pour l'avaler ;
// - sinon il va vers la nourriture la plus proche (arrive), ou se promène (wander).
// Il contourne les obstacles (avoid) et reste dans l'écran (boundaries).
// Ses anneaux suivent la trace de sa tête, comme pour le serpent du joueur.
class SerpentEnnemi extends Snake {
  constructor(x, y, nbAnneaux, espacement, palette) {
    super(x, y, nbAnneaux, espacement);
    // plus lent que le joueur, pour qu'il soit possible de le rattraper
    this.maxSpeed = 3.2;
    this.maxForce = 0.25;
    this.rayonFreinage = 30;
    this.amplitudeOndulation = 0;
    this.palette = palette;
    this.vel = p5.Vector.random2D().mult(2);

    this.rayonDanger = 200;
    this.rayonChasse = 250;
    // ce que fait le serpent (affiché en debug)
    this.etat = 'cherche';
  }

  applyBehaviorsIA(nourritures, autresSerpents, obstacles) {
    let menace = this.plusProche(autresSerpents.filter((s) => s.longueur() > this.longueur()), this.rayonDanger);
    let proie = this.plusProche(autresSerpents.filter((s) => s.longueur() < this.longueur()), this.rayonChasse);

    let force;
    if (menace !== null) {
      this.etat = 'fuit';
      force = this.fuir(menace.pos);
    } else if (proie !== null) {
      this.etat = 'chasse';
      force = this.seek(proie.pos);
    } else {
      let nourriture = this.plusProche(nourritures, Infinity);
      if (nourriture !== null) {
        this.etat = 'mange';
        force = this.arrive(nourriture.pos, this.rayonFreinage);
      } else {
        this.etat = 'erre';
        force = this.wander();
      }
    }
    this.applyForce(force);

    let forceObstacles = this.avoid(obstacles);
    forceObstacles.mult(3);
    this.applyForce(forceObstacles);
    let forceBords = this.boundaries();
    forceBords.mult(3);
    this.applyForce(forceBords);

    // les anneaux suivent la trace de la tête
    this.suivreTrace();
  }

  // l'élément de la liste le plus proche de la tête, à moins de "rayon" (ou null)
  plusProche(liste, rayon) {
    let meilleur = null;
    let record = rayon;
    liste.forEach((element) => {
      let distance = p5.Vector.dist(this.pos, element.pos);
      if (distance < record) {
        record = distance;
        meilleur = element;
      }
    });
    return meilleur;
  }

  // FLEE selon Reynolds : vitesse désirée opposée à la menace, force = désirée - vitesse
  fuir(menace) {
    let vitesseDesiree = p5.Vector.sub(this.pos, menace);
    vitesseDesiree.setMag(this.maxSpeed);
    let force = p5.Vector.sub(vitesseDesiree, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  show() {
    super.show();
    if (Vehicle.debug) {
      push();
      noStroke();
      fill(255, 220);
      textAlign(CENTER, BOTTOM);
      textSize(11);
      text(`${this.etat} (${this.longueur()})`, this.pos.x, this.pos.y - this.r - 8);
      pop();
    }
  }
}
