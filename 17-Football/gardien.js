// Le gardien (mêmes règles pour les deux équipes) : sous-classe de Joueur.
// - Placement : INTERPOSE entre le ballon et le centre de son but, mais près de sa ligne
//   (ARRIVE au point du segment but -> ballon, à 20 % de la distance, 38 au plus) ;
//   il sort sur un ballon libre proche et sur un attaquant qui entre dans sa surface (il lui
//   prend le ballon au contact : 25 % de chances par image) ;
// - si un tir arrive vite vers son but : il plonge (PURSUE du ballon) ;
// - il reste dans sa surface (resterDansZone) ;
// - quand il a le ballon, il le garde un instant puis relance (passe ou dégagement).
class Gardien extends Joueur {
  constructor(x, y, equipe, role, numero) {
    super(x, y, equipe, role, numero);
    // réflexes du « Mur » : plus rapide et plus vif que les joueurs de champ
    this.vitesseBase = 3.0 + this.profil.reflexes * 0.0065;
    this.maxForce = 0.3 + this.profil.reflexes * 0.0045;
    this.rayonFreinage = 40;
    this.tenueBallon = 0;
  }

  porteeControle() {
    return this.r + 12 + this.profil.reflexes * 0.09;
  }

  hauteurControle() {
    return 55;
  }

  comportementIA(match) {
    let but = this.equipe.butPropre();
    let b = match.ballon;
    this.maxSpeed = this.vitesseBase;
    if (match.porteur === this) {
      this.tenueBallon += 1;
      this.applyForce(p5.Vector.mult(this.vel, -0.2));
      if (this.tenueBallon > 45) {
        this.relancer(match);
      }
      return;
    }
    this.tenueBallon = 0;
    let versBallon = p5.Vector.sub(b.pos, but);
    let cible = p5.Vector.add(but, versBallon.copy().setMag(min(versBallon.mag() * 0.2, 38)));
    cible.y = constrain(cible.y, match.W / 2 - match.largeurBut / 2 - 8, match.W / 2 + match.largeurBut / 2 + 8);
    let menace = versBallon.mag() < 190 && b.vel.dot(versBallon) < -3 * versBallon.mag();
    // il sort sur un ballon libre proche, et sur un attaquant qui entre dans sa surface
    let attaquantDansSurface = match.porteur !== null && match.porteur.equipe !== this.equipe && versBallon.mag() < 130;
    let sortie = menace || attaquantDansSurface || (match.porteur === null && versBallon.mag() < 90);
    let force = sortie ? this.pursue(b).mult(1.6) : this.arrive(cible);
    this.applyForce(force);
    this.applyForce(this.resterDansZone(this.equipe.surface(), 4).mult(3));
  }

  relancer(match) {
    let passe = this.meilleurePasse(match);
    if (passe.partenaire && passe.score > 0.3) {
      this.passer(match, passe.partenaire);
    } else {
      // dégagement en hauteur : le ballon passe au-dessus des joueurs
      let direction = createVector(this.equipe.sens, random(-0.5, 0.5));
      match.ballon.frapper(direction, 12, 4.5);
      match.lacher('degagement', this);
    }
    // recharge courte : il peut reprendre le ballon vite si la relance est interceptée
    this.recharge = 12;
  }

  // il ne prend pas part à la séparation avec l'équipe (il reste dans son but)
  forcesCommunes(match) {
    this.applyForce(this.resterDansZone(match.zoneTerrain, 4).mult(2));
  }
}
