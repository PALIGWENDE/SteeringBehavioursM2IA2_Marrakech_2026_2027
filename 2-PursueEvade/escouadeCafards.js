// Tâche 19 (arène) : l'escouade de cafards (un chef + des soldats en formation 4×4).
// @conteneur (cf. ARCHITECTURE.md : regroupe des Vehicle sans en être un)
// - calcule la place de chaque soldat dans la formation, derrière le chef ;
// - transmet l'ordre de tir du chef (le sketch crée alors les crachats) ;
// - si le chef est mangé, un soldat devient chef ;
// - un cafard mangé revient au bout de 5 s à un endroit au hasard et rejoint sa place.
class EscouadeCafards {
  constructor(nombre) {
    this.nombre = nombre;
    this.chef = null;
    this.soldats = [];
    this.espacement = 26;
    this.retours = [];
    this.delaiRetour = 5000;

    if (nombre > 0) {
      let x = random(width * 0.2, width * 0.6);
      let y = random(height * 0.3, height * 0.7);
      this.chef = new CafardChef(x, y);
      for (let i = 0; i < nombre - 1; i++) {
        this.soldats.push(new CafardSoldat(x - 30 - random(60), y + random(-60, 60), i));
      }
    }
  }

  tous() {
    return this.chef !== null ? [this.chef, ...this.soldats] : [...this.soldats];
  }

  // place n° numero (0, 1, 2…) : rangées de 4 derrière le chef, dans son repère
  place(numero) {
    let rangee = floor(numero / 4) + 1;
    let colonne = numero % 4;
    let decalage = createVector(-rangee * this.espacement, (colonne - 1.5) * this.espacement);
    let cap = this.chef.vel.magSq() > 0 ? this.chef.vel.heading() : 0;
    decalage.rotate(cap);
    return p5.Vector.add(this.chef.pos, decalage);
  }

  // renvoie la liste des soldats qui doivent tirer (vide si pas d'ordre)
  mettreAJour(teteJoueur, obstacles) {
    this.gererRetours();
    if (this.chef === null && this.soldats.length > 0) {
      this.promouvoirChef();
    }

    let tireurs = [];
    if (this.chef !== null) {
      let ordre = this.chef.applyBehaviors(teteJoueur, obstacles);
      this.chef.update();
      this.chef.contraindreDansEcran();
      if (ordre) {
        tireurs = [...this.soldats];
      }
    }

    this.soldats.forEach((soldat) => {
      let place = this.chef !== null ? this.place(soldat.numeroPlace) : soldat.pos.copy();
      soldat.applyBehaviors(place, this.chef, this.soldats, teteJoueur, obstacles);
      soldat.update();
      soldat.contraindreDansEcran();
    });
    return tireurs;
  }

  show() {
    this.soldats.forEach((soldat) => soldat.show());
    if (this.chef !== null) {
      this.chef.show();
    }
    if (Vehicle.debug && this.chef !== null) {
      push();
      noFill();
      stroke(255, 200, 60, 90);
      this.soldats.forEach((soldat) => {
        let place = this.place(soldat.numeroPlace);
        circle(place.x, place.y, 8);
      });
      pop();
    }
  }

  // un cafard a été mangé : il disparaît et reviendra dans 5 s
  manger(cafard) {
    let numero = cafard instanceof CafardChef ? null : cafard.numeroPlace;
    if (cafard === this.chef) {
      this.chef = null;
    } else {
      this.soldats = this.soldats.filter((soldat) => soldat !== cafard);
    }
    this.retours.push({ moment: millis() + this.delaiRetour, numero: numero });
  }

  // le soldat le plus proche de l'ancien chef devient chef (il garde sa position)
  promouvoirChef() {
    let promu = this.soldats.shift();
    this.chef = new CafardChef(promu.pos.x, promu.pos.y);
    this.chef.vel = promu.vel.copy();
    // la place libérée sera reprise par le prochain soldat qui revient
    this.retours.push({ moment: millis() + this.delaiRetour, numero: promu.numeroPlace });
    this.retours = this.retours.filter((retour) => retour.numero !== null);
  }

  gererRetours() {
    let maintenant = millis();
    let prets = this.retours.filter((retour) => retour.moment <= maintenant);
    this.retours = this.retours.filter((retour) => retour.moment > maintenant);
    prets.forEach((retour) => {
      let x = random(60, width - 60);
      let y = random(60, height - 60);
      if (this.chef === null) {
        this.chef = new CafardChef(x, y);
      } else {
        let numero = retour.numero !== null ? retour.numero : this.placeLibre();
        this.soldats.push(new CafardSoldat(x, y, numero));
      }
    });
  }

  // première place de la formation qui n'est occupée par aucun soldat
  placeLibre() {
    let prises = this.soldats.map((soldat) => soldat.numeroPlace);
    let numero = 0;
    while (prises.includes(numero)) {
      numero += 1;
    }
    return numero;
  }
}
