// Policier « radio » (bleu) : sous-classe de Policier. Le central lui donne la position
// du voleur par radio : il suit le CHAMP DE FLUX calculé depuis la case du voleur (le
// plus court chemin dans le labyrinthe), et dès qu'il le VOIT, il le POURSUIT (pursue :
// seek de sa position future).
class PolicierRadio extends Policier {
  constructor(x, y, taille, vitesse) {
    super(x, y, taille, vitesse);
    this.nomType = 'Radio';
  }

  applyBehaviors(contexte) {
    let voleur = contexte.joueur;
    this.chasse = true;
    this.maxSpeed = this.vitesseChasse;
    this.voitCible = this.voitLaCible(voleur, contexte.labyrinthe, this.rayonVision, 360);
    let force = this.voitCible ? this.pursue(voleur) : this.suivreChamp(contexte.labyrinthe, contexte.champJoueur);
    this.applyForce(force !== null ? force : this.pursue(voleur));
    this.forcesCommunes(contexte);
  }
}
