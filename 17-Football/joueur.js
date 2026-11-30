// Un joueur de foot : sous-classe de Vehicle. Ce fichier contient ce qui est commun à tous
// les joueurs : le poste dans la formation, le pilotage par le joueur humain (vitesse
// désirée -> force, comme seek), les gestes (tirer, passer), la célébration d'un but, les
// forces communes (SÉPARATION avec les coéquipiers, CONTAINMENT dans le terrain) et le dessin.
// Les sous-classes (JoueurRegles, JoueurNeurones, Gardien) écrivent comportementIA().
class Joueur extends Vehicle {
  constructor(x, y, equipe, role, numero) {
    super(x, y);
    this.vel = createVector(0, 0);
    this.equipe = equipe;
    this.role = role;
    this.numero = numero;
    this.r = 11;
    this.profil = Equipe.PROFILS[role];
    this.appliquerProfil();
    this.maxSpeed = this.vitesseBase;
    this.rayonFreinage = 70;
    this.cap = equipe.sens > 0 ? 0 : PI;
    this.recharge = 0;
    this.tacle = 0;
    this.humain = false;
    this.marche = random(TWO_PI);
  }

  // le profil du poste devient des paramètres de steering et de jeu
  appliquerProfil() {
    let p = this.profil;
    this.vitesseBase = (2.45 + p.vitesse * 0.0075) * random(0.98, 1.02);
    this.maxForce = 0.12 + p.agilite * 0.0013;
    this.imprecision = 0.13 - p.precision * 0.0011;
    this.puissanceTir = 10.5 + p.tir * 0.03;
    this.imprecisionPasse = 0.1 - p.passe * 0.0009;
  }

  // distance (au sol) et hauteur jusqu'auxquelles il peut contrôler le ballon
  porteeControle() {
    return this.r + 9;
  }

  hauteurControle() {
    return 18;
  }

  applyBehaviors(match) {
    if (match.celebration > 0) {
      this.celebrer(match);
    } else if (match.gel > 0) {
      // engagement : chacun rejoint sa place (arrive)
      this.applyForce(this.arrive(this.placeEngagement));
    } else if (this.humain) {
      this.piloterHumain(match);
    } else {
      this.comportementIA(match);
    }
    this.forcesCommunes(match);
  }

  comportementIA(match) {
    // écrit dans les sous-classes
  }

  forcesCommunes(match) {
    let proches = this.voisins(this.equipe.joueurs, 45);
    this.applyForce(this.separation(proches).mult(1.4));
    this.applyForce(this.resterDansZone(match.zoneTerrain, 12).mult(2));
  }

  // le joueur humain : flèches -> vitesse désirée -> force (comme seek) ; Maj = sprint
  piloterHumain(match) {
    let c = match.commande;
    this.maxSpeed = this.vitesseBase * (c.sprint ? 1.3 : 1.05);
    let vitesseDesiree = c.direction.copy().setMag(c.direction.magSq() > 0 ? this.maxSpeed : 0);
    let force = p5.Vector.sub(vitesseDesiree, this.vel);
    force.limit(this.maxForce * 1.5);
    this.applyForce(force);
    if (this.tacle > 0 && match.porteur !== null && match.porteur.equipe !== this.equipe) {
      this.applyForce(this.seek(match.porteur.pos).mult(2));
    }
  }

  // après un but : le buteur court vers le poteau de corner (arrive), ses coéquipiers le
  // rejoignent (seek du buteur + séparation) ; les autres reviennent lentement à leur poste
  celebrer(match) {
    let buteur = match.dernierBut.buteur;
    if (match.dernierBut.equipe === this.equipe && buteur) {
      if (this === buteur) {
        let coin = createVector(this.equipe.butAdverse().x, buteur.pos.y < match.W / 2 ? 0 : match.W);
        this.maxSpeed = this.vitesseBase * 1.1;
        this.applyForce(this.arrive(coin));
      } else {
        this.applyForce(this.arrive(buteur.pos).mult(1.2));
      }
    } else {
      this.maxSpeed = this.vitesseBase * 0.5;
      this.applyForce(this.arrive(this.equipe.poste(this, match)));
    }
  }

  update() {
    super.update();
    this.recharge = max(0, this.recharge - 1);
    this.tacle = max(0, this.tacle - 1);
    if (this.vel.magSq() > 0.04) {
      let ecart = this.vel.heading() - this.cap;
      this.cap += atan2(sin(ecart), cos(ecart)) * 0.3;
    }
    // phase de la foulée : avance avec la distance parcourue
    this.marche += this.vel.mag() * 0.13;
  }

  // --- gestes ---

  // tir : vers le côté du but le plus loin du gardien, avec un peu d'imprécision
  tirer(match, puissance = 1) {
    let but = this.equipe.butAdverse();
    let gardien = match.adversaires(this.equipe).find((j) => j.role === 'gardien');
    let cote = gardien && gardien.pos.y > match.W / 2 ? -1 : 1;
    let cible = createVector(but.x, match.W / 2 + cote * match.largeurBut * random(0.2, 0.42));
    let distance = p5.Vector.dist(cible, this.pos);
    let direction = p5.Vector.sub(cible, this.pos).rotate(randomGaussian(0, this.imprecision + distance / 2500));
    match.ballon.frapper(direction, this.puissanceTir * puissance, random(0.5, 3.2));
    this.recharge = 25;
    match.lacher('tir', this);
  }

  // meilleure passe : coéquipier démarqué, vers l'avant, couloir libre
  meilleurePasse(match, directionPreferee = null) {
    let meilleur = null;
    let record = -Infinity;
    let adversaires = match.adversaires(this.equipe);
    this.equipe.joueurs.forEach((partenaire) => {
      if (partenaire === this || partenaire.role === 'gardien') {
        return;
      }
      let d = p5.Vector.dist(this.pos, partenaire.pos);
      if (d < 50 || d > 480) {
        return;
      }
      let progres = (this.equipe.xr(partenaire.pos.x) - this.equipe.xr(this.pos.x)) / match.L;
      let libre = min(1.5, min(...adversaires.map((a) => p5.Vector.dist(a.pos, partenaire.pos))) / 100);
      let bloque = adversaires.some((a) => distanceAuSegment(a.pos, this.pos, partenaire.pos) < 22) ? 1 : 0;
      let score = progres * 1.5 + libre - bloque * 1.2 - d / 1000;
      if (directionPreferee !== null) {
        score += p5.Vector.sub(partenaire.pos, this.pos).normalize().dot(directionPreferee) * 1.5;
      }
      if (score > record) {
        record = score;
        meilleur = partenaire;
      }
    });
    return { partenaire: meilleur, score: record };
  }

  // passe en avant du partenaire : on vise sa position FUTURE (comme pursue)
  passer(match, partenaire) {
    let d = p5.Vector.dist(this.pos, partenaire.pos);
    let futur = p5.Vector.add(partenaire.pos, p5.Vector.mult(partenaire.vel, d / 10));
    let direction = p5.Vector.sub(futur, this.pos).rotate(randomGaussian(0, this.imprecisionPasse));
    match.ballon.frapper(direction, constrain(d * 0.035 + 5, 6, 12.5), 0.4);
    this.recharge = 15;
    match.receveur = partenaire;
    match.lacher('passe', this);
  }

  // --- dessin ---

  show3D(match) {
    push();
    noStroke();
    // ombre
    fill(0, 0, 0, 70);
    push();
    translate(this.pos.x, this.pos.y, 0.6);
    circle(0, 0, this.r * 2.2);
    pop();
    // anneau sous le joueur contrôlé par l'humain
    if (this.humain) {
      push();
      translate(this.pos.x, this.pos.y, 0.9);
      emissiveMaterial(0, 180, 255);
      fill(80, 220, 255, 200);
      torus(this.r * 1.3, 1.6, 16, 4);
      pop();
    }
    translate(this.pos.x, this.pos.y, 0);
    rotateZ(this.cap);
    let fete = match.celebration > 0 && match.dernierBut !== null && match.dernierBut.equipe === this.equipe;
    dessinerFootballeur(this.r, this.equipe.tenue(this), this.marche, this.vel.mag() / this.vitesseBase, this.numero, fete);
    pop();
  }
}

// distance d'un point p au segment [a, b] (pour savoir si une passe est coupée)
function distanceAuSegment(p, a, b) {
  let ab = p5.Vector.sub(b, a);
  let t = constrain(p5.Vector.sub(p, a).dot(ab) / max(ab.magSq(), 1), 0, 1);
  return p5.Vector.dist(p, p5.Vector.add(a, ab.mult(t)));
}
