// Un policier : sous-classe de Chat (9-SourisChats), donc de Vehicle. Il a le rôle du
// prédateur : vitesse de ronde / de chasse, voisinage de vision, poursuite (pursue),
// séparation entre policiers, évitement des murs et des obstacles (forcesCommunes).
// Les trois sous-classes (Radio, Patrouille, Gardien) choisissent la force principale.
class Policier extends Chat {
  constructor(x, y, taille, vitesse) {
    super(x, y);
    this.regler(taille, vitesse);
    this.taille = taille;
    this.r = taille * 0.21;
    this.marche = 0;
    this.nomType = 'Policier';
    this.couleurCarte = color(60, 120, 255);
    this.tenue = {
      haut: color(40, 70, 160), bas: color(25, 30, 60), peau: color(225, 180, 140),
      rayures: null, masque: false, chapeau: 'casquette', couleurChapeau: color(25, 35, 80), sac: false,
    };
  }

  update(labyrinthe, obstacles) {
    super.update(labyrinthe, obstacles);
    this.marche += this.vel.mag() * 0.12;
  }

  show3D() {
    if (this.vel.magSq() > 0.05) {
      this.dernierAngle = this.vel.heading();
    }
    push();
    translate(this.pos.x, this.pos.y, 0);
    rotateZ(this.dernierAngle || 0);
    dessinerHumain(this.r, this.tenue, this.marche);
    // gyrophare sur l'épaule : clignote rouge / bleu pendant la chasse
    push();
    translate(0, this.r * 0.55, this.r * 2.35);
    noStroke();
    let rouge = floor(frameCount / 8) % 2 === 0;
    if (this.chasse) {
      emissiveMaterial(rouge ? 255 : 0, 0, rouge ? 0 : 255);
      fill(rouge ? 255 : 30, 30, rouge ? 30 : 255);
    } else {
      fill(90);
    }
    sphere(this.r * 0.2, 6, 4);
    pop();
    pop();
  }
}
