// Un match (classe non graphique) : le terrain, le ballon, les deux équipes, la possession,
// les buts, le chrono et les statistiques. La même classe sert pour jouer et pour
// l'entraînement des Rouges (match simulé très vite, sans dessin).
class Match {
  constructor(options) {
    this.L = 1000;
    this.W = 620;
    this.largeurBut = 150;
    this.hauteurBut = 70;
    this.zoneTerrain = { x: 0, y: 0, w: this.L, h: this.W };
    this.duree = options.duree || 7200;
    this.temps = 0;
    this.ballon = new Ballon(this.L / 2, this.W / 2);
    let sensRouges = options.sensRouges || -1;
    this.bleus = new Equipe('Bleus', 'regles', -sensRouges, null, this);
    this.rouges = new Equipe('Rouges', 'neurones', sensRouges, options.cerveauRouges, this);
    this.equipes = [this.bleus, this.rouges];
    this.equipes.forEach((e) => e.creerJoueurs());
    this.joueurs = this.bleus.joueurs.concat(this.rouges.joueurs);
    this.porteur = null;
    this.dernierPorteur = null;
    this.receveur = null;
    this.gel = 0;
    this.celebration = 0;
    this.dernierBut = null;
    this.evenements = [];
    this.commande = { direction: createVector(0, 0), sprint: false };
    this.stats = {};
    this.equipes.forEach((e) => {
      this.stats[e.nom] = { possession: 0, camp: 0, tirs: 0, passes: 0 };
    });
    this.engagement(random(this.equipes));
  }

  adversaires(equipe) {
    return equipe === this.bleus ? this.rouges.joueurs : this.bleus.joueurs;
  }

  fini() {
    return this.temps >= this.duree;
  }

  engagement(equipeQuiEngage) {
    this.equipes.forEach((e) => {
      e.joueurs.forEach((j) => {
        j.placeEngagement = e.placeEngagement(j, e === equipeQuiEngage);
        j.pos = j.placeEngagement.copy();
        j.vel.set(0, 0);
        j.cap = e.sens > 0 ? 0 : PI;
      });
    });
    this.ballon.pos.set(this.L / 2, this.W / 2);
    this.ballon.vel.set(0, 0);
    this.ballon.z = 0;
    this.ballon.vz = 0;
    this.porteur = null;
    this.receveur = null;
    this.gel = 45;
  }

  prendre(joueur) {
    this.porteur = joueur;
    this.dernierPorteur = joueur;
    this.receveur = null;
  }

  // le porteur lâche le ballon (tir, passe…) : on note l'événement (pour les effets)
  lacher(type, joueur) {
    this.porteur = null;
    this.evenements.push({ type, joueur, pos: joueur.pos.copy() });
    if (type === 'tir') {
      this.stats[joueur.equipe.nom].tirs += 1;
    } else if (type === 'passe') {
      this.stats[joueur.equipe.nom].passes += 1;
    }
  }

  // une image de jeu
  pas() {
    this.joueurs.forEach((j) => j.applyBehaviors(this));
    this.joueurs.forEach((j) => j.update());
    if (this.gel > 0) {
      this.gel -= 1;
    } else if (this.celebration > 0) {
      this.celebration -= 1;
      if (this.celebration === 0) {
        this.engagement(this.dernierBut.equipe === this.bleus ? this.rouges : this.bleus);
      }
    } else {
      this.majPossession();
      this.temps += 1;
    }
    if (this.porteur !== null) {
      this.ballon.conduire(this.porteur);
    }
    this.ballon.update();
    this.bordsEtButs();
    if (this.porteur !== null) {
      this.stats[this.porteur.equipe.nom].possession += 1;
    }
    this.equipes.forEach((e) => {
      if (e.xr(this.ballon.pos.x) > this.L / 2) {
        this.stats[e.nom].camp += 1;
      }
    });
  }

  majPossession() {
    let b = this.ballon;
    if (this.porteur !== null) {
      if (p5.Vector.dist(this.porteur.pos, b.pos) > this.porteur.r * 3) {
        this.porteur = null;
      } else if (this.porteur.role !== 'gardien') {
        // tacles : un adversaire au contact peut prendre le ballon
        for (let adversaire of this.adversaires(this.porteur.equipe)) {
          let portee = adversaire.role === 'gardien' ? adversaire.porteeControle() : adversaire.r * 2.4;
          if (adversaire.recharge > 0 || p5.Vector.dist(adversaire.pos, this.porteur.pos) > portee) {
            continue;
          }
          // réussite selon le tacle du défenseur et la résistance du porteur (profils)
          let chance = (adversaire.tacle > 0 ? 0.3 : 0.06) * (adversaire.profil.tacle / 70) * (1.6 - this.porteur.profil.resistance / 100);
          // le gardien qui va au contact d'un attaquant lui prend le ballon bien plus souvent
          if (adversaire.role === 'gardien') {
            chance = 0.25;
          }
          if (random() < chance) {
            this.porteur.recharge = 30;
            this.evenements.push({ type: 'tacle', joueur: adversaire, pos: adversaire.pos.copy() });
            this.prendre(adversaire);
            break;
          }
        }
      }
    }
    if (this.porteur === null) {
      let meilleur = null;
      let record = Infinity;
      this.joueurs.forEach((j) => {
        if (j.recharge > 0 || b.z > j.hauteurControle()) {
          return;
        }
        let d = p5.Vector.dist(j.pos, b.pos);
        if (d < j.porteeControle() && d < record) {
          record = d;
          meilleur = j;
        }
      });
      if (meilleur !== null) {
        this.prendre(meilleur);
      }
    }
  }

  // rebonds sur les bandes (foot en salle) ; but si le ballon franchit la ligne entre les poteaux
  bordsEtButs() {
    let b = this.ballon;
    if (b.pos.y < b.r) {
      b.pos.y = b.r;
      b.vel.y = abs(b.vel.y) * 0.7;
    } else if (b.pos.y > this.W - b.r) {
      b.pos.y = this.W - b.r;
      b.vel.y = -abs(b.vel.y) * 0.7;
    }
    let dansLeCadre = abs(b.pos.y - this.W / 2) < this.largeurBut / 2 - b.r && b.z < this.hauteurBut;
    [[0, -1], [this.L, 1]].forEach(([ligne, cote]) => {
      // depasse > 0 : le centre du ballon a franchi la ligne de but
      let depasse = cote * (b.pos.x - ligne);
      if (depasse <= -b.r) {
        return;
      }
      let entrePoteaux = abs(b.pos.y - this.W / 2) < this.largeurBut / 2;
      if (depasse <= 0 && dansLeCadre) {
        // devant le but : il peut entrer
        return;
      }
      if (depasse > 0 && entrePoteaux && b.z < this.hauteurBut) {
        // dans le but : il reste entre les poteaux, le filet l'arrête
        b.pos.y = constrain(b.pos.y, this.W / 2 - this.largeurBut / 2 + b.r, this.W / 2 + this.largeurBut / 2 - b.r);
        if (depasse > b.r && this.celebration === 0 && this.gel === 0) {
          this.marquer(this.equipeQuiAttaque(cote));
        }
        if (depasse > 35) {
          b.pos.x = ligne + cote * 35;
          b.vel.mult(0.2);
        }
      } else {
        // bande : rebond
        b.pos.x = ligne - cote * b.r;
        b.vel.x = -b.vel.x * 0.7;
      }
    });
  }

  equipeQuiAttaque(sens) {
    return this.bleus.sens === sens ? this.bleus : this.rouges;
  }

  marquer(equipe) {
    equipe.buts += 1;
    let buteur = this.dernierPorteur !== null && this.dernierPorteur.equipe === equipe ? this.dernierPorteur : null;
    this.dernierBut = { equipe, buteur, temps: this.temps };
    this.evenements.push({ type: 'but', equipe, joueur: buteur, pos: this.ballon.pos.copy() });
    this.porteur = null;
    this.celebration = 150;
  }
}
