class Vehicle {
  // Mode debug partagé par tous les véhicules (touche D + case à cocher) :
  // les dessins d'aide (vecteurs, prédictions, cercles) ne s'affichent qu'en debug
  static debug = false;
  // Tâche 9 : scène 1 = avec design (true), scène 2 = sans design (false)
  static design = true;
  // Tâche 20 : halos dessinés par un shader (rapide) au lieu de shadowBlur (lent)
  static effetsShader = true;
  static coucheLumieres = null;
  static cacheCouleurs = new Map();

  // Tâche 20 : halo lumineux autour de ce qu'on va dessiner, centré en (x, y).
  // - mode shader : on déclare une lumière à la couche de lumières (un seul shader
  //   dessine tous les halos de l'image d'un coup, sur la carte graphique) ;
  // - sinon : shadowBlur du Canvas 2D, comme avant (beaucoup plus lent).
  // couleur : chaîne 'rgba(r, g, b, a)'
  static lueur(flou, couleur, x, y) {
    let couche = Vehicle.coucheLumieres;
    if (Vehicle.effetsShader && couche !== null && couche.disponible) {
      drawingContext.shadowBlur = 0;
      let [r, g, b, a] = Vehicle.lireCouleur(couleur);
      couche.ajouter(x, y, flou * 1.3, r, g, b, a);
    } else {
      drawingContext.shadowBlur = flou;
      drawingContext.shadowColor = couleur;
    }
  }

  // 'rgba(255, 70, 90, 0.85)' -> [1, 0.27, 0.35, 0.85] (mis en cache)
  static lireCouleur(couleur) {
    if (!Vehicle.cacheCouleurs.has(couleur)) {
      let nombres = couleur.match(/[\d.]+/g).map(Number);
      Vehicle.cacheCouleurs.set(couleur, [nombres[0] / 255, nombres[1] / 255, nombres[2] / 255,
        nombres.length > 3 ? nombres[3] : 1]);
    }
    return Vehicle.cacheCouleurs.get(couleur);
  }

  constructor(x, y) {
    // position du véhicule
    this.pos = createVector(x, y);
    // vitesse du véhicule
    this.vel = createVector(0, 0);
    // accélération du véhicule
    this.acc = createVector(0, 0);
    // vitesse maximale du véhicule
    this.maxSpeed = 10;
    // force maximale appliquée au véhicule
    this.maxForce = 0.25;
    // rayon du véhicule
    this.r = 16;
    // rayon de détection (Tâche 1 : l'attaquant détecte la cible)
    this.rayonDetection = 250;
    // Tâche 6 : marge (en pixels) près des bords à partir de laquelle on revient vers l'intérieur
    this.margeEcran = 50;

    // Tâche 10 : wander (patrouille), arrive, avoid (obstacles), hide (se cacher)
    this.distanceCercle = 100;
    this.wanderRadius = 40;
    this.wanderTheta = 0;
    this.displaceRange = 0.3;
    this.rayonFreinage = 80;
    this.distanceAnticipation = 100;
  }

  // Tâche 22 : VOISINAGE (Reynolds) : les voisins sont ceux qui sont à moins de "rayon"
  // (un CERCLE autour de soi) et, si angleVue < 360, dans un ARC de cercle devant soi
  // (angle total angleVue, en degrés, centré sur la direction de déplacement).
  voisins(liste, rayon, angleVue = 360) {
    let cap = this.vel.magSq() > 0 ? this.vel : createVector(1, 0);
    let demiAngle = radians(angleVue) / 2;
    return liste.filter((autre) => {
      if (autre === this) {
        return false;
      }
      let versAutre = p5.Vector.sub(autre.pos, this.pos);
      if (versAutre.magSq() > rayon * rayon) {
        return false;
      }
      if (angleVue >= 360) {
        return true;
      }
      return abs(cap.angleBetween(versAutre)) <= demiAngle;
    });
  }

  // Tâche 22 : ALIGNEMENT (Reynolds) : la vitesse désirée est la vitesse MOYENNE des
  // voisins (portée à maxSpeed) ; force = vitesse désirée - vitesse courante
  align(voisins) {
    if (voisins.length === 0) {
      return createVector(0, 0);
    }
    let vitesseMoyenne = createVector(0, 0);
    voisins.forEach((voisin) => vitesseMoyenne.add(voisin.vel));
    vitesseMoyenne.div(voisins.length);
    vitesseMoyenne.setMag(this.maxSpeed);
    let force = p5.Vector.sub(vitesseMoyenne, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // Tâche 22 : COHÉSION (Reynolds) : on va vers le BARYCENTRE (position moyenne) des voisins
  cohesion(voisins) {
    if (voisins.length === 0) {
      return createVector(0, 0);
    }
    let barycentre = createVector(0, 0);
    voisins.forEach((voisin) => barycentre.add(voisin.pos));
    barycentre.div(voisins.length);
    return this.seek(barycentre);
  }

  // Tâche 22 : SÉPARATION (Reynolds) : chaque voisin trop proche repousse (poids 1/distance)
  separation(voisins, distanceMin) {
    let somme = createVector(0, 0);
    let compte = 0;
    voisins.forEach((voisin) => {
      let d = p5.Vector.dist(this.pos, voisin.pos);
      if (d > 0 && d < distanceMin) {
        let ecart = p5.Vector.sub(this.pos, voisin.pos);
        ecart.normalize();
        ecart.div(d);
        somme.add(ecart);
        compte += 1;
      }
    });
    if (compte === 0) {
      return createVector(0, 0);
    }
    somme.div(compte);
    somme.setMag(this.maxSpeed);
    let force = p5.Vector.sub(somme, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // Tâche 22 : debug : dessine le voisinage (cercle ou arc de cercle)
  dessinerVoisinage(rayon, angleVue, couleur) {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.magSq() > 0 ? this.vel.heading() : 0);
    noStroke();
    fill(couleur);
    if (angleVue >= 360) {
      circle(0, 0, rayon * 2);
    } else {
      let demi = radians(angleVue) / 2;
      arc(0, 0, rayon * 2, rayon * 2, -demi, demi, PIE);
    }
    pop();
  }

  // Tâche 10 : WANDER (Reynolds), repris de 4-Wander : un point qui glisse au hasard
  // sur un cercle placé devant le véhicule ; la force va vers ce point.
  wander() {
    let centre = this.vel.copy();
    if (centre.magSq() === 0) {
      centre = createVector(1, 0);
    }
    centre.setMag(this.distanceCercle);
    centre.add(this.pos);

    let theta = this.wanderTheta + this.vel.heading();
    let point = createVector(this.wanderRadius * cos(theta), this.wanderRadius * sin(theta));
    point.add(centre);
    this.wanderTheta += random(-this.displaceRange, this.displaceRange);

    if (Vehicle.debug) {
      push();
      noFill();
      stroke(255, 255, 255, 70);
      circle(centre.x, centre.y, this.wanderRadius * 2);
      noStroke();
      fill(0, 255, 0);
      circle(point.x, point.y, 6);
      pop();
    }

    let force = p5.Vector.sub(point, this.pos);
    force.setMag(this.maxForce);
    return force;
  }

  // Tâche 10 : ARRIVE (Reynolds) : comme seek, mais on ralentit près de la cible
  // Tâche 12 : distanceArret = on s'arrête à cette distance de la cible (comme le
  // paramètre d de 3-Arrival, utilisé par les anneaux du serpent)
  arrive(cible, rayon = this.rayonFreinage, distanceArret = 0) {
    let vitesseDesiree = p5.Vector.sub(cible, this.pos);
    let distance = vitesseDesiree.mag();
    let vitesse = distance < rayon ? map(distance, distanceArret, rayon, 0, this.maxSpeed) : this.maxSpeed;
    vitesseDesiree.setMag(vitesse);
    let force = p5.Vector.sub(vitesseDesiree, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // Tâche 10 : AVOID (Reynolds : obstacle avoidance), repris de 5-ObstacleAvoidance.
  // Couloir devant le véhicule ; l'obstacle le plus proche qui le coupe provoque une
  // force latérale (du côté opposé) + un léger freinage.
  avoid(obstacles) {
    let vitesse = this.vel.mag();
    if (vitesse < 0.01 || obstacles.length === 0) {
      return createVector(0, 0);
    }
    let avant = p5.Vector.div(this.vel, vitesse);
    let cote = createVector(-avant.y, avant.x);
    let longueurCouloir = this.r + this.distanceAnticipation * (vitesse / this.maxSpeed);

    let menace = null;
    let distanceMenace = Infinity;
    let lateralMenace = 0;
    obstacles.forEach((obstacle) => {
      let versObstacle = p5.Vector.sub(obstacle.pos, this.pos);
      let distanceAvant = versObstacle.dot(avant);
      let distanceLaterale = versObstacle.dot(cote);
      if (distanceAvant + obstacle.r < 0 || distanceAvant - obstacle.r > longueurCouloir) {
        return;
      }
      if (abs(distanceLaterale) > this.r + obstacle.r) {
        return;
      }
      if (distanceAvant < distanceMenace) {
        menace = obstacle;
        distanceMenace = distanceAvant;
        lateralMenace = distanceLaterale;
      }
    });

    if (Vehicle.debug) {
      push();
      translate(this.pos.x, this.pos.y);
      rotate(this.vel.heading());
      noFill();
      stroke(menace !== null ? color(255, 0, 0, 160) : color(255, 255, 255, 40));
      rect(0, -this.r, longueurCouloir, this.r * 2);
      pop();
    }

    if (menace === null) {
      return createVector(0, 0);
    }
    let urgence = constrain(1 - distanceMenace / longueurCouloir, 0.2, 1);
    let signe = lateralMenace >= 0 ? -1 : 1;
    let force = p5.Vector.mult(cote, signe * this.maxForce * urgence);
    force.add(p5.Vector.mult(avant, -this.maxForce * urgence * 0.5));
    return force;
  }

  // Tâche 10 : HIDE (Reynolds) : point caché derrière le bloc le plus proche,
  // du côté opposé à la menace ; on y va avec arrive().
  cachette(menace, blocs) {
    let meilleur = null;
    let record = Infinity;
    blocs.forEach((bloc) => {
      let direction = p5.Vector.sub(bloc.pos, menace.pos);
      direction.setMag(bloc.r + this.r + 15);
      let point = p5.Vector.add(bloc.pos, direction);
      let distance = p5.Vector.dist(this.pos, point);
      if (distance < record) {
        record = distance;
        meilleur = point;
      }
    });
    return meilleur;
  }

  hide(menace, blocs) {
    let point = this.cachette(menace, blocs);
    if (point === null) {
      return createVector(0, 0);
    }
    if (Vehicle.debug) {
      push();
      noFill();
      stroke(62, 224, 255, 160);
      drawingContext.setLineDash([3, 5]);
      line(this.pos.x, this.pos.y, point.x, point.y);
      drawingContext.setLineDash([]);
      circle(point.x, point.y, 12);
      pop();
    }
    return this.arrive(point);
  }

  // Tâche 10 : true si aucun bloc ne coupe le segment entre ce véhicule et "autre"
  ligneDeVueLibre(autre, blocs) {
    let ab = p5.Vector.sub(autre.pos, this.pos);
    let longueurCarre = ab.magSq();
    return !blocs.some((bloc) => {
      let t = longueurCarre === 0 ? 0 : constrain(p5.Vector.sub(bloc.pos, this.pos).dot(ab) / longueurCarre, 0, 1);
      let plusProche = p5.Vector.add(this.pos, p5.Vector.mult(ab, t));
      return p5.Vector.dist(plusProche, bloc.pos) < bloc.r;
    });
  }

  // Tâche 10 : sécurité, on ne reste jamais à l'intérieur d'un bloc
  sortirDesBlocs(blocs) {
    blocs.forEach((bloc) => {
      let ecart = p5.Vector.sub(this.pos, bloc.pos);
      let distanceMin = bloc.r + this.r * 0.8;
      let distance = ecart.mag();
      if (distance > 0 && distance < distanceMin) {
        ecart.setMag(distanceMin);
        this.pos = p5.Vector.add(bloc.pos, ecart);
        let normale = ecart.copy().normalize();
        let vitesseNormale = this.vel.dot(normale);
        if (vitesseNormale < 0) {
          this.vel.sub(p5.Vector.mult(normale, vitesseNormale));
        }
      }
    });
  }

  // Tâche 6 : rester dans l'écran (Reynolds : containment), repris de 3-Arrival_correction.
  // Près d'un bord, la vitesse désirée est "réfléchie" vers l'intérieur (comme au billard),
  // puis force = vitesse désirée - vitesse courante.
  boundaries(d = this.margeEcran) {
    let vitesseX = null;
    let vitesseY = null;

    if (this.pos.x < d) {
      vitesseX = this.maxSpeed;
    } else if (this.pos.x > width - d) {
      vitesseX = -this.maxSpeed;
    }
    if (this.pos.y < d) {
      vitesseY = this.maxSpeed;
    } else if (this.pos.y > height - d) {
      vitesseY = -this.maxSpeed;
    }

    // loin des bords : pas de force
    if (vitesseX === null && vitesseY === null) {
      return createVector(0, 0);
    }

    let vitesseDesiree = createVector(
      vitesseX !== null ? vitesseX : this.vel.x,
      vitesseY !== null ? vitesseY : this.vel.y,
    );
    vitesseDesiree.setMag(this.maxSpeed);
    let force = p5.Vector.sub(vitesseDesiree, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // Tâche 6 : sécurité si un véhicule dépasse quand même un bord : on le remet
  // au bord et on annule la composante de vitesse qui sort de l'écran
  // (au lieu de le faire réapparaître de l'autre côté comme edges())
  contraindreDansEcran() {
    if (this.pos.x < this.r) {
      this.pos.x = this.r;
      this.vel.x = max(this.vel.x, 0);
    } else if (this.pos.x > width - this.r) {
      this.pos.x = width - this.r;
      this.vel.x = min(this.vel.x, 0);
    }
    if (this.pos.y < this.r) {
      this.pos.y = this.r;
      this.vel.y = max(this.vel.y, 0);
    } else if (this.pos.y > height - this.r) {
      this.pos.y = height - this.r;
      this.vel.y = min(this.vel.y, 0);
    }
  }

  // Tâche 1 : renvoie true si "autre" est dans le rayon de détection
  detecte(autre) {
    return p5.Vector.dist(this.pos, autre.pos) < this.rayonDetection;
  }

  /*
   seek est une méthode qui permet de faire se rapprocher le véhicule de la cible passée en paramètre
   */
    seek(target) {
    // on calcule la direction vers la cible
    // C'est l'ETAPE 1 (action : se diriger vers une cible)
    let force = p5.Vector.sub(target, this.pos);

    // Dessous c'est l'ETAPE 2 : le pilotage (comment on se dirige vers la cible)
    // on limite ce vecteur à la longueur maxSpeed
    force.setMag(this.maxSpeed);
    // on calcule la force à appliquer pour atteindre la cible
    force.sub(this.vel);
    // on limite cette force à la longueur maxForce
    force.limit(this.maxForce);
    // on applique la force au véhicule
    return force;
  }

  // inverse de seek !
  flee(target, distanceDeDetection = Infinity) {
    return this.seek(target.pos, distanceDeDetection).mult(-1);
  }

  /* Poursuite d'un point devant la target !
     cette methode renvoie la force à appliquer au véhicule
  */
  pursue(target) {

    // On dessine le vecteur vitesse de la target (en mode debug)
    if (Vehicle.debug) {
      this.drawVector(target.pos, target.vel.copy().mult(10));
    }

    // TODO
    // 1 - calcul de la position future de la cible
    // on fait une copie de la vitesse de la target
    // (pour ne pas modifier la vitesse de la target)
    let targetAhead = target.vel.copy();

    // et on le multiplie par 10 (10 frames)
    // 2 - prediction dans 10 frames = 10 fois la longueur du vecteur
    // (on multiplie le vecteur vitesse par 10)
    // TODO
    targetAhead.mult(20);

    // 3 - on positionne  la target au bout de ce vecteur
    // (on ajoute ce vecteur à la position de la target)
    // TODO
    targetAhead.add(target.pos);

    // 4 -dessin du point devant la target
    // (en mode debug)
    if (Vehicle.debug) {
      fill("green");
      circle(targetAhead.x, targetAhead.y, 16);
    } 

    // 6 - appel à seek avec ce point comme cible 
    let force = this.seek(targetAhead);

    // n'oubliez pas, on renvoie la force à appliquer au véhicule !
    return force;
  }

  /* inverse de pursue
     cette methode renvoie la force à appliquer au véhicule
  */
  evade(target) {
    // TODO : on inverse la logique de pursue
    let force = this.pursue(target).mult(-1);
    return force;
  }

  /**  Fonction de poursuite parfaite (avec le point devant la
  target qui se rapproche quand le poursuiveur se rapproche)
  */
  pursuePerfect(vehicle) {
    // Use the Law of Sines (https://en.wikipedia.org/wiki/Law_of_sines)
    // to predict the right collision point
    const speed_ratio = vehicle.vel.mag() / this.maxSpeed;
    const target_angle = vehicle.vel.angleBetween(p5.Vector.sub(this.pos, vehicle.pos));
    const my_angle = asin(sin(target_angle) * speed_ratio);
    const dist = this.pos.dist(vehicle.pos);
    const prediction = dist * sin(my_angle) / sin(PI - my_angle - target_angle);

    // Protection : cible à l'arrêt, cible plus rapide que le poursuiveur (asin > 1)
    // ou triangle dégénéré -> la prédiction n'est pas un nombre valide :
    // on se contente de viser la cible directement (seek)
    if (!Number.isFinite(prediction) || prediction < 0 || vehicle.vel.magSq() === 0) {
      return this.seek(vehicle.pos);
    }

    const target = vehicle.vel.copy().setMag(prediction).add(vehicle.pos);
    
    // dessins d'aide (en mode debug)
    if (Vehicle.debug) {
      drawArrow(vehicle.pos, p5.Vector.mult(vehicle.vel, 20), 'red');
      drawArrow(this.pos, p5.Vector.sub(target, this.pos), 'green');
      fill(0, 255, 0);
      circle(target.x, target.y, 8);
    }
    return this.seek(target);
  }


  // applyForce est une méthode qui permet d'appliquer une force au véhicule
  // en fait on additionne le vecteurr force au vecteur accélération
  applyForce(force) {
    this.acc.add(force);
  }

  update() {
    // on ajoute l'accélération à la vitesse. L'accélération est un incrément de vitesse
    // (accélératiion = dérivée de la vitesse)
    this.vel.add(this.acc);
    // on contraint la vitesse à la valeur maxSpeed
    this.vel.limit(this.maxSpeed);
    // on ajoute la vitesse à la position. La vitesse est un incrément de position, 
    // (la vitesse est la dérivée de la position)
    this.pos.add(this.vel);

    // on remet l'accélération à zéro
    this.acc.set(0, 0);
  }

  // On dessine le véhicule
  show() {
    // formes fil de fer en blanc
    stroke(255);
    // épaisseur du trait = 2
    strokeWeight(2);

    // formes pleines en blanc
    fill(255);

    // sauvegarde du contexte graphique (couleur pleine, fil de fer, épaisseur du trait, 
    // position et rotation du repère de référence)
    push();
    // on déplace le repère de référence.
    translate(this.pos.x, this.pos.y);
    // et on le tourne. heading() renvoie l'angle du vecteur vitesse (c'est l'angle du véhicule)
    rotate(this.vel.heading());

    // Dessin d'un véhicule sous la forme d'un triangle. Comme s'il était droit, avec le 0, 0 en haut à gauche
    triangle(-this.r, -this.r / 2, -this.r, this.r / 2, this.r, 0);
    // Que fait cette ligne ?
    //this.edges();

    // draw velocity vector (en mode debug)
    pop();
    if (Vehicle.debug) {
      this.drawVector(this.pos, this.vel.copy().mult(10));
    }
  }

  drawVector(pos, v) {
    push();
    // Dessin du vecteur depuis pos comme origne
    strokeWeight(3);
    stroke("red");
    line(pos.x, pos.y, pos.x + v.x, pos.y + v.y);
    // dessine une petite fleche au bout du vecteur vitesse
    let arrowSize = 5;
    translate(pos.x + v.x , pos.y + v.y);
    rotate(v.heading());
    translate(-arrowSize / 2, 0);
    triangle(0, arrowSize / 2, 0, -arrowSize / 2, arrowSize, 0);
    pop();
  }

  // que fait cette méthode ?
  edges() {
    if (this.pos.x > width + this.r) {
      this.pos.x = -this.r;
    } else if (this.pos.x < -this.r) {
      this.pos.x = width + this.r;
    }
    if (this.pos.y > height + this.r) {
      this.pos.y = -this.r;
    } else if (this.pos.y < -this.r) {
      this.pos.y = height + this.r;
    }
  }
}

// draw an arrow for a vector at a given base position
function drawArrow(base, vec, myColor) {
  push();
  stroke(myColor);
  strokeWeight(3);
  fill(myColor);
  translate(base.x, base.y);
  line(0, 0, vec.x, vec.y);
  rotate(vec.heading());
  let arrowSize = 7;
  translate(vec.mag() - arrowSize, 0);
  triangle(0, arrowSize / 2, 0, -arrowSize / 2, arrowSize, 0);
  pop();
}