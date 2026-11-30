class Target extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.vel = p5.Vector.random2D();
    this.vel.mult(6);

    // propriété de la target
    this.rayonDetection = 100;

    // Tâche 1 : la cible peut lancer un leurre (avec un temps de rechargement)
    this.rechargementLeurre = 1500;
    this.prochainLeurre = 0;

    // Évasion : quand la cible voit qu'elle est détectée, elle sprinte et s'évade
    this.detectee = false;
    this.vitesseNormale = 3;
    this.vitesseFuite = 6;
    this.poidsEvasion = 2;
    // après avoir perdu la détection, la cible reste en alerte (et continue
    // de fuir) pendant dureeAlerte ms ; l'évasion n'est réussie qu'après
    this.dureeAlerte = 1500;
    this.derniereDetection = -Infinity;
    this.episodeDetection = false;
  }

  // Évasion : la cible a été détectée il y a moins de dureeAlerte ms
  enAlerte() {
    return millis() - this.derniereDetection < this.dureeAlerte;
  }

  // Évasion : à appeler à chaque frame avec le résultat de la détection.
  // Renvoie true si la cible vient de réussir une évasion.
  mettreAJourDetection(detectee) {
    this.detectee = detectee;
    if (detectee) {
      this.derniereDetection = millis();
      this.episodeDetection = true;
      return false;
    }
    if (this.episodeDetection && !this.enAlerte()) {
      this.episodeDetection = false;
      return true;
    }
    return false;
  }

  // Tâche 1 : la cible s'évade des menaces (attaquant, missiles) qui entrent
  // dans son rayon de détection.
  // Évasion : si elle se sait détectée (ou l'a été il y a peu), elle sprinte
  // (vitesseFuite) et s'évade de l'attaquant (evade = fuite de sa position future).
  applyBehaviors(menaces, attaquant = null) {
    if (this.enAlerte() && attaquant !== null) {
      this.maxSpeed = this.vitesseFuite;
      let forceEvasion = this.evade(attaquant);
      forceEvasion.mult(this.poidsEvasion);
      this.applyForce(forceEvasion);
    } else {
      this.maxSpeed = this.vitesseNormale;
    }

    menaces.forEach((menace) => {
      if (p5.Vector.dist(this.pos, menace.pos) < this.rayonDetection) {
        this.applyForce(this.evade(menace));
      }
    });

    // Tâche 6 : la cible reste dans l'écran (plus fort que la fuite pour ne pas
    // se faire coincer contre un bord)
    let forceBords = this.boundaries();
    forceBords.mult(4);
    this.applyForce(forceBords);
  }

  // Tâche 10 (scénario 2) : plusieurs chasseurs et des blocs.
  // - pas découverte : la cible se CACHE derrière le bloc le plus proche,
  //   du côté opposé au chasseur le plus proche (hide)
  // - découverte (en alerte) : elle sprinte et s'évade du chasseur le plus proche
  // - elle s'évade aussi des missiles proches, contourne les blocs, reste dans l'écran
  applyBehaviorsScenario2(chasseurs, missiles, blocs) {
    let menace = null;
    let record = Infinity;
    chasseurs.forEach((chasseur) => {
      let distance = p5.Vector.dist(this.pos, chasseur.pos);
      if (distance < record) {
        record = distance;
        menace = chasseur;
      }
    });

    if (this.enAlerte() && menace !== null) {
      this.maxSpeed = this.vitesseFuite;
      let forceEvasion = this.evade(menace);
      forceEvasion.mult(this.poidsEvasion);
      this.applyForce(forceEvasion);
    } else {
      this.maxSpeed = this.vitesseNormale;
      if (menace !== null && blocs.length > 0) {
        let forceCachette = this.hide(menace, blocs);
        forceCachette.mult(1.5);
        this.applyForce(forceCachette);
      }
    }

    missiles.forEach((missile) => {
      if (p5.Vector.dist(this.pos, missile.pos) < this.rayonDetection) {
        this.applyForce(this.evade(missile));
      }
    });

    let forceBlocs = this.avoid(blocs);
    forceBlocs.mult(3);
    this.applyForce(forceBlocs);

    let forceBords = this.boundaries();
    forceBords.mult(4);
    this.applyForce(forceBords);
  }

  // Tâche 1 : lance un leurre si le rechargement est terminé
  peutLancerLeurre() {
    return millis() >= this.prochainLeurre;
  }

  lancerLeurre() {
    this.prochainLeurre = millis() + this.rechargementLeurre;
    return new Leurre(this);
  }

  // Tâche 1 : touchée par un missile, la cible réapparaît ailleurs
  reapparaitre(blocs = []) {
    // Tâche 6 : réapparaît dans l'écran, hors de la marge des bords
    // Tâche 10 : et pas à l'intérieur d'un bloc (quelques essais au hasard)
    for (let essai = 0; essai < 30; essai++) {
      this.pos = createVector(
        random(this.margeEcran, width - this.margeEcran),
        random(this.margeEcran, height - this.margeEcran),
      );
      let dansUnBloc = blocs.some((bloc) => p5.Vector.dist(this.pos, bloc.pos) < bloc.r + this.r + 10);
      if (!dansUnBloc) {
        break;
      }
    }
    // une cible touchée n'a pas réussi son évasion
    this.episodeDetection = false;
    this.derniereDetection = -Infinity;
  }

  show() {

    push();

    // On dessine un cercle de detection (en mode debug)
    if (Vehicle.debug) {
      push();
      noFill();
      stroke("white");
      circle(this.pos.x, this.pos.y, this.rayonDetection * 2);

      // temps d'alerte restant (évasion)
      if (this.enAlerte()) {
        noStroke();
        fill("orange");
        textAlign(CENTER, TOP);
        textSize(12);
        let resteAlerte = (this.dureeAlerte - (millis() - this.derniereDetection)) / 1000;
        text(`alerte ${resteAlerte.toFixed(1)} s`, this.pos.x, this.pos.y + this.r + 4);
      }
      pop();
    }

    // on dessine la target
    // Tâche 9 : scène sans design -> cercle d'origine (rose, orange en alerte)
    if (!Vehicle.design) {
      stroke("white");
      strokeWeight(2);
      fill(this.enAlerte() ? "orange" : "pink");
      translate(this.pos.x, this.pos.y);
      circle(0, 0, this.r * 2);
      this.dessinerAlerte();
      pop();
      return;
    }

    // Tâche 8 (design) : noyau lumineux cyan, orange quand la cible est en alerte,
    // avec un anneau qui pulse
    let enAlerte = this.enAlerte();
    let couleurPrincipale = enAlerte ? color(255, 159, 28) : color(62, 224, 255);
    translate(this.pos.x, this.pos.y);

    // anneau pulsant (plus rapide en alerte)
    let pulsation = (sin(millis() * (enAlerte ? 0.015 : 0.005)) + 1) / 2;
    noFill();
    strokeWeight(2);
    stroke(red(couleurPrincipale), green(couleurPrincipale), blue(couleurPrincipale), 60 + 120 * pulsation);
    circle(0, 0, this.r * 2 + 8 + 10 * pulsation);

    // noyau avec halo
    Vehicle.lueur(25, enAlerte ? 'rgba(255, 159, 28, 0.9)' : 'rgba(62, 224, 255, 0.9)', this.pos.x, this.pos.y);
    noStroke();
    fill(couleurPrincipale);
    circle(0, 0, this.r * 2);
    drawingContext.shadowBlur = 0;
    fill(255, 255, 255, 220);
    circle(0, 0, this.r * 0.8);

    this.dessinerAlerte();

    pop();
  }

  // "!" au-dessus de la cible quand elle est détectée
  // (appelée avec le repère déjà centré sur la cible)
  dessinerAlerte() {
    if (this.detectee) {
      noStroke();
      fill("orange");
      textAlign(CENTER, BOTTOM);
      textSize(24);
      text("!", 0, -this.r - 4);
    }
  }
}