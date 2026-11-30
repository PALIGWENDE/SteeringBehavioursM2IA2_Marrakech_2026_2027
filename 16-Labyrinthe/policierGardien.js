// Policier gardien (tenue noire) : sous-classe de Policier. Il tient un barrage devant
// le fourgon de fuite : il revient à son poste avec ARRIVE (il freine et s'arrête dessus)
// quand il le voit, sinon il suit le champ de flux de la sortie. Si le voleur entre dans
// sa zone et qu'il le voit, il le POURSUIT ; il ne le suit pas plus loin (retour au poste).
class PolicierGardien extends Policier {
  constructor(x, y, taille, vitesse, poste) {
    super(x, y, taille, vitesse);
    this.nomType = 'Gardien';
    this.couleurCarte = color(190, 90, 255);
    this.tenue.haut = color(30, 30, 38);
    this.tenue.couleurChapeau = color(15);
    this.poste = poste.copy();
    this.rayonGarde = taille * 3.5;
  }

  applyBehaviors(contexte) {
    let lab = contexte.labyrinthe;
    let voleur = contexte.joueur;
    let dansLaZone = p5.Vector.dist(voleur.pos, this.poste) < this.rayonGarde;
    this.voitCible = this.voitLaCible(voleur, lab, this.rayonVision, 360);
    let force;
    if (dansLaZone && this.voitCible) {
      this.chasse = true;
      this.maxSpeed = this.vitesseChasse;
      force = this.pursue(voleur);
    } else {
      this.chasse = false;
      this.maxSpeed = this.vitesseRode;
      force = lab.voit(this.pos, this.poste) ? this.arrive(this.poste) : this.suivreChamp(lab, contexte.champSortie);
      if (force === null) {
        force = this.arrive(this.poste);
      }
    }
    this.applyForce(force);
    this.forcesCommunes(contexte);
  }

  show3D() {
    if (Vehicle.debug) {
      push();
      noFill();
      stroke(190, 90, 255, 140);
      translate(0, 0, 1);
      circle(this.poste.x, this.poste.y, this.rayonGarde * 2);
      pop();
    }
    super.show3D();
  }
}
