// Le labyrinthe (la ville) : une grille de cases (1 = mur, 0 = sol) creusée au hasard,
// style « avenues » (exploration en profondeur / backtracking : longs couloirs) ou style
// « quartiers » (algorithme de Prim : beaucoup d'embranchements). On le TRESSE ensuite
// (on supprime la plupart des culs-de-sac), on ouvre des boucles, on creuse des places
// (où sont posés les obstacles) et on garantit plusieurs routes vers la sortie : le voleur
// a toujours le choix pour semer la police. C'est un décor qui ne bouge jamais : ce n'est pas un Vehicle.
// Il fournit aussi le CHAMP DE FLUX (distances calculées en largeur depuis une case)
// que les chats suivent avec le comportement suivreChamp() de Vehicle.
class Labyrinthe {
  // couleurs de façade (brique, pierre, crépi, béton, brique foncée)
  static FACADES = [[150, 75, 60], [120, 110, 100], [190, 160, 120], [95, 100, 115], [135, 60, 55], [200, 190, 170]];
  static cacheTextures = {};

  constructor(cellulesX, cellulesY, zone, options) {
    this.cellulesX = cellulesX;
    this.cellulesY = cellulesY;
    this.cols = cellulesX * 2 + 1;
    this.rows = cellulesY * 2 + 1;
    this.taille = floor(min(zone.w / this.cols, zone.h / this.rows, options.tailleMax));
    this.x0 = zone.x + floor((zone.w - this.cols * this.taille) / 2);
    this.y0 = zone.y + floor((zone.h - this.rows * this.taille) / 2);
    this.grille = new Uint8Array(this.cols * this.rows).fill(1);
    this.salles = [];
    this.style = options.style || 'avenues';
    if (this.style === 'quartiers') {
      this.creuserPrim();
    } else {
      this.creuser();
    }
    this.tresser(options.tressage);
    this.ajouterBoucles(options.boucles);
    this.creerSalles(options.salles);
    this.libres = this.listerCasesLibres();
    this.routes = [];
    this.rendu = null;
  }

  index(c, r) {
    return r * this.cols + c;
  }

  estMur(c, r) {
    if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) {
      return true;
    }
    return this.grille[this.index(c, r)] === 1;
  }

  ouvrir(c, r) {
    this.grille[this.index(c, r)] = 0;
  }

  // backtracking : on avance vers une cellule voisine non visitée en cassant le mur
  // entre les deux ; dans une impasse, on revient en arrière (pile)
  creuser() {
    let visite = new Uint8Array(this.cellulesX * this.cellulesY);
    let depart = { i: floor(random(this.cellulesX)), j: floor(random(this.cellulesY)) };
    let pile = [depart];
    visite[depart.j * this.cellulesX + depart.i] = 1;
    this.ouvrir(depart.i * 2 + 1, depart.j * 2 + 1);
    const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (pile.length > 0) {
      let courant = pile[pile.length - 1];
      let possibles = directions.filter(([di, dj]) => {
        let i = courant.i + di;
        let j = courant.j + dj;
        return i >= 0 && j >= 0 && i < this.cellulesX && j < this.cellulesY && visite[j * this.cellulesX + i] === 0;
      });
      if (possibles.length === 0) {
        pile.pop();
        continue;
      }
      let [di, dj] = random(possibles);
      let suivant = { i: courant.i + di, j: courant.j + dj };
      visite[suivant.j * this.cellulesX + suivant.i] = 1;
      this.ouvrir(courant.i * 2 + 1 + di, courant.j * 2 + 1 + dj);
      this.ouvrir(suivant.i * 2 + 1, suivant.j * 2 + 1);
      pile.push(suivant);
    }
  }

  // Prim : on part d'une cellule et on ajoute à chaque fois une cellule AU HASARD parmi
  // toutes celles qui touchent la zone creusée -> beaucoup de petites branches
  creuserPrim() {
    let visite = new Uint8Array(this.cellulesX * this.cellulesY);
    let frontiere = [];
    const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    let ajouter = (i, j) => {
      visite[j * this.cellulesX + i] = 1;
      this.ouvrir(i * 2 + 1, j * 2 + 1);
      directions.forEach(([di, dj]) => {
        let ni = i + di;
        let nj = j + dj;
        if (ni >= 0 && nj >= 0 && ni < this.cellulesX && nj < this.cellulesY && visite[nj * this.cellulesX + ni] === 0) {
          frontiere.push({ i: ni, j: nj, di: -di, dj: -dj });
        }
      });
    };
    ajouter(floor(random(this.cellulesX)), floor(random(this.cellulesY)));
    while (frontiere.length > 0) {
      let k = floor(random(frontiere.length));
      let cellule = frontiere[k];
      frontiere[k] = frontiere[frontiere.length - 1];
      frontiere.pop();
      if (visite[cellule.j * this.cellulesX + cellule.i] === 1) {
        continue;
      }
      // on casse le mur vers la cellule déjà creusée dont elle vient
      this.ouvrir(cellule.i * 2 + 1 + cellule.di, cellule.j * 2 + 1 + cellule.dj);
      ajouter(cellule.i, cellule.j);
    }
  }

  // nombre de cases libres autour d'une case
  nbVoisinesLibres(c, r) {
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dc, dr]) => !this.estMur(c + dc, r + dr)).length;
  }

  // TRESSAGE : chaque cul-de-sac (cellule avec une seule sortie) est, avec la probabilité
  // donnée, relié à une cellule voisine en cassant un mur (de préférence vers un autre
  // cul-de-sac : on supprime ainsi deux impasses d'un coup)
  tresser(proportion) {
    for (let j = 0; j < this.cellulesY; j++) {
      for (let i = 0; i < this.cellulesX; i++) {
        let c = i * 2 + 1;
        let r = j * 2 + 1;
        if (this.nbVoisinesLibres(c, r) !== 1 || random() >= proportion) {
          continue;
        }
        let possibles = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([di, dj]) => {
          let ni = i + di;
          let nj = j + dj;
          return ni >= 0 && nj >= 0 && ni < this.cellulesX && nj < this.cellulesY && this.estMur(c + di, r + dj);
        });
        if (possibles.length === 0) {
          continue;
        }
        let impasses = possibles.filter(([di, dj]) => this.nbVoisinesLibres(c + di * 2, r + dj * 2) === 1);
        let [di, dj] = random(impasses.length > 0 ? impasses : possibles);
        this.ouvrir(c + di, r + dj);
      }
    }
  }

  // ROUTES DISJOINTES : on cherche le plus court chemin de a à b, on « bloque » ses cases,
  // on recommence… Le nombre de chemins trouvés = nombre de routes qui ne partagent
  // aucune case (hors départ et arrivée)
  routesDisjointes(a, b, maximum) {
    let bloquees = new Uint8Array(this.cols * this.rows);
    let routes = [];
    while (routes.length < maximum) {
      let route = this.cheminLargeur(a, b, bloquees);
      if (route === null) {
        break;
      }
      routes.push(route);
      route.forEach((k) => {
        if (!(k.c === a.c && k.r === a.r) && !(k.c === b.c && k.r === b.r)) {
          bloquees[this.index(k.c, k.r)] = 1;
        }
      });
      if (route.length <= 2) {
        break;
      }
    }
    return routes;
  }

  // plus court chemin (parcours en largeur) en évitant les cases bloquées ; null si aucun
  cheminLargeur(a, b, bloquees) {
    let parent = new Int32Array(this.cols * this.rows).fill(-1);
    let depart = this.index(a.c, a.r);
    let arrivee = this.index(b.c, b.r);
    parent[depart] = depart;
    let file = [depart];
    for (let k = 0; k < file.length && parent[arrivee] === -1; k++) {
      let ici = file[k];
      let c = ici % this.cols;
      let r = floor(ici / this.cols);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dc, dr]) => {
        if (this.estMur(c + dc, r + dr)) {
          return;
        }
        let n = this.index(c + dc, r + dr);
        if (parent[n] === -1 && bloquees[n] === 0) {
          parent[n] = ici;
          file.push(n);
        }
      });
    }
    if (parent[arrivee] === -1) {
      return null;
    }
    let route = [];
    for (let n = arrivee; n !== depart; n = parent[n]) {
      route.push({ c: n % this.cols, r: floor(n / this.cols) });
    }
    route.push({ c: a.c, r: a.r });
    return route.reverse();
  }

  // ouvre des murs entre cellules (surtout à côté de la dernière route trouvée) jusqu'à avoir
  // au moins nbRoutes routes disjointes de a à b ; renvoie true si la ville a changé
  garantirRoutes(a, b, nbRoutes) {
    let change = false;
    for (let essai = 0; essai < 400; essai++) {
      this.routes = this.routesDisjointes(a, b, nbRoutes);
      if (this.routes.length >= nbRoutes) {
        break;
      }
      let derniere = this.routes[this.routes.length - 1];
      let base = derniere !== undefined && random() < 0.7 ? random(derniere) : { c: floor(random(1, this.cols - 1)), r: floor(random(1, this.rows - 1)) };
      let [dc, dr] = random([[1, 0], [-1, 0], [0, 1], [0, -1]]);
      let c = base.c + dc;
      let r = base.r + dr;
      if (c > 0 && r > 0 && c < this.cols - 1 && r < this.rows - 1 && (c + r) % 2 === 1 && this.estMur(c, r)) {
        this.ouvrir(c, r);
        change = true;
      }
    }
    if (change) {
      this.libres = this.listerCasesLibres();
    }
    return change;
  }

  // un mur « entre deux cellules » a exactement une coordonnée impaire
  ajouterBoucles(proportion) {
    for (let r = 1; r < this.rows - 1; r++) {
      for (let c = 1; c < this.cols - 1; c++) {
        if ((c + r) % 2 === 1 && this.estMur(c, r) && random() < proportion) {
          this.ouvrir(c, r);
        }
      }
    }
  }

  // salle = rectangle de 2 ou 3 cellules sur 2, entièrement vidé ; on retient ses cases
  // intérieures (jamais sur le pourtour : un obstacle n'y bloque donc jamais le passage)
  creerSalles(nombre) {
    for (let k = 0; k < nombre; k++) {
      let largeur = floor(random(2, 4));
      let hauteur = 2;
      if (largeur > this.cellulesX || hauteur > this.cellulesY) {
        continue;
      }
      let i = floor(random(this.cellulesX - largeur + 1));
      let j = floor(random(this.cellulesY - hauteur + 1));
      let salle = { c0: i * 2 + 1, r0: j * 2 + 1, c1: (i + largeur) * 2 - 1, r1: (j + hauteur) * 2 - 1 };
      for (let r = salle.r0; r <= salle.r1; r++) {
        for (let c = salle.c0; c <= salle.c1; c++) {
          this.ouvrir(c, r);
        }
      }
      salle.interieur = [];
      for (let r = salle.r0 + 1; r < salle.r1; r++) {
        for (let c = salle.c0 + 1; c < salle.c1; c++) {
          salle.interieur.push({ c, r });
        }
      }
      this.salles.push(salle);
    }
  }

  listerCasesLibres() {
    let libres = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (!this.estMur(c, r)) {
          libres.push({ c, r });
        }
      }
    }
    return libres;
  }

  // une case est-elle à l'intérieur d'une salle (réservée aux obstacles) ?
  dansInterieurSalle(c, r) {
    return this.salles.some((s) => c > s.c0 && c < s.c1 && r > s.r0 && r < s.r1);
  }

  // --- conversions case <-> pixels ---
  centre(c, r) {
    return createVector(this.x0 + (c + 0.5) * this.taille, this.y0 + (r + 0.5) * this.taille);
  }

  caseDe(pos) {
    return { c: floor((pos.x - this.x0) / this.taille), r: floor((pos.y - this.y0) / this.taille) };
  }

  rectangleSalle(salle) {
    return {
      x: this.x0 + salle.c0 * this.taille,
      y: this.y0 + salle.r0 * this.taille,
      w: (salle.c1 - salle.c0 + 1) * this.taille,
      h: (salle.r1 - salle.r0 + 1) * this.taille,
    };
  }

  // murs (rectangles en pixels) autour d'une position, pour les comportements de Vehicle
  mursProches(pos, rayon) {
    let t = this.taille;
    let cMin = floor((pos.x - rayon - this.x0) / t);
    let cMax = floor((pos.x + rayon - this.x0) / t);
    let rMin = floor((pos.y - rayon - this.y0) / t);
    let rMax = floor((pos.y + rayon - this.y0) / t);
    let murs = [];
    for (let r = rMin; r <= rMax; r++) {
      for (let c = cMin; c <= cMax; c++) {
        if (this.estMur(c, r)) {
          murs.push({ x: this.x0 + c * t, y: this.y0 + r * t, w: t, h: t });
        }
      }
    }
    return murs;
  }

  // ligne de vue : on échantillonne le segment tous les quarts de case
  voit(a, b) {
    let d = p5.Vector.dist(a, b);
    let pas = max(1, ceil(d / (this.taille / 4)));
    for (let k = 1; k < pas; k++) {
      let x = lerp(a.x, b.x, k / pas);
      let y = lerp(a.y, b.y, k / pas);
      if (this.estMur(floor((x - this.x0) / this.taille), floor((y - this.y0) / this.taille))) {
        return false;
      }
    }
    return true;
  }

  // CHAMP DE FLUX : distance (en cases) de chaque case libre à la case but (parcours en
  // largeur) ; -1 = inaccessible
  champ(cBut, rBut) {
    let distances = new Int16Array(this.cols * this.rows).fill(-1);
    if (this.estMur(cBut, rBut)) {
      return distances;
    }
    let file = [cBut, rBut];
    distances[this.index(cBut, rBut)] = 0;
    for (let k = 0; k < file.length; k += 2) {
      let c = file[k];
      let r = file[k + 1];
      let suivante = distances[this.index(c, r)] + 1;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dc, dr]) => {
        let nc = c + dc;
        let nr = r + dr;
        if (!this.estMur(nc, nr) && distances[this.index(nc, nr)] === -1) {
          distances[this.index(nc, nr)] = suivante;
          file.push(nc, nr);
        }
      });
    }
    return distances;
  }

  distanceChamp(champ, c, r) {
    if (this.estMur(c, r)) {
      return -1;
    }
    return champ[this.index(c, r)];
  }

  // case voisine qui descend le champ (null si on est déjà au but ou hors du champ)
  prochaineCase(champ, c, r) {
    let record = this.distanceChamp(champ, c, r);
    if (record <= 0) {
      return null;
    }
    let meilleure = null;
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dc, dr]) => {
      let d = this.distanceChamp(champ, c + dc, r + dr);
      if (d >= 0 && d < record) {
        record = d;
        meilleure = { c: c + dc, r: r + dr };
      }
    });
    return meilleure;
  }

  // point à viser pour suivre le champ : la case d'après si on la voit déjà (virage
  // plus fluide), sinon la case suivante
  cibleChamp(champ, pos) {
    let ici = this.caseDe(pos);
    let n1 = this.prochaineCase(champ, ici.c, ici.r);
    if (n1 === null) {
      return null;
    }
    let n2 = this.prochaineCase(champ, n1.c, n1.r);
    if (n2 !== null) {
      let p2 = this.centre(n2.c, n2.r);
      if (this.voit(pos, p2)) {
        return p2;
      }
    }
    return this.centre(n1.c, n1.r);
  }

  dansSalle(c, r) {
    return this.salles.some((s) => c >= s.c0 && c <= s.c1 && r >= s.r0 && r <= s.r1);
  }

  // --- rendu 3D (calculé une seule fois par niveau) ---

  // immeubles : les cases de mur d'une même ligne sont fusionnées en un seul bloc
  // (beaucoup moins de box() à dessiner), avec une façade, une hauteur et des équipements
  // de toit au hasard ; une partie des blocs intérieurs devient un PARC (haie + arbres)
  calculerBlocs(hauteurMur) {
    this.blocs = [];
    this.positionsArbres = [];
    let t = this.taille;
    for (let r = 0; r < this.rows; r++) {
      let c = 0;
      while (c < this.cols) {
        if (!this.estMur(c, r)) {
          c += 1;
          continue;
        }
        let debut = c;
        while (c < this.cols && this.estMur(c, r) && c - debut < 4) {
          c += 1;
        }
        let interieur = r > 0 && r < this.rows - 1 && debut > 0 && c < this.cols;
        let bloc = {
          x: this.x0 + debut * t, y: this.y0 + r * t, w: (c - debut) * t, h: t, longueur: c - debut,
          hauteur: hauteurMur * random(0.85, 1.35), facade: floor(random(Labyrinthe.FACADES.length)),
          parc: interieur && random() < 0.16, toit: [],
        };
        if (bloc.parc) {
          bloc.hauteur = t * 0.22;
          for (let k = 0; k < bloc.longueur; k++) {
            this.positionsArbres.push(createVector(bloc.x + (k + 0.5) * t + random(-6, 6), bloc.y + t / 2 + random(-6, 6)));
          }
        } else {
          // climatiseurs, cheminées, château d'eau sur le toit
          let nb = floor(random(1, 2 + bloc.longueur));
          for (let k = 0; k < nb; k++) {
            bloc.toit.push({
              x: random(0.15, 0.85) * bloc.w, y: random(0.2, 0.8) * t, type: random() < 0.15 ? 'reservoir' : 'boite',
              l: random(6, 12), p: random(6, 10), h: random(4, 9),
            });
          }
        }
        this.blocs.push(bloc);
      }
    }
    // ceinture verte : une rangée d'arbres autour de la ville
    let largeur = this.cols * t;
    let hauteur = this.rows * t;
    for (let x = -t * 0.8; x <= largeur + t * 0.8; x += t * 1.8) {
      this.positionsArbres.push(createVector(this.x0 + x + random(-8, 8), this.y0 - t * 0.9 + random(-8, 8)));
      this.positionsArbres.push(createVector(this.x0 + x + random(-8, 8), this.y0 + hauteur + t * 0.9 + random(-8, 8)));
    }
    for (let y = t * 0.5; y <= hauteur - t * 0.5; y += t * 1.8) {
      this.positionsArbres.push(createVector(this.x0 - t * 0.9 + random(-8, 8), this.y0 + y + random(-8, 8)));
      this.positionsArbres.push(createVector(this.x0 + largeur + t * 0.9 + random(-8, 8), this.y0 + y + random(-8, 8)));
    }
  }

  // lampadaires : au coin des carrefours, contre un immeuble
  positionsLampadaires() {
    let positions = [];
    this.libres.forEach(({ c, r }) => {
      if (this.nbVoisinesLibres(c, r) < 3 || this.dansSalle(c, r) || random() > 0.45) {
        return;
      }
      let coins = [[1, 1], [1, -1], [-1, 1], [-1, -1]].filter(([dc, dr]) => this.estMur(c + dc, r + dr));
      if (coins.length > 0) {
        let [dc, dr] = random(coins);
        positions.push(this.centre(c, r).add(dc * this.taille * 0.4, dr * this.taille * 0.4));
      }
    });
    return positions;
  }

  // points où les pigeons se posent : les coins des places (là où l'on passe)
  perchoirs() {
    let points = [];
    this.salles.forEach((s) => {
      points.push(this.centre(s.c0, s.r0), this.centre(s.c1, s.r1), this.centre(s.c0, s.r1), this.centre(s.c1, s.r0));
    });
    return points;
  }

  // façade avec fenêtres, une texture par (couleur, longueur, jour / nuit), gardée en cache.
  // La nuit, des fenêtres sont allumées au hasard.
  static textureFacade(indice, longueur, nuit) {
    let cle = indice + '-' + longueur + '-' + nuit;
    if (!Labyrinthe.cacheTextures[cle]) {
      let [rouge, vert, bleu] = Labyrinthe.FACADES[indice];
      let g = createGraphics(64 * longueur, 64);
      g.pixelDensity(1);
      g.noStroke();
      g.background(nuit ? color(rouge * 0.28, vert * 0.28, bleu * 0.32) : color(rouge, vert, bleu));
      // corniche et soubassement
      g.fill(0, 0, 0, 50);
      g.rect(0, 0, g.width, 3);
      g.rect(0, 58, g.width, 6);
      let largeurFenetre = 64 / 3;
      for (let etage = 0; etage < 3; etage++) {
        for (let f = 0; f < 3 * longueur; f++) {
          let x = f * largeurFenetre + 5;
          let y = 7 + etage * 17;
          if (nuit) {
            let allumee = random() < 0.4;
            g.fill(allumee ? color(255, random(195, 235), random(110, 160)) : color(15, 20, 32));
          } else {
            g.fill(55, 75, 98);
          }
          g.rect(x, y, largeurFenetre - 10, 11);
          if (!nuit) {
            g.fill(255, 255, 255, 45);
            g.rect(x, y, (largeurFenetre - 10) * 0.35, 11);
            g.fill(0, 0, 0, 40);
            g.rect(x - 1, y + 11, largeurFenetre - 8, 2);
          }
        }
      }
      Labyrinthe.cacheTextures[cle] = g;
    }
    return Labyrinthe.cacheTextures[cle];
  }

  // texture du sol : rues en asphalte avec ligne pointillée, places pavées
  preparerRendu() {
    if (this.rendu !== null) {
      this.rendu.remove();
    }
    let t = this.taille;
    let echelle = min(1, 1600 / (max(this.cols, this.rows) * t));
    let g = createGraphics(ceil(this.cols * t * echelle), ceil(this.rows * t * echelle));
    g.pixelDensity(1);
    g.scale(echelle);
    g.noStroke();
    g.background(70, 70, 75);
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.estMur(c, r)) {
          continue;
        }
        let x = c * t;
        let y = r * t;
        if (this.dansSalle(c, r)) {
          // place pavée
          g.fill(150, 140, 125);
          g.rect(x, y, t, t);
          g.fill(125, 115, 100);
          for (let k = 0; k < 4; k++) {
            g.rect(x, y + k * t / 4, t, 1.5);
            g.rect(x + ((k % 2) * t / 8) + t / 4, y + k * t / 4, 1.5, t / 4);
            g.rect(x + ((k % 2) * t / 8) + 3 * t / 4, y + k * t / 4, 1.5, t / 4);
          }
        } else {
          // rue
          g.fill(48, 50, 56);
          g.rect(x, y, t, t);
          g.fill(230, 200, 60);
          let horizontale = !this.estMur(c - 1, r) || !this.estMur(c + 1, r);
          if (horizontale) {
            g.rect(x + t * 0.1, y + t * 0.48, t * 0.3, t * 0.04);
            g.rect(x + t * 0.6, y + t * 0.48, t * 0.3, t * 0.04);
          } else {
            g.rect(x + t * 0.48, y + t * 0.1, t * 0.04, t * 0.3);
            g.rect(x + t * 0.48, y + t * 0.6, t * 0.04, t * 0.3);
          }
        }
      }
    }
    // trottoirs : bordure claire le long des immeubles
    g.fill(165, 165, 160);
    let b = t * 0.08;
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.estMur(c, r)) {
          continue;
        }
        let x = c * t;
        let y = r * t;
        if (this.estMur(c, r - 1)) {
          g.rect(x, y, t, b);
        }
        if (this.estMur(c, r + 1)) {
          g.rect(x, y + t - b, t, b);
        }
        if (this.estMur(c - 1, r)) {
          g.rect(x, y, b, t);
        }
        if (this.estMur(c + 1, r)) {
          g.rect(x + t - b, y, b, t);
        }
      }
    }
    this.rendu = g;
  }

  // mini-carte (vue de dessus simplifiée), pixelsParCase pixels pour une case
  preparerCarte(pixelsParCase) {
    if (this.carte) {
      this.carte.remove();
    }
    this.pixelsCarte = pixelsParCase;
    let g = createGraphics(this.cols * pixelsParCase, this.rows * pixelsParCase);
    g.noStroke();
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        g.fill(this.estMur(c, r) ? color(30, 32, 40) : (this.dansSalle(c, r) ? color(120, 115, 105) : color(85, 88, 98)));
        g.rect(c * pixelsParCase, r * pixelsParCase, pixelsParCase, pixelsParCase);
      }
    }
    this.carte = g;
  }

  // façades texturées : les 4 côtés de chaque immeuble sont des plane() verticaux (box()
  // ferait tourner la texture sur certaines faces). La nuit, on les dessine sans éclairage :
  // les fenêtres allumées brillent.
  dessinerFacades(nuit) {
    push();
    noStroke();
    this.blocs.forEach((bloc) => {
      if (bloc.parc) {
        return;
      }
      let cx = bloc.x + bloc.w / 2;
      let cy = bloc.y + bloc.h / 2;
      let longue = Labyrinthe.textureFacade(bloc.facade, bloc.longueur, nuit);
      let courte = Labyrinthe.textureFacade(bloc.facade, 1, nuit);
      [[0, -bloc.h / 2, 0, bloc.w, longue], [0, bloc.h / 2, 0, bloc.w, longue],
        [-bloc.w / 2, 0, HALF_PI, bloc.h, courte], [bloc.w / 2, 0, HALF_PI, bloc.h, courte]].forEach(([dx, dy, angle, largeur, tex]) => {
        push();
        translate(cx + dx, cy + dy, bloc.hauteur / 2);
        rotateZ(angle);
        rotateX(-HALF_PI);
        texture(tex);
        plane(largeur, bloc.hauteur);
        pop();
      });
    });
    pop();
  }

  // sol texturé, toits (dalle + équipements), haies des parcs (éclairés normalement)
  dessinerSolEtToits() {
    let largeur = this.cols * this.taille;
    let hauteur = this.rows * this.taille;
    push();
    noStroke();
    push();
    translate(this.x0 + largeur / 2, this.y0 + hauteur / 2, -0.5);
    texture(this.rendu);
    plane(largeur, hauteur);
    pop();
    this.blocs.forEach((bloc) => {
      push();
      translate(bloc.x + bloc.w / 2, bloc.y + bloc.h / 2, bloc.hauteur);
      if (bloc.parc) {
        // haie taillée sur un muret de pierre
        translate(0, 0, -bloc.hauteur / 2);
        fill(150, 145, 135);
        box(bloc.w - 2, bloc.h - 2, bloc.hauteur);
        translate(0, 0, bloc.hauteur * 0.6);
        fill(55, 110, 50);
        box(bloc.w - 8, bloc.h - 8, bloc.hauteur * 0.7);
      } else {
        fill(70, 70, 75);
        translate(0, 0, 1);
        box(bloc.w, bloc.h, 2);
        bloc.toit.forEach((objet) => {
          push();
          translate(objet.x - bloc.w / 2, objet.y - bloc.h / 2, objet.h / 2);
          if (objet.type === 'reservoir') {
            rotateX(HALF_PI);
            fill(140, 100, 70);
            cylinder(objet.l * 0.5, objet.h * 1.8, 10, 1);
          } else {
            fill(185, 185, 190);
            box(objet.l, objet.p, objet.h);
          }
          pop();
        });
      }
      pop();
    });
    pop();
  }

  // debug : flèches du champ de flux vers la souris
  dessinerChamp(champ) {
    push();
    stroke(0, 90, 200, 110);
    strokeWeight(1.5);
    this.libres.forEach(({ c, r }) => {
      let suivante = this.prochaineCase(champ, c, r);
      if (suivante === null) {
        return;
      }
      let a = this.centre(c, r);
      let b = this.centre(suivante.c, suivante.r);
      let milieu = p5.Vector.lerp(a, b, 0.45);
      line(a.x, a.y, milieu.x, milieu.y);
      noStroke();
      fill(0, 90, 200, 110);
      circle(milieu.x, milieu.y, 4);
      stroke(0, 90, 200, 110);
    });
    pop();
  }
}
