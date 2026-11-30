// 17-Football — foot en salle 5 contre 5 en 3D. Les Bleus jouent avec des RÈGLES écrites à
// la main, les Rouges avec un RÉSEAU DE NEURONES entraîné par l'algorithme génétique du prof.
// Tous les joueurs se déplacent uniquement par steering behaviors (pursue, arrive, seek,
// evade, interpose, séparation, containment) ; le ballon est conduit par arrive.
// Tu contrôles le joueur de ton équipe le plus proche du ballon.
// Simulation en 2D sur le terrain (x, y) ; rendu 3D (p5 WEBGL, z vers le haut).
// Aucune classe ici.

const DUREE_MATCH = 7200;

let etat = 'menu'; // menu | jeu | fin | entrainement
let mode = 'spectateur'; // bleus | rouges | spectateur
let enPause = false;
let match;
let entraineur = null;
let vitesseEntrainement = 20;
let cerveauRouges;
let origineCerveau = '';
let joueurControle = null;
let tribunes = [];
let particules = [];
let hud;
let oeil;
let visee;
let vue = 'tele';
let secousse = 0;
let liesse = 0;
let messageBut = 0;
let texteBut = '';

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  creerHud();
  cerveauRouges = chargerCerveau();
  match = new Match({ cerveauRouges, duree: DUREE_MATCH });
  let L = match.L;
  let W = match.W;
  tribunes = [new Tribune(L / 2, W + 45, L + 60, 0), new Tribune(L / 2, -45, L + 60, PI),
    new Tribune(-95, W / 2, W, HALF_PI), new Tribune(L + 95, W / 2, W, -HALF_PI)];
  oeil = createVector(L / 2, W + 500, 420);
  visee = createVector(L / 2, W / 2, 0);
}

function creerHud() {
  if (hud) {
    hud.remove();
  }
  hud = createGraphics(windowWidth, windowHeight);
  hud.elt.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;display:block;z-index:5;' +
    'width:' + windowWidth + 'px;height:' + windowHeight + 'px';
  hud.textFont('Inter');
}

// niveaux des Rouges : trois cerveaux pris pendant l'entraînement (débutant = génération 5,
// confirmé = génération 15, champion = fin), plus celui que TU as entraîné (touche 4 puis S)
const NOMS_NIVEAUX = { debutant: 'Débutant', confirme: 'Confirmé', champion: 'Champion', toi: 'Ton cerveau' };
let niveauRouges = 'champion';

function niveauxDisponibles() {
  let liste = ['debutant', 'confirme', 'champion'].filter((n) => CERVEAUX_ROUGES[n] !== null);
  try {
    if (localStorage.getItem('foot.cerveauRouges')) {
      liste.push('toi');
    }
  } catch (e) {
    // stockage indisponible
  }
  return liste;
}

function chargerCerveau() {
  if (niveauRouges === 'toi') {
    try {
      let json = JSON.parse(localStorage.getItem('foot.cerveauRouges'));
      origineCerveau = 'Ton cerveau (entraîné par toi, génération ' + json.generation + ')';
      return Cerveau.depuisJSON(json);
    } catch (e) {
      niveauRouges = 'champion';
    }
  }
  let json = CERVEAUX_ROUGES[niveauRouges];
  if (json) {
    origineCerveau = NOMS_NIVEAUX[niveauRouges] + ' (génération ' + json.generation + ')';
    return Cerveau.depuisJSON(json);
  }
  origineCerveau = 'pas encore entraîné (au hasard)';
  return new Cerveau(JoueurNeurones.NB_ENTREES, JoueurNeurones.NB_CACHES, JoueurNeurones.NB_SORTIES);
}

// touche N au menu : niveau suivant des Rouges
function changerNiveauRouges() {
  let liste = niveauxDisponibles();
  niveauRouges = liste[(liste.indexOf(niveauRouges) + 1) % liste.length];
  cerveauRouges = chargerCerveau();
  match = new Match({ cerveauRouges, duree: DUREE_MATCH });
}

function nouveauMatch(nouveauMode) {
  mode = nouveauMode;
  match = new Match({ cerveauRouges, duree: DUREE_MATCH, sensRouges: random([-1, 1]) });
  joueurControle = null;
  etat = 'jeu';
  enPause = false;
}

function matchAffiche() {
  return etat === 'entrainement' ? entraineur.match : match;
}

function equipeHumaine(m) {
  if (mode === 'bleus') {
    return m.bleus;
  }
  if (mode === 'rouges') {
    return m.rouges;
  }
  return null;
}

// --- boucle principale ---

function draw() {
  background(150, 190, 230);
  let m = matchAffiche();
  majCamera(m);
  ambientLight(135, 135, 140);
  directionalLight(220, 215, 200, 0.3, 0.5, -1);
  directionalLight(70, 70, 90, -0.4, -0.3, -0.5);

  if (!enPause) {
    if (etat === 'jeu' || etat === 'menu') {
      choisirJoueurControle(m);
      m.commande = lireCommande(m);
      m.pas();
      traiterEvenements(m);
      if (m.fini()) {
        if (etat === 'jeu') {
          etat = 'fin';
        } else {
          match = new Match({ cerveauRouges, duree: DUREE_MATCH });
        }
      }
    } else if (etat === 'entrainement') {
      entraineur.avancer(vitesseEntrainement);
    }
    particules.forEach((p) => {
      p.applyBehaviors();
      p.update();
    });
    particules = particules.filter((p) => !p.morte());
    liesse = max(0, liesse - 1);
    messageBut = max(0, messageBut - 1);
    secousse = secousse > 0.3 ? secousse * 0.88 : 0;
  }

  m = matchAffiche();
  dessinerStade(m);
  // en vue télé, la caméra est dans la tribune sud : on ne la dessine pas
  tribunes.forEach((t, i) => {
    if (!(i === 0 && vue === 'tele' && etat !== 'menu')) {
      t.show3D(liesse);
    }
  });
  m.joueurs.forEach((j) => j.show3D(m));
  m.ballon.show3D();
  particules.forEach((p) => p.show3D());
  if (Vehicle.debug) {
    dessinerDebug(m);
  }
  dessinerHud(m);
}

// le joueur humain contrôle le porteur de son équipe, sinon le plus proche du ballon
// (on ne change que s'il est nettement plus proche, pour ne pas sauter sans arrêt)
function choisirJoueurControle(m, force = false) {
  let equipe = equipeHumaine(m);
  m.joueurs.forEach((j) => {
    j.humain = false;
  });
  if (equipe === null || etat !== 'jeu') {
    joueurControle = null;
    return;
  }
  let candidat = m.porteur !== null && m.porteur.equipe === equipe && m.porteur.role !== 'gardien' ? m.porteur : equipe.plusProcheDuBallon(m);
  if (joueurControle === null || !equipe.joueurs.includes(joueurControle) || force || m.porteur === candidat ||
      p5.Vector.dist(candidat.pos, m.ballon.pos) < p5.Vector.dist(joueurControle.pos, m.ballon.pos) - 40) {
    joueurControle = candidat;
  }
  joueurControle.humain = true;
}

function lireCommande(m) {
  let x = (keyIsDown(RIGHT_ARROW) ? 1 : 0) - (keyIsDown(LEFT_ARROW) ? 1 : 0);
  let y = (keyIsDown(DOWN_ARROW) ? 1 : 0) - (keyIsDown(UP_ARROW) ? 1 : 0);
  let direction = createVector(x, y);
  // vue « joueur » : ↑ = vers le but adverse
  if (vue === 'joueur' && joueurControle !== null) {
    let avant = createVector(joueurControle.equipe.sens, 0);
    let droite = p5.Vector.fromAngle(avant.heading() + HALF_PI);
    direction = p5.Vector.mult(avant, -y).add(p5.Vector.mult(droite, x));
  }
  return { direction, sprint: keyIsDown(SHIFT) };
}

// effets spéciaux selon ce qui s'est passé pendant l'image
function traiterEvenements(m) {
  m.evenements.forEach((e) => {
    if (e.type === 'tir') {
      ajouterParticules(e.pos.x, e.pos.y, 2, 'herbe', 8);
      secousse = max(secousse, 2);
    } else if (e.type === 'tacle') {
      ajouterParticules(e.pos.x, e.pos.y, 2, 'herbe', 12);
      secousse = max(secousse, 3);
    } else if (e.type === 'but') {
      liesse = 200;
      messageBut = 150;
      secousse = 10;
      texteBut = 'BUUUT ! ' + e.equipe.nom + (e.joueur ? ' — n° ' + e.joueur.numero : '');
      ajouterParticules(e.pos.x, e.pos.y, 40, 'confetti', 80);
      tribunes.forEach((t) => ajouterParticules(t.pos.x + random(-200, 200), t.pos.y, 70, 'confetti', 25));
    }
  });
  m.evenements.length = 0;
}

function ajouterParticules(x, y, z, type, nombre) {
  for (let i = 0; i < nombre && particules.length < 500; i++) {
    particules.push(new Particule(x, y, z, type));
  }
}

// --- caméra ---

function majCamera(m) {
  let L = m.L;
  let W = m.W;
  let cible;
  if (etat === 'menu') {
    let a = frameCount * 0.002;
    cible = { oeil: createVector(L / 2 + cos(a) * 900, W / 2 + sin(a) * 700, 520), visee: createVector(L / 2, W / 2, 0) };
  } else if (vue === 'joueur' && joueurControle !== null) {
    let s = joueurControle.equipe.sens;
    cible = {
      oeil: createVector(joueurControle.pos.x - s * 170, joueurControle.pos.y, 120),
      visee: createVector(joueurControle.pos.x + s * 160, joueurControle.pos.y, 0),
    };
  } else {
    // vue télé : depuis la tribune, elle suit le ballon
    let x = constrain(m.ballon.pos.x, L * 0.22, L * 0.78);
    cible = { oeil: createVector(x, W + 230, 290), visee: createVector(x, W / 2 + 70, 0) };
  }
  oeil.lerp(cible.oeil, 0.06);
  visee.lerp(cible.visee, 0.08);
  let t = p5.Vector.random3D().mult(secousse);
  perspective(PI / 3.2, width / height, 5, 20000);
  camera(oeil.x + t.x, oeil.y + t.y, oeil.z + t.z, visee.x, visee.y, visee.z, 0, 0, -1);
}

// --- debug : postes, porteur, receveur ---

function dessinerDebug(m) {
  push();
  m.joueurs.forEach((j) => {
    if (j.role === 'gardien') {
      return;
    }
    let poste = j.equipe.poste(j, m);
    stroke(j.equipe.type === 'regles' ? color(80, 140, 255) : color(255, 90, 90));
    line(j.pos.x, j.pos.y, 1, poste.x, poste.y, 1);
    noStroke();
    fill(255, 255, 255, 120);
    push();
    translate(poste.x, poste.y, 1);
    circle(0, 0, 8);
    pop();
  });
  if (m.receveur) {
    stroke(255, 220, 0);
    line(m.ballon.pos.x, m.ballon.pos.y, 2, m.receveur.pos.x, m.receveur.pos.y, 2);
  }
  pop();
}

// --- interface 2D ---

function dessinerHud(m) {
  let g = hud;
  g.clear();
  if (etat === 'menu') {
    dessinerMenu(g);
    return;
  }
  if (etat === 'entrainement') {
    dessinerHudEntrainement(g, m);
  } else {
    dessinerTableau(g, m);
  }
  // le cerveau d'un Rouge en direct : celui qui est le plus près du ballon
  let rouge = m.rouges.plusProcheDuBallon(m);
  if (rouge !== null) {
    rouge.equipe.cerveau.predire(rouge.capteurs(m));
    dessinerCerveau(g, rouge.equipe.cerveau, g.width - 300, g.height - 300, 280, 285, 'Cerveau du Rouge n° ' + rouge.numero + ' (en direct)');
  }
  if (messageBut > 0) {
    g.push();
    g.textAlign(CENTER, CENTER);
    g.textStyle(BOLD);
    g.textSize(64 + sin(frameCount * 0.3) * 4);
    g.fill(0, 0, 0, 120);
    g.text(texteBut, g.width / 2 + 3, g.height * 0.35 + 3);
    g.fill(255, 220, 60);
    g.text(texteBut, g.width / 2, g.height * 0.35);
    g.pop();
  }
  if (etat === 'fin') {
    dessinerFin(g, m);
  } else if (enPause) {
    g.push();
    g.textAlign(CENTER, CENTER);
    g.textSize(40);
    g.fill(255);
    g.text('PAUSE (P)', g.width / 2, g.height / 2);
    g.pop();
  }
}

function dessinerTableau(g, m) {
  let restant = max(0, m.duree - m.temps) / 60;
  let chrono = nf(floor(restant / 60), 2) + ':' + nf(floor(restant % 60), 2);
  g.push();
  g.noStroke();
  g.fill(0, 0, 0, 180);
  g.rect(g.width / 2 - 260, 10, 520, 50, 12);
  g.fill(60, 110, 240);
  g.rect(g.width / 2 - 260, 10, 14, 50, 12, 0, 0, 12);
  g.fill(225, 50, 60);
  g.rect(g.width / 2 + 246, 10, 14, 50, 0, 12, 12, 0);
  g.textAlign(CENTER, CENTER);
  g.fill(255);
  g.textStyle(BOLD);
  g.textSize(15);
  g.text('BLEUS', g.width / 2 - 170, 28);
  g.text('ROUGES', g.width / 2 + 170, 28);
  g.textStyle(NORMAL);
  g.textSize(11);
  g.fill(190);
  g.text('règles' + (mode === 'bleus' ? ' · TOI' : ''), g.width / 2 - 170, 46);
  g.text('neurones' + (mode === 'rouges' ? ' · TOI' : ''), g.width / 2 + 170, 46);
  g.textStyle(BOLD);
  g.textSize(28);
  g.fill(255);
  g.text(m.bleus.buts + '  –  ' + m.rouges.buts, g.width / 2, 30);
  g.textSize(12);
  g.fill(255, 220, 60);
  g.text(chrono, g.width / 2, 51);
  g.textStyle(NORMAL);
  // commandes
  g.textAlign(LEFT, BOTTOM);
  g.textSize(12);
  g.fill(255);
  let aide = mode === 'spectateur' ? 'IA contre IA · V : caméra · P : pause · D : debug · M : menu'
    : 'Flèches : courir · Maj : sprint · Espace : tirer / tacler · X : passer · C : changer de joueur · V : caméra (' + vue + ') · P · D · M : menu';
  g.fill(0, 0, 0, 150);
  g.rect(10, g.height - 34, g.textWidth(aide) + 20, 26, 8);
  g.fill(255);
  g.text(aide, 20, g.height - 14);
  g.textAlign(LEFT, TOP);
  g.fill(220);
  g.text('Cerveau des Rouges : ' + origineCerveau, 14, 14);
  g.pop();
  if (joueurControle !== null) {
    dessinerFicheJoueur(g, joueurControle, 14, g.height - 200);
  }
}

// fiche du joueur contrôlé : son profil de poste (caractéristiques de 0 à 100)
function dessinerFicheJoueur(g, joueur, x, y) {
  let p = joueur.profil;
  let lignes = [['Vitesse', p.vitesse], ['Agilité', p.agilite], ['Tir', p.tir], ['Précision', p.precision],
    ['Tacle', p.tacle], ['Résistance', p.resistance], ['Passe', p.passe]];
  g.push();
  g.noStroke();
  g.fill(0, 0, 0, 170);
  g.rect(x, y, 230, 156, 10);
  g.fill(joueur.equipe.type === 'regles' ? color(90, 150, 255) : color(255, 90, 100));
  g.textAlign(LEFT, TOP);
  g.textStyle(BOLD);
  g.textSize(14);
  g.text('n° ' + joueur.numero + ' — ' + p.nom, x + 10, y + 8);
  g.textStyle(NORMAL);
  g.textSize(11);
  g.fill(200);
  g.text(p.poste + ' · contrôlé par toi', x + 10, y + 27);
  lignes.forEach(([nom, valeur], i) => {
    let ly = y + 46 + i * 15;
    g.fill(220);
    g.text(nom, x + 10, ly);
    g.fill(255, 255, 255, 30);
    g.rect(x + 85, ly + 3, 130, 7, 3);
    g.fill(valeur >= 85 ? color(255, 210, 60) : color(90, 200, 255));
    g.rect(x + 85, ly + 3, 130 * valeur / 100, 7, 3);
  });
  g.pop();
}

function dessinerFin(g, m) {
  let total = max(1, m.stats.Bleus.possession + m.stats.Rouges.possession);
  let lignes = [
    'FIN DU MATCH : BLEUS ' + m.bleus.buts + ' – ' + m.rouges.buts + ' ROUGES',
    'Possession : Bleus ' + round(100 * m.stats.Bleus.possession / total) + ' % · Rouges ' + round(100 * m.stats.Rouges.possession / total) + ' %',
    'Tirs : ' + m.stats.Bleus.tirs + ' – ' + m.stats.Rouges.tirs + ' · Passes : ' + m.stats.Bleus.passes + ' – ' + m.stats.Rouges.passes,
    'Entrée : retour au menu',
  ];
  g.push();
  g.noStroke();
  g.fill(0, 0, 0, 190);
  g.rect(g.width / 2 - 330, g.height / 2 - 100, 660, 200, 16);
  g.textAlign(CENTER, CENTER);
  lignes.forEach((l, i) => {
    g.fill(i === 0 ? color(255, 220, 60) : color(235));
    g.textSize(i === 0 ? 26 : 16);
    g.text(l, g.width / 2, g.height / 2 - 60 + i * 40);
  });
  g.pop();
}

function dessinerMenu(g) {
  g.push();
  g.noStroke();
  g.fill(0, 0, 0, 165);
  g.rect(0, 0, g.width, g.height);
  g.textAlign(CENTER, TOP);
  let x = g.width / 2;
  let y = max(20, g.height / 2 - 320);
  g.textStyle(BOLD);
  g.textSize(50);
  g.fill(255, 220, 60);
  g.text('FOOT STEERING 5 × 5', x, y);
  g.textSize(17);
  g.fill(235);
  g.text('Règles contre neurones — steering behaviors de Craig Reynolds', x, y + 64);
  g.textStyle(NORMAL);
  g.textSize(15);
  let lignes = [
    '🔵 BLEUS (sans neurones) : règles écrites à la main. Avec le ballon : seek du but + evade, tir, passe.',
    'Sans le ballon : pursue du ballon ou du porteur, interpose devant le but, arrive à son poste, séparation.',
    '🔴 ROUGES (avec neurones) : un réseau (17 capteurs → 12 → 7) choisit à chaque instant le poids de',
    'chaque steering behavior (pursue, arrive, seek, evade, interpose) et décide de tirer ou de passer.',
    'Il a été entraîné par l\'algorithme génétique du prof. 3 niveaux gardés : débutant, confirmé, champion.',
    'Profils par poste (les mêmes dans les deux équipes) : Le Mur (gardien), Le Roc (défenseur),',
    'Le Dribbleur et La Flèche (ailiers), Le Buteur (pivot) : vitesse, agilité, tir, tacle… différents.',
    '',
    'N : niveau des Rouges → ' + origineCerveau,
    '1 : jouer avec les BLEUS        2 : jouer avec les ROUGES        3 : regarder IA contre IA',
    '4 : ENTRAÎNEMENT — regarder les Rouges apprendre (génétique, en accéléré)',
    '',
    'Flèches : courir · Maj : sprint · Espace : tirer (ou tacler) · X : passer · C : changer de joueur',
    'V : caméra télé / derrière le joueur · P : pause · D : debug · M : menu',
  ];
  lignes.forEach((l, i) => {
    g.fill(i === 8 ? color(255, 220, 90) : (i === 9 || i === 10 ? color(120, 255, 160) : color(225)));
    g.textStyle(i >= 8 && i <= 10 ? BOLD : NORMAL);
    g.text(l, x, y + 110 + i * 26);
  });
  g.pop();
}

function dessinerHudEntrainement(g, m) {
  let e = entraineur;
  g.push();
  g.noStroke();
  g.fill(0, 0, 0, 175);
  g.rect(10, 10, 430, 250, 12);
  g.fill(255);
  g.textAlign(LEFT, TOP);
  g.textStyle(BOLD);
  g.textSize(16);
  g.text('ENTRAÎNEMENT DES ROUGES (algorithme génétique)', 22, 20);
  g.textStyle(NORMAL);
  g.textSize(13);
  g.text('Génération ' + e.generation + ' · individu ' + (e.indice + 1) + '/' + e.taillePopulation + ' · match ' + (e.manche + 1) + '/' + e.matchsParIndividu, 22, 46);
  g.text('Match en cours : Bleus ' + m.bleus.buts + ' – ' + m.rouges.buts + ' Rouges · vitesse × ' + vitesseEntrainement + ' (+ / -)', 22, 66);
  g.text('Meilleure note : ' + (e.meilleur ? nf(e.meilleurScore, 1, 1) + ' (génération ' + e.meilleur.generation + ')' : '—'), 22, 86);
  g.text('S : jouer avec ce champion · M : menu', 22, 106);
  // courbe des notes (meilleure en jaune, moyenne en bleu)
  let h = e.historique;
  let x0 = 22;
  let y0 = 130;
  let l = 400;
  let hh = 115;
  g.fill(255, 255, 255, 20);
  g.rect(x0, y0, l, hh);
  if (h.length > 0) {
    let mini = min(h.map((p) => p.moyenne));
    let maxi = max(h.map((p) => p.meilleur));
    let px = (i) => x0 + (h.length === 1 ? l / 2 : i * l / (h.length - 1));
    let py = (v) => y0 + hh - (v - mini) / max(1, maxi - mini) * hh;
    g.noFill();
    [['meilleur', color(255, 220, 60)], ['moyenne', color(90, 200, 255)]].forEach(([cle, couleur]) => {
      g.stroke(couleur);
      g.strokeWeight(2);
      g.beginShape();
      h.forEach((p, i) => g.vertex(px(i), py(p[cle])));
      g.endShape();
    });
  }
  g.pop();
}

// --- clavier, fenêtre ---

function keyPressed() {
  let m = matchAffiche();
  if (etat === 'menu') {
    if (key === 'n' || key === 'N') {
      changerNiveauRouges();
    } else if (key === '1') {
      nouveauMatch('bleus');
    } else if (key === '2') {
      nouveauMatch('rouges');
    } else if (key === '3') {
      nouveauMatch('spectateur');
    } else if (key === '4') {
      entraineur = new Entraineur(30, 2400);
      etat = 'entrainement';
    }
  } else if (etat === 'fin') {
    if (keyCode === ENTER) {
      etat = 'menu';
    }
  } else if (etat === 'entrainement') {
    if (key === '+' || key === '=') {
      vitesseEntrainement = min(400, vitesseEntrainement * 2);
    } else if (key === '-') {
      vitesseEntrainement = max(1, vitesseEntrainement / 2);
    } else if ((key === 's' || key === 'S') && entraineur.meilleur) {
      cerveauRouges = entraineur.meilleur.copie();
      try {
        let json = cerveauRouges.versJSON();
        json.generation = entraineur.meilleur.generation;
        localStorage.setItem('foot.cerveauRouges', JSON.stringify(json));
      } catch (e) {
        // stockage indisponible : le champion sert quand même pour cette session
      }
      niveauRouges = 'toi';
      origineCerveau = 'Ton cerveau (entraîné par toi, génération ' + entraineur.meilleur.generation + ')';
      etat = 'menu';
    } else if (key === 'm' || key === 'M') {
      etat = 'menu';
    }
  } else if (etat === 'jeu' && joueurControle !== null) {
    if (key === ' ') {
      if (m.porteur === joueurControle && joueurControle.recharge === 0) {
        joueurControle.tirer(m, 1.05);
      } else {
        joueurControle.tacle = 20;
      }
    } else if ((key === 'x' || key === 'X') && m.porteur === joueurControle && joueurControle.recharge === 0) {
      let preferee = m.commande.direction.magSq() > 0 ? m.commande.direction.copy().normalize() : p5.Vector.fromAngle(joueurControle.cap);
      let passe = joueurControle.meilleurePasse(m, preferee);
      if (passe.partenaire) {
        joueurControle.passer(m, passe.partenaire);
      }
    } else if (key === 'c' || key === 'C') {
      let equipe = equipeHumaine(m);
      let autres = equipe.joueursDeChamp().filter((j) => j !== joueurControle)
        .sort((a, b) => p5.Vector.dist(a.pos, m.ballon.pos) - p5.Vector.dist(b.pos, m.ballon.pos));
      joueurControle = autres[0];
    }
  }
  if (key === 'p' || key === 'P') {
    enPause = !enPause;
  } else if (key === 'd' || key === 'D') {
    Vehicle.debug = !Vehicle.debug;
  } else if (key === 'v' || key === 'V') {
    vue = vue === 'tele' ? 'joueur' : 'tele';
  } else if ((key === 'm' || key === 'M') && etat === 'jeu') {
    etat = 'menu';
  }
  if ([LEFT_ARROW, RIGHT_ARROW, UP_ARROW, DOWN_ARROW].includes(keyCode) || key === ' ') {
    return false;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  creerHud();
}
