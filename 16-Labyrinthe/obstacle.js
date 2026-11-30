// Un obstacle EST un Vehicle (classe du prof, 5-ObstacleAvoidance) : immobile par défaut
// (maxSpeed = 0), il peut devenir mobile (wander) sans rien changer au reste du code.
// 16-Labyrinthe : fixe = plot de chantier (bloque le passage, les policiers l'évitent
// avec avoid) ; mobile = drone de surveillance qui se promène dans sa place en évitant les
// murs (il éblouit le voleur s'il le touche) ; ajout de show3D().
class Obstacle extends Vehicle {
  constructor(x, y, r, couleur = '#2E8B57') {
    super(x, y);
    this.r = r;
    this.couleur = couleur;
    this.vel = createVector(0, 0);
    this.maxSpeed = 0;
    this.maxForce = 0.05;
    this.mobile = false;
    this.salle = null;

    // wander plus doux que pour les vaisseaux
    this.distanceCercle = 60;
    this.wanderRadius = 30;
    this.displaceRange = 0.2;
  }

  rendreMobile(mobile, taille, salle = null) {
    this.mobile = mobile;
    this.maxSpeed = mobile ? taille * 0.035 : 0;
    this.maxForce = taille * 0.004;
    this.salle = salle;
    this.distanceCercle = taille * 0.8;
    this.wanderRadius = taille * 0.4;
    if (mobile) {
      // petite impulsion de départ dans une direction au hasard
      this.applyForce(p5.Vector.random2D().mult(this.maxSpeed));
    }
  }

  applyBehaviors(labyrinthe, obstacles) {
    if (!this.mobile) {
      return;
    }
    this.applyForce(this.wander());
    this.applyForce(this.eviterMurs(labyrinthe, labyrinthe.taille * 0.2).mult(3));
    this.applyForce(this.separation(this.voisins(obstacles, this.r * 3)));
    // rester dans sa place : si on en sort, seek de son centre
    if (this.salle !== null) {
      let zone = labyrinthe.rectangleSalle(this.salle);
      let marge = labyrinthe.taille * 0.3;
      if (this.pos.x < zone.x + marge || this.pos.x > zone.x + zone.w - marge ||
          this.pos.y < zone.y + marge || this.pos.y > zone.y + zone.h - marge) {
        this.applyForce(this.seek(createVector(zone.x + zone.w / 2, zone.y + zone.h / 2)).mult(2));
      }
    }
  }

  update(labyrinthe) {
    if (!this.mobile) {
      return;
    }
    super.update();
    this.collisionMurs(labyrinthe);
  }

  show() {
    push();
    fill(this.couleur);
    stroke(255);
    strokeWeight(2);
    circle(this.pos.x, this.pos.y, this.r * 2);
    pop();
  }

  show3D() {
    push();
    noStroke();
    if (this.mobile) {
      this.dessinerDrone();
    } else {
      this.dessinerPlot();
    }
    pop();
  }

  // plot de chantier : socle carré, cône orange à bandes blanches
  dessinerPlot() {
    let r = this.r;
    translate(this.pos.x, this.pos.y, 0);
    fill(40);
    push();
    translate(0, 0, r * 0.08);
    box(r * 2, r * 2, r * 0.16);
    pop();
    let etages = [[0.9, 0.55, this.couleur], [0.65, 0.55, color(255)], [0.45, 0.55, this.couleur], [0.25, 0.45, color(255)]];
    let z = r * 0.16;
    etages.forEach(([rayon, hauteur, couleur]) => {
      push();
      translate(0, 0, z + hauteur * r / 2);
      rotateX(HALF_PI);
      fill(couleur);
      cylinder(rayon * r, hauteur * r, 12, 1);
      pop();
      z += hauteur * r;
    });
  }

  // drone : corps, 4 hélices qui tournent, voyant rouge ; ombre au sol
  dessinerDrone() {
    let r = this.r;
    push();
    translate(this.pos.x, this.pos.y, 1);
    fill(0, 0, 0, 70);
    circle(0, 0, r * 2);
    pop();
    translate(this.pos.x, this.pos.y, this.taillePlafond());
    rotateZ(frameCount * 0.01);
    fill(50, 55, 65);
    box(r * 0.9, r * 0.9, r * 0.35);
    for (let i = 0; i < 4; i++) {
      push();
      rotateZ(i * HALF_PI + QUARTER_PI);
      translate(r * 0.8, 0, r * 0.1);
      fill(70);
      box(r * 0.8, r * 0.12, r * 0.08);
      translate(r * 0.3, 0, r * 0.12);
      rotateZ(frameCount * 0.8);
      fill(200, 200, 210);
      box(r * 0.9, r * 0.1, r * 0.03);
      pop();
    }
    emissiveMaterial(255, 0, 0);
    fill(255, 40, 40);
    translate(0, 0, -r * 0.25);
    sphere(r * 0.18, 6, 4);
  }

  taillePlafond() {
    return this.r * 2.2 + sin(frameCount * 0.07 + this.pos.x) * this.r * 0.3;
  }
}
