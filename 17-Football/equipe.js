// Une équipe (classe non graphique : un conteneur de joueurs). Elle connaît son sens
// d'attaque (+1 : vers x = L, -1 : vers x = 0), sa formation (futsal : gardien, défenseur,
// deux ailiers, pivot), ses couleurs et, pour les Rouges, le cerveau partagé.
class Equipe {
  // places dans la formation, dans le repère de l'équipe (fractions de L et W)
  static FORMATION = {
    gardien: { x: 0.03, y: 0.5 },
    defenseur: { x: 0.24, y: 0.5 },
    ailierG: { x: 0.44, y: 0.2 },
    ailierD: { x: 0.44, y: 0.8 },
    pivot: { x: 0.64, y: 0.5 },
  };

  // profils par poste (0 à 100), inspirés des meilleurs joueurs de chaque poste ; les mêmes
  // pour les deux équipes. Ils deviennent des paramètres de steering (voir Joueur.appliquerProfil).
  static PROFILS = {
    gardien: { nom: 'Le Mur', poste: 'gardien', vitesse: 60, agilite: 85, tir: 55, precision: 55, tacle: 30, resistance: 80, passe: 65, reflexes: 92 },
    defenseur: { nom: 'Le Roc', poste: 'défenseur central', vitesse: 66, agilite: 55, tir: 55, precision: 45, tacle: 92, resistance: 92, passe: 72 },
    ailierG: { nom: 'Le Dribbleur', poste: 'ailier gauche', vitesse: 86, agilite: 94, tir: 66, precision: 70, tacle: 40, resistance: 50, passe: 82 },
    ailierD: { nom: 'La Flèche', poste: 'ailier droit', vitesse: 96, agilite: 80, tir: 72, precision: 64, tacle: 42, resistance: 55, passe: 70 },
    pivot: { nom: 'Le Buteur', poste: 'pivot (avant-centre)', vitesse: 76, agilite: 70, tir: 94, precision: 92, tacle: 50, resistance: 86, passe: 64 },
  };

  constructor(nom, type, sens, cerveau, match) {
    this.nom = nom;
    this.type = type;
    this.sens = sens;
    this.cerveau = cerveau;
    this.match = match;
    this.buts = 0;
    this.joueurs = [];
    this.couleurMaillot = type === 'regles' ? [40, 90, 220] : [215, 40, 50];
    this.couleurShort = type === 'regles' ? [240, 240, 245] : [30, 30, 35];
  }

  creerJoueurs() {
    let roles = ['gardien', 'defenseur', 'ailierG', 'ailierD', 'pivot'];
    roles.forEach((role, i) => {
      let p = this.versMonde(Equipe.FORMATION[role].x * this.match.L * 0.5, Equipe.FORMATION[role].y * this.match.W);
      let joueur;
      if (role === 'gardien') {
        joueur = new Gardien(p.x, p.y, this, role, 1);
      } else if (this.type === 'regles') {
        joueur = new JoueurRegles(p.x, p.y, this, role, i + 1);
      } else {
        joueur = new JoueurNeurones(p.x, p.y, this, role, i + 1);
      }
      this.joueurs.push(joueur);
    });
  }

  // repère de l'équipe <-> monde
  xr(x) {
    return this.sens > 0 ? x : this.match.L - x;
  }

  versMonde(xr, y) {
    return createVector(this.sens > 0 ? xr : this.match.L - xr, y);
  }

  butAdverse() {
    return createVector(this.sens > 0 ? this.match.L : 0, this.match.W / 2);
  }

  butPropre() {
    return createVector(this.sens > 0 ? 0 : this.match.L, this.match.W / 2);
  }

  surface() {
    let m = this.match;
    return { x: this.sens > 0 ? 0 : m.L - 110, y: m.W / 2 - 110, w: 110, h: 220 };
  }

  joueursDeChamp() {
    return this.joueurs.filter((j) => j.role !== 'gardien');
  }

  plusProcheDuBallon(match) {
    let meilleur = null;
    let record = Infinity;
    this.joueursDeChamp().forEach((j) => {
      let d = p5.Vector.dist(j.pos, match.ballon.pos);
      if (d < record) {
        record = d;
        meilleur = j;
      }
    });
    return meilleur;
  }

  // poste du joueur : sa place dans la formation, décalée vers le ballon (le bloc coulisse),
  // et reculée quand l'adversaire a le ballon
  poste(joueur, match) {
    let base = Equipe.FORMATION[joueur.role];
    let L = match.L;
    let W = match.W;
    let xBallon = this.xr(match.ballon.pos.x);
    let xr = base.x * L + (xBallon - L / 2) * 0.45;
    if (match.porteur !== null && match.porteur.equipe !== this) {
      xr -= L * 0.1;
    }
    let y = base.y * W + (match.ballon.pos.y - W / 2) * 0.3;
    return this.versMonde(constrain(xr, L * 0.06, L * 0.9), constrain(y, 30, W - 30));
  }

  // place pour l'engagement : dans sa moitié ; le pivot de l'équipe qui engage au centre
  placeEngagement(joueur, engage) {
    let base = Equipe.FORMATION[joueur.role];
    let L = this.match.L;
    if (engage && joueur.role === 'pivot') {
      return this.versMonde(L / 2 - 14, this.match.W / 2);
    }
    return this.versMonde(min(base.x * L * 0.75, L * 0.42), base.y * this.match.W);
  }

  // tenue du joueur (calculée une fois puis gardée) : maillot, short, chaussettes, chaussures,
  // peau, cheveux, gants pour le gardien
  tenue(joueur) {
    if (!joueur.tenueCache) {
      let [r, v, b] = this.couleurMaillot;
      if (joueur.role === 'gardien') {
        [r, v, b] = this.type === 'regles' ? [60, 200, 90] : [240, 170, 30];
      }
      const peaux = [[235, 195, 160], [205, 160, 120], [170, 120, 85], [120, 80, 55], [225, 180, 140]];
      const cheveux = [[30, 25, 20], [90, 60, 30], [200, 170, 90], [20, 20, 20], [140, 70, 30]];
      joueur.tenueCache = {
        haut: color(r, v, b), bas: color(...this.couleurShort), chaussettes: color(r, v, b),
        chaussures: color(this.type === 'regles' ? 255 : 20, this.type === 'regles' ? 255 : 20, this.type === 'regles' ? 255 : 20),
        peau: color(...peaux[(joueur.numero + (this.type === 'regles' ? 0 : 2)) % 5]),
        cheveux: color(...cheveux[(joueur.numero * 3 + (this.type === 'regles' ? 1 : 0)) % 5]),
        gants: joueur.role === 'gardien' ? color(250, 250, 250) : null,
        couleurNumero: this.type === 'regles' ? 'white' : 'black',
      };
    }
    return joueur.tenueCache;
  }
}
