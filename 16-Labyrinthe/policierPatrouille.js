// Policier en patrouille (lampe torche) : sous-classe de Policier. Il fait sa ronde : il
// choisit une case au hasard et y va en suivant un champ de flux, avec un peu de WANDER.
// Comme le chat de 9-SourisChats, il ne voit que dans un ARC devant lui (voisinage de
// Reynolds, 150°), et pas à travers les murs : c'est le faisceau de sa lampe, dessiné au
// sol. S'il voit le voleur : alerte 4 s, il le POURSUIT, puis le piste (champ de flux
// vers lui) s'il le perd de vue.
class PolicierPatrouille extends Policier {
  constructor(x, y, taille, vitesse) {
    super(x, y, taille, vitesse);
    this.nomType = 'Patrouille';
    this.couleurCarte = color(80, 220, 255);
    this.tenue.haut = color(60, 110, 190);
    this.rayonVision = taille * 4;
    this.angleVision = 150;
    this.alerte = 0;
    this.destination = null;
    this.champDestination = null;
    this.vel = p5.Vector.random2D().mult(this.vitesseRode);
  }

  choisirDestination(labyrinthe) {
    this.destination = random(labyrinthe.libres);
    this.champDestination = labyrinthe.champ(this.destination.c, this.destination.r);
  }

  applyBehaviors(contexte) {
    let lab = contexte.labyrinthe;
    this.voitCible = this.voitLaCible(contexte.joueur, lab, this.rayonVision, this.angleVision);
    if (this.voitCible) {
      this.alerte = 240;
    }
    let force = null;
    if (this.alerte > 0) {
      this.alerte -= 1;
      this.chasse = true;
      this.maxSpeed = this.vitesseChasse;
      force = this.voitCible ? this.pursue(contexte.joueur) : this.suivreChamp(lab, contexte.champJoueur);
    } else {
      this.chasse = false;
      this.maxSpeed = this.vitesseRode;
      let ici = lab.caseDe(this.pos);
      if (this.destination === null || (ici.c === this.destination.c && ici.r === this.destination.r)) {
        this.choisirDestination(lab);
      }
      force = this.suivreChamp(lab, this.champDestination);
      if (force === null) {
        this.choisirDestination(lab);
      }
      this.applyForce(this.wander().mult(0.3));
    }
    if (force !== null) {
      this.applyForce(force);
    }
    this.forcesCommunes(contexte);
  }

  show3D() {
    // faisceau de la lampe = son arc de vision (dessinerVoisinage de Vehicle), posé au sol
    push();
    translate(0, 0, 1.5);
    emissiveMaterial(this.chasse ? 90 : 60, this.chasse ? 15 : 55, 0);
    this.dessinerVoisinage(this.rayonVision, this.angleVision,
      this.chasse ? color(255, 70, 50, 70) : color(255, 240, 150, 38));
    pop();
    super.show3D();
  }
}
