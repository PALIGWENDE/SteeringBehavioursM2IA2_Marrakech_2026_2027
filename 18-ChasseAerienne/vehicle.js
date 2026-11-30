// Classe de base de tous les éléments du jeu (avions, missiles, leurres, montagnes, nuages,
// éclats) : les comportements de Craig Reynolds (GDC 1999), repris des projets précédents
// (seek, flee, arrive, pursue, evade, wander, flocking, avoid) mais écrits ici en VRAIE 3D :
// pos, vel et acc ont trois coordonnées (x, y au sol, z = altitude).
// En plus : HIDE (se cacher derrière un obstacle, Reynolds) et le containment dans une boîte.
// Chaque comportement RETOURNE une force ; on les combine dans applyBehaviors().
class Vehicle {
  static debug = false;

  constructor(x, y, z) {
    this.pos = createVector(x, y, z);
    this.vel = p5.Vector.random3D();
    this.acc = createVector(0, 0, 0);
    this.maxSpeed = 6;
    this.maxForce = 0.2;
    this.r = 10;
    // wander 3D : un point qui glisse au hasard sur une sphère devant le véhicule
    this.distanceCercle = 120;
    this.wanderRadius = 50;
    this.decalageWander = p5.Vector.random3D().mult(50);
    this.displaceRange = 8;
    // pursue / evade : temps de prédiction T = distance × facteurPrediction
    this.facteurPrediction = 0.05;
    this.rayonFreinage = 200;
    this.afficherDebug = true;
  }

  // SEEK : vitesse désirée vers la cible, force = désirée − vitesse
  seek(cible) {
    let vitesseDesiree = p5.Vector.sub(cible, this.pos);
    vitesseDesiree.setMag(this.maxSpeed);
    let force = p5.Vector.sub(vitesseDesiree, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // FLEE : l'inverse de seek
  flee(menace) {
    return this.seek(menace).mult(-1);
  }

  // ARRIVE : comme seek, mais on freine dans le rayon de freinage
  arrive(cible) {
    let vitesseDesiree = p5.Vector.sub(cible, this.pos);
    let d = vitesseDesiree.mag();
    let vitesse = d < this.rayonFreinage ? map(d, 0, this.rayonFreinage, 0, this.maxSpeed) : this.maxSpeed;
    vitesseDesiree.setMag(vitesse);
    let force = p5.Vector.sub(vitesseDesiree, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // position future d'un véhicule : pos + vel × T, T = distance × c (Reynolds)
  positionFuture(vehicule) {
    let T = p5.Vector.dist(this.pos, vehicule.pos) * this.facteurPrediction;
    return p5.Vector.add(vehicule.pos, p5.Vector.mult(vehicule.vel, T));
  }

  // PURSUE : seek de la position future de la proie
  pursue(proie) {
    let futur = this.positionFuture(proie);
    if (Vehicle.debug && this.afficherDebug) {
      push();
      stroke(255, 80, 80, 160);
      line(this.pos.x, this.pos.y, this.pos.z, futur.x, futur.y, futur.z);
      pop();
    }
    return this.seek(futur);
  }

  // EVADE : flee de la position future du poursuivant
  evade(poursuivant) {
    return this.flee(this.positionFuture(poursuivant));
  }

  // fuite seulement si la menace est à moins de « rayon »
  fleeDansRayon(menace, rayon) {
    if (p5.Vector.dist(this.pos, menace.pos) < rayon) {
      return this.flee(menace.pos);
    }
    return createVector(0, 0, 0);
  }

  // WANDER 3D : la cible est un point sur une sphère devant le véhicule ; ce point glisse
  // un peu au hasard à chaque image
  wander() {
    let centre = this.vel.copy();
    if (centre.magSq() === 0) {
      centre = createVector(1, 0, 0);
    }
    centre.setMag(this.distanceCercle).add(this.pos);
    this.decalageWander.add(p5.Vector.random3D().mult(this.displaceRange));
    this.decalageWander.setMag(this.wanderRadius);
    return this.seek(p5.Vector.add(centre, this.decalageWander));
  }

  // --- flocking (Reynolds) ---
  voisins(liste, rayon) {
    return liste.filter((autre) => autre !== this && p5.Vector.dist(this.pos, autre.pos) < rayon);
  }

  align(voisins) {
    if (voisins.length === 0) {
      return createVector(0, 0, 0);
    }
    let moyenne = createVector(0, 0, 0);
    voisins.forEach((v) => moyenne.add(v.vel));
    moyenne.setMag(this.maxSpeed);
    return p5.Vector.sub(moyenne, this.vel).limit(this.maxForce);
  }

  cohesion(voisins) {
    if (voisins.length === 0) {
      return createVector(0, 0, 0);
    }
    let centre = createVector(0, 0, 0);
    voisins.forEach((v) => centre.add(v.pos));
    return this.seek(centre.div(voisins.length));
  }

  separation(voisins) {
    let somme = createVector(0, 0, 0);
    voisins.forEach((v) => {
      let d = p5.Vector.dist(this.pos, v.pos);
      if (d > 0) {
        somme.add(p5.Vector.sub(this.pos, v.pos).div(d * d));
      }
    });
    if (somme.magSq() === 0) {
      return somme;
    }
    somme.setMag(this.maxSpeed);
    return p5.Vector.sub(somme, this.vel).limit(this.maxForce);
  }

  // ÉVITEMENT D'OBSTACLES (montagnes = cônes verticaux) : on regarde un point devant soi ;
  // s'il est dans une montagne (rayon du cône à cette altitude + marge), la force pousse
  // ce point hors de la montagne, et vers le haut
  avoid(montagnes) {
    let devant = p5.Vector.add(this.pos, p5.Vector.mult(this.vel, 25));
    let force = createVector(0, 0, 0);
    montagnes.forEach((m) => {
      let rayon = m.rayonA(devant.z) + this.r + 30;
      let dx = devant.x - m.pos.x;
      let dy = devant.y - m.pos.y;
      let d = sqrt(dx * dx + dy * dy);
      if (devant.z < m.hauteur + 30 && d < rayon) {
        let repousse = createVector(dx, dy, 0).setMag(this.maxSpeed);
        repousse.z = this.maxSpeed * 0.5;
        force.add(p5.Vector.sub(repousse, this.vel).limit(this.maxForce));
      }
    });
    return force;
  }

  // HIDE (Reynolds) : pour chaque obstacle, le point caché est derrière lui par rapport au
  // poursuivant ; on fait ARRIVE vers le point caché le plus proche
  hide(poursuivant, montagnes) {
    let meilleur = null;
    let record = Infinity;
    montagnes.forEach((m) => {
      let direction = createVector(m.pos.x - poursuivant.pos.x, m.pos.y - poursuivant.pos.y, 0);
      if (direction.magSq() === 0) {
        return;
      }
      direction.setMag(m.rayon + 90);
      let cache = createVector(m.pos.x + direction.x, m.pos.y + direction.y, m.hauteur * 0.45);
      let d = p5.Vector.dist(this.pos, cache);
      if (d < record) {
        record = d;
        meilleur = cache;
      }
    });
    if (meilleur === null) {
      return createVector(0, 0, 0);
    }
    if (Vehicle.debug && this.afficherDebug) {
      push();
      stroke(120, 255, 120, 160);
      line(this.pos.x, this.pos.y, this.pos.z, meilleur.x, meilleur.y, meilleur.z);
      pop();
    }
    return this.arrive(meilleur);
  }

  // CONTAINMENT dans une boîte 3D (comme boundaries du prof) : près d'une paroi, la vitesse
  // désirée repart vers l'intérieur
  resterDansBoite(boite, marge) {
    let desiree = this.vel.copy();
    let dehors = false;
    [['x', boite.x, boite.x + boite.l], ['y', boite.y, boite.y + boite.p], ['z', boite.zMin, boite.zMax]].forEach(([axe, mini, maxi]) => {
      if (this.pos[axe] < mini + marge) {
        desiree[axe] = this.maxSpeed;
        dehors = true;
      } else if (this.pos[axe] > maxi - marge) {
        desiree[axe] = -this.maxSpeed;
        dehors = true;
      }
    });
    if (!dehors) {
      return createVector(0, 0, 0);
    }
    desiree.setMag(this.maxSpeed);
    return p5.Vector.sub(desiree, this.vel).limit(this.maxForce);
  }

  applyForce(force) {
    this.acc.add(force);
  }

  update() {
    this.derniereAcc = this.acc.copy();
    this.vel.add(this.acc);
    this.vel.limit(this.maxSpeed);
    this.pos.add(this.vel);
    this.acc.set(0, 0, 0);
  }
}
