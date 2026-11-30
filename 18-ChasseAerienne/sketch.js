// 18-ChasseAerienne — « Chasse aérienne » en 3D : tu pilotes un avion de chasse et tu
// POURSUIS des fugitifs qui FUIENT. À chaque niveau, ils sont plus nombreux et plus
// intelligents (chaque niveau leur apprend un nouveau comportement de Reynolds) ; à partir
// du niveau 3, des escorteurs te poursuivent et te tirent dessus.
// Tes missiles font PURSUE ; les fugitifs WANDER, FLEE, EVADE, HIDE, flocking, leurres.
// Simulation en vraie 3D (x, y au sol, z = altitude). Aucune classe ici.

const DUREE_NIVEAU = 120 * 60;
const BOITE = { x: 0, y: 0, l: 7000, p: 7000, zMin: 60, zMax: 1700 };

let etat = 'menu'; // menu | intro | jeu | crash | niveauFini | perdu
let enPause = false;
let niveau = 1;
let vies = 3;
let score = 0;
let meilleurScore = 0;
let temps = 0;
let minuteur = 0;
let joueur;
let fugitifs = [];
let escorteurs = [];
let missiles = [];
let leurres = [];
let montagnes = [];
let nuages = [];
let eclats = [];
let cibleVerrouillee = null;
let vue = 'poursuite';
let oeil;
let visee;
let secousse = 0;
let messages = [];
let hud;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  creerHud();
  meilleurScore = lireMeilleurScore();
  creerMonde();
  construireNiveau(1);
  oeil = createVector(BOITE.l / 2 - 300, BOITE.p / 2, 700);
  visee = createVector(BOITE.l / 2, BOITE.p / 2, 500);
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

// montagnes (loin du centre, où le joueur démarre) et nuages
function creerMonde() {
  montagnes = [];
  while (montagnes.length < 32) {
    let x = random(300, BOITE.l - 300);
    let y = random(300, BOITE.p - 300);
    if (dist(x, y, BOITE.l / 2, BOITE.p / 2) > 700) {
      montagnes.push(new Montagne(x, y, random(180, 380), random(350, 900)));
    }
  }
  nuages = [];
  for (let i = 0; i < 20; i++) {
    nuages.push(new Nuage(random(BOITE.l), random(BOITE.p), random(900, 1400)));
  }
}

// intelligence des fugitifs selon le niveau
function qiNiveau(n) {
  return min(0.1 + 0.125 * (n - 1), 1);
}

function construireNiveau(n) {
  niveau = n;
  let qi = qiNiveau(n);
  joueur = new AvionJoueur(BOITE.l / 2, BOITE.p / 2, 500);
  joueur.invincible = 120;
  fugitifs = [];
  let nombre = min(2 + n, 14);
  while (fugitifs.length < nombre) {
    let p = createVector(random(400, BOITE.l - 400), random(400, BOITE.p - 400), random(300, 1100));
    if (dist(p.x, p.y, joueur.pos.x, joueur.pos.y) > 1500 && !montagnes.some((m) => m.contient(p))) {
      fugitifs.push(new Fugitif(p.x, p.y, p.z, qi));
    }
  }
  escorteurs = [];
  for (let i = 0; i < (n >= 3 ? floor((n - 1) / 2) : 0); i++) {
    let a = random(TWO_PI);
    escorteurs.push(new Escorteur(joueur.pos.x + cos(a) * 2500, joueur.pos.y + sin(a) * 2500, 700));
  }
  missiles = [];
  leurres = [];
  eclats = [];
  cibleVerrouillee = null;
  temps = DUREE_NIVEAU;
}

function nouvellePartie() {
  vies = 3;
  score = 0;
  construireNiveau(1);
  lancerIntro();
}

function lancerIntro() {
  etat = 'intro';
  minuteur = 200;
}

// --- boucle principale ---

function draw() {
  background(150, 190, 230);
  majCamera();
  noLights();
  dessinerCiel(oeil);
  ambientLight(150, 150, 155);
  directionalLight(255, 245, 225, 0.4, 0.3, -1);
  directionalLight(70, 80, 100, -0.5, -0.4, -0.3);
  dessinerSol(BOITE);

  if (!enPause) {
    if (etat === 'jeu') {
      mettreAJourJeu();
    } else if (etat === 'menu') {
      // en fond du menu : les fugitifs se promènent
      fugitifs.forEach((f) => {
        f.applyBehaviors(contexte());
        f.update();
      });
    } else {
      minuteur -= 1;
      if (etat === 'crash') {
        fugitifs.forEach((f) => {
          f.applyBehaviors(contexte());
          f.update();
        });
      }
      if (minuteur <= 0) {
        finDeSequence();
      }
    }
    nuages.forEach((n) => {
      n.applyBehaviors(BOITE);
      n.update();
    });
    eclats.forEach((e) => e.update());
    eclats = eclats.filter((e) => !e.morte());
    secousse = secousse > 0.3 ? secousse * 0.9 : 0;
  }

  montagnes.forEach((m) => m.show3D());
  fugitifs.forEach((f) => f.show3D());
  escorteurs.forEach((e) => e.show3D());
  // en vue cockpit, on est DANS l'avion : on ne le dessine pas
  if (etat !== 'crash' && !(vue === 'cockpit' && etat !== 'menu')) {
    joueur.show3D();
  }
  missiles.forEach((m) => m.show3D());
  leurres.forEach((l) => l.show3D());
  eclats.forEach((e) => e.show3D());
  if (cibleVerrouillee !== null && etat === 'jeu') {
    dessinerVerrou(cibleVerrouillee);
  }
  nuages.forEach((n) => n.show3D());
  dessinerHud();
}

function contexte() {
  return { joueur, missiles, fugitifs, escorteurs, montagnes, boite: BOITE, lacherLeurre: (f) => leurres.push(new Leurre(f)) };
}

function mettreAJourJeu() {
  temps -= 1;
  joueur.applyBehaviors(lireCommande(), BOITE);
  joueur.update();
  if (joueur.invincible === 0 && (joueur.pos.z < 10 || montagnes.some((m) => m.contient(joueur.pos)))) {
    ecraser('Tu t\'es écrasé !');
    return;
  }

  let ctx = contexte();
  fugitifs.forEach((f) => {
    f.applyBehaviors(ctx);
    f.update();
    if (f.pos.z < 10 || montagnes.some((m) => m.contient(f.pos))) {
      f.mort = true;
      exploser(f.pos, 1);
      abattu(f, 'Un fugitif s\'est écrasé !');
    }
  });
  escorteurs.forEach((e) => {
    let tir = e.applyBehaviors(ctx);
    e.update();
    if (tir !== null) {
      missiles.push(tir);
      ajouterMessage('⚠ Missile ennemi ! Vire serré !', color(255, 90, 60));
    }
    if (joueur.invincible === 0 && p5.Vector.dist(e.pos, joueur.pos) < e.r + joueur.r) {
      ecraser('Collision avec un escorteur !');
    }
  });
  leurres.forEach((l) => {
    l.applyBehaviors();
    l.update();
  });
  missiles.forEach((m) => {
    m.applyBehaviors(leurres);
    m.update();
    if (m.mort) {
      return;
    }
    if (m.touche()) {
      m.mort = true;
      exploser(m.pos, m.cible instanceof Leurre ? 0.4 : 1);
      if (m.cible instanceof Leurre) {
        m.cible.mort = true;
        ajouterMessage('Ton missile a suivi un leurre !', color(255, 220, 90));
      } else if (m.cible === joueur) {
        if (joueur.invincible === 0) {
          ecraser('Touché par un missile ennemi !');
        }
      } else if (!m.cible.mort) {
        m.cible.mort = true;
        abattu(m.cible, 'Fugitif abattu !');
      }
    }
  });
  missiles = missiles.filter((m) => !m.mort);
  leurres = leurres.filter((l) => !l.mort);
  fugitifs = fugitifs.filter((f) => !f.mort);
  if (etat !== 'jeu') {
    return;
  }

  // verrouillage : le fugitif le plus proche dans un cône de 20° devant toi, à moins de 1400
  cibleVerrouillee = null;
  let record = Infinity;
  let avant = joueur.avant();
  fugitifs.forEach((f) => {
    let vers = p5.Vector.sub(f.pos, joueur.pos);
    let d = vers.mag();
    if (d < 1400 && avant.dot(vers.normalize()) > cos(radians(20)) && d < record) {
      record = d;
      cibleVerrouillee = f;
    }
  });

  if (fugitifs.length === 0) {
    let bonus = floor(temps / 60) * 10;
    score += bonus;
    etat = 'niveauFini';
    minuteur = 220;
    messages = [];
    ajouterMessage('Niveau ' + niveau + ' terminé ! Bonus temps +' + bonus, color(120, 255, 150));
  } else if (temps <= 0) {
    ecraser('Temps écoulé : les fugitifs se sont échappés !');
  }
}

function abattu(fugitif, texte) {
  score += 100 * niveau;
  ajouterMessage(texte + ' +' + 100 * niveau, color(120, 255, 150));
}

function exploser(pos, puissance) {
  for (let i = 0; i < 30 * puissance; i++) {
    eclats.push(new Eclat(pos.x, pos.y, pos.z, 4 * puissance, false));
  }
  for (let i = 0; i < 15 * puissance; i++) {
    eclats.push(new Eclat(pos.x, pos.y, pos.z, 1.5 * puissance, true));
  }
  if (p5.Vector.dist(pos, joueur.pos) < 900) {
    secousse = max(secousse, 8 * puissance);
  }
}

function ecraser(texte) {
  exploser(joueur.pos, 1.5);
  secousse = 18;
  vies -= 1;
  etat = 'crash';
  minuteur = 140;
  ajouterMessage(texte, color(255, 90, 60));
}

function finDeSequence() {
  if (etat === 'intro') {
    etat = 'jeu';
  } else if (etat === 'niveauFini') {
    construireNiveau(niveau + 1);
    lancerIntro();
  } else if (etat === 'crash') {
    if (vies <= 0) {
      etat = 'perdu';
      enregistrerMeilleurScore();
    } else {
      // on repart du même niveau, avec les fugitifs restants
      let restants = fugitifs;
      construireNiveau(niveau);
      fugitifs = restants;
      lancerIntro();
    }
  }
}

function ajouterMessage(texte, couleur) {
  messages.push({ texte, couleur, vie: 180 });
  if (messages.length > 4) {
    messages.shift();
  }
}

function lireCommande() {
  return {
    lacet: (keyIsDown(RIGHT_ARROW) ? 1 : 0) - (keyIsDown(LEFT_ARROW) ? 1 : 0),
    profondeur: (keyIsDown(UP_ARROW) ? 1 : 0) - (keyIsDown(DOWN_ARROW) ? 1 : 0),
    boost: keyIsDown(SHIFT),
  };
}

// --- caméra ---

function majCamera() {
  let cible;
  if (etat === 'menu') {
    let a = frameCount * 0.002;
    cible = { oeil: createVector(BOITE.l / 2 + cos(a) * 2600, BOITE.p / 2 + sin(a) * 2600, 1500), visee: createVector(BOITE.l / 2, BOITE.p / 2, 300) };
  } else {
    let avant = joueur.avant();
    if (vue === 'cockpit') {
      cible = { oeil: p5.Vector.add(joueur.pos, p5.Vector.mult(avant, 12)).add(0, 0, 6), visee: p5.Vector.add(joueur.pos, p5.Vector.mult(avant, 400)) };
    } else {
      cible = { oeil: p5.Vector.sub(joueur.pos, p5.Vector.mult(avant, 120)).add(0, 0, 38), visee: p5.Vector.add(joueur.pos, p5.Vector.mult(avant, 200)) };
    }
  }
  let rapide = (vue === 'cockpit' && etat !== 'menu') || etat === 'menu';
  oeil.lerp(cible.oeil, rapide ? 0.5 : 0.12);
  visee.lerp(cible.visee, rapide ? 0.5 : 0.15);
  let t = p5.Vector.random3D().mult(secousse);
  perspective(PI / 3, width / height, 3, 40000);
  camera(oeil.x + t.x, oeil.y + t.y, oeil.z + t.z, visee.x, visee.y, visee.z, 0, 0, -1);
}

// cible verrouillée : cadre rouge qui tourne autour d'elle
function dessinerVerrou(cible) {
  push();
  translate(cible.pos.x, cible.pos.y, cible.pos.z);
  rotateZ(frameCount * 0.05);
  noFill();
  stroke(255, 40, 40);
  strokeWeight(2);
  box(cible.r * 3.2);
  pop();
}

// --- interface 2D ---

function dessinerHud() {
  let g = hud;
  g.clear();
  if (etat === 'menu') {
    dessinerMenu(g);
    return;
  }
  // réticule
  g.push();
  g.noFill();
  g.stroke(cibleVerrouillee ? color(255, 60, 60) : color(255, 255, 255, 160));
  g.strokeWeight(2);
  g.circle(g.width / 2, g.height / 2 - 40, 34);
  g.line(g.width / 2 - 26, g.height / 2 - 40, g.width / 2 - 12, g.height / 2 - 40);
  g.line(g.width / 2 + 12, g.height / 2 - 40, g.width / 2 + 26, g.height / 2 - 40);
  g.pop();

  // bandeau
  g.push();
  g.noStroke();
  g.fill(0, 0, 0, 150);
  g.rect(10, 10, 320, 120, 10);
  g.fill(255);
  g.textAlign(LEFT, TOP);
  g.textStyle(BOLD);
  g.textSize(16);
  g.text('NIVEAU ' + niveau + '   ' + '♥'.repeat(max(0, vies)), 22, 20);
  g.textStyle(NORMAL);
  g.textSize(13);
  g.text('Score ' + score + '   ·   meilleur ' + meilleurScore, 22, 44);
  g.text('Fugitifs restants : ' + fugitifs.length + (escorteurs.length > 0 ? '   ·   escorteurs : ' + escorteurs.length : ''), 22, 64);
  let s = max(0, floor(temps / 60));
  g.text('Temps : ' + floor(s / 60) + ':' + nf(s % 60, 2) + '   ·   altitude ' + round(joueur.pos.z), 22, 84);
  g.fill(cibleVerrouillee ? color(255, 80, 80) : color(180));
  g.text(cibleVerrouillee ? (joueur.recharge === 0 ? '■ VERROUILLÉ — Espace : tirer' : '■ VERROUILLÉ — rechargement…') : 'Mets un fugitif dans le viseur pour verrouiller', 22, 104);
  g.pop();

  dessinerIntelligence(g, g.width - 330, 10);
  dessinerRadar(g, g.width - 110, g.height - 120, 95);

  // messages
  g.push();
  g.textAlign(CENTER, CENTER);
  g.textSize(20);
  g.textStyle(BOLD);
  messages.forEach((m, i) => {
    m.vie -= 1;
    g.fill(red(m.couleur), green(m.couleur), blue(m.couleur), min(255, m.vie * 4));
    g.text(m.texte, g.width / 2, g.height * 0.22 + i * 30);
  });
  messages = messages.filter((m) => m.vie > 0);
  g.pop();

  // aide
  g.push();
  g.noStroke();
  g.textSize(12);
  let aide = '← → : virer · ↑ ↓ : monter / descendre · Maj : postcombustion · Espace : missile · C : vue ' +
    (vue === 'cockpit' ? 'poursuite' : 'cockpit') + ' · P : pause · D : debug · M : menu';
  g.fill(0, 0, 0, 150);
  g.rect(10, g.height - 34, g.textWidth(aide) + 20, 26, 8);
  g.fill(255);
  g.textAlign(LEFT, BOTTOM);
  g.text(aide, 20, g.height - 14);
  g.pop();

  if (etat === 'intro') {
    dessinerIntro(g);
  } else if (etat === 'perdu') {
    panneau(g, ['FIN DE LA CHASSE', 'Score : ' + score + '   ·   niveau atteint : ' + niveau, 'Meilleur score : ' + meilleurScore, 'Entrée : rejouer'], color(255, 200, 80));
  } else if (enPause) {
    panneau(g, ['PAUSE', 'P pour reprendre'], color(255));
  }
}

// ce que les fugitifs savent faire à ce niveau
function dessinerIntelligence(g, x, y) {
  let qi = qiNiveau(niveau);
  g.push();
  g.noStroke();
  g.fill(0, 0, 0, 150);
  g.rect(x, y, 320, 150, 10);
  g.fill(255, 120, 100);
  g.textStyle(BOLD);
  g.textSize(14);
  g.textAlign(LEFT, TOP);
  g.text('INTELLIGENCE DES FUGITIFS', x + 12, y + 10);
  g.fill(255, 255, 255, 40);
  g.rect(x + 12, y + 32, 296, 8, 4);
  g.fill(255, 90, 80);
  g.rect(x + 12, y + 32, 296 * qi, 8, 4);
  g.textStyle(NORMAL);
  g.textSize(11);
  Fugitif.COMPETENCES.forEach((c, i) => {
    let acquise = qi >= c.qi;
    g.fill(acquise ? color(255, 230, 200) : color(120));
    g.text((acquise ? '✔ ' : '· ') + c.texte, x + 12, y + 48 + i * 16);
  });
  g.pop();
}

// radar vu de dessus, tourné avec l'avion (devant = en haut)
function dessinerRadar(g, cx, cy, rayon) {
  let portee = 3500;
  g.push();
  g.noStroke();
  g.fill(0, 40, 20, 170);
  g.circle(cx, cy, rayon * 2);
  g.noFill();
  g.stroke(80, 255, 120, 90);
  g.circle(cx, cy, rayon);
  g.line(cx, cy - rayon, cx, cy + rayon);
  g.line(cx - rayon, cy, cx + rayon, cy);
  g.noStroke();
  let point = (pos) => {
    let dx = pos.x - joueur.pos.x;
    let dy = pos.y - joueur.pos.y;
    let a = atan2(dy, dx) - joueur.cap;
    let r = min(rayon - 4, sqrt(dx * dx + dy * dy) / portee * rayon);
    return { x: cx + r * sin(a), y: cy - r * cos(a) };
  };
  montagnes.forEach((m) => {
    let p = point(m.pos);
    g.fill(160, 140, 110, 120);
    g.circle(p.x, p.y, max(3, m.rayon / portee * rayon * 2));
  });
  fugitifs.forEach((f) => {
    let p = point(f.pos);
    g.fill(f === cibleVerrouillee ? color(255, 255, 0) : color(255, 70, 60));
    g.circle(p.x, p.y, 7);
  });
  escorteurs.forEach((e) => {
    let p = point(e.pos);
    g.fill(30);
    g.stroke(255, 60, 60);
    g.square(p.x - 4, p.y - 4, 8);
    g.noStroke();
  });
  missiles.forEach((m) => {
    let p = point(m.pos);
    g.fill(m.ami ? color(255) : color(255, 150, 0));
    g.circle(p.x, p.y, 4);
  });
  g.fill(120, 200, 255);
  g.triangle(cx, cy - 7, cx - 5, cy + 5, cx + 5, cy + 5);
  g.fill(200);
  g.textAlign(CENTER, TOP);
  g.textSize(11);
  g.text('RADAR', cx, cy + rayon + 4);
  g.pop();
}

function dessinerIntro(g) {
  let qi = qiNiveau(niveau);
  let nouvelles = Fugitif.COMPETENCES.filter((c) => c.qi <= qi && c.qi > qiNiveau(niveau - 1));
  let lignes = ['NIVEAU ' + niveau, fugitifs.length + ' fugitifs à abattre' + (escorteurs.length > 0 ? ' · ' + escorteurs.length + ' escorteur(s) te chassent' : '')];
  if (niveau > 1 && nouvelles.length > 0) {
    lignes.push('Les fugitifs ont appris : ' + nouvelles.map((c) => c.texte).join(' ; '));
  } else if (niveau > 1) {
    lignes.push('Les fugitifs sont plus rapides et voient plus loin');
  }
  panneau(g, lignes, color(255, 220, 90));
}

function panneau(g, lignes, couleurTitre) {
  g.push();
  g.noStroke();
  g.fill(0, 0, 0, 170);
  let h = 60 + lignes.length * 36;
  g.rect(g.width / 2 - 380, g.height / 2 - h / 2, 760, h, 16);
  g.textAlign(CENTER, CENTER);
  lignes.forEach((l, i) => {
    g.fill(i === 0 ? couleurTitre : color(235));
    g.textStyle(i === 0 ? BOLD : NORMAL);
    g.textSize(i === 0 ? 36 : 16);
    g.text(l, g.width / 2, g.height / 2 - h / 2 + 45 + i * 38);
  });
  g.pop();
}

function dessinerMenu(g) {
  g.push();
  g.noStroke();
  g.fill(0, 0, 0, 150);
  g.rect(0, 0, g.width, g.height);
  g.textAlign(CENTER, TOP);
  let x = g.width / 2;
  let y = max(30, g.height / 2 - 260);
  g.textStyle(BOLD);
  g.textSize(52);
  g.fill(255, 220, 90);
  g.text('CHASSE AÉRIENNE', x, y);
  g.textSize(17);
  g.fill(235);
  g.text('Pursue / evade en 3D — steering behaviors de Craig Reynolds', x, y + 66);
  g.textStyle(NORMAL);
  g.textSize(15);
  let lignes = [
    'Tu pilotes un avion de chasse et tu POURSUIS les fugitifs rouges : verrouille-les dans ton viseur,',
    'tes missiles les poursuivent (pursue). Eux FUIENT (flee / evade), se cachent derrière les montagnes (hide),',
    'volent en patrouille (flocking) et lâchent des leurres. À chaque niveau : plus de fugitifs, plus intelligents.',
    'À partir du niveau 3, des escorteurs noirs te poursuivent et te tirent dessus : vire serré pour esquiver.',
    '',
    '← → : virer · ↑ ↓ : monter / descendre · Maj : postcombustion · Espace : tirer un missile',
    'C : vue cockpit / poursuite · P : pause · D : debug · N : niveau suivant (démo)',
  ];
  lignes.forEach((l, i) => g.text(l, x, y + 120 + i * 26));
  g.textStyle(BOLD);
  g.textSize(22);
  g.fill(120, 255, 160);
  g.text(floor(frameCount / 30) % 2 === 0 ? 'Entrée ou clic pour décoller' : '', x, y + 120 + lignes.length * 26 + 24);
  g.textStyle(NORMAL);
  g.textSize(14);
  g.fill(200);
  g.text('Meilleur score : ' + meilleurScore, x, y + 120 + lignes.length * 26 + 64);
  g.pop();
}

// --- clavier, souris, fenêtre ---

function keyPressed() {
  if (keyCode === ENTER && (etat === 'menu' || etat === 'perdu')) {
    nouvellePartie();
  } else if (key === ' ' && etat === 'jeu' && cibleVerrouillee !== null && joueur.recharge === 0) {
    missiles.push(new Missile(joueur, cibleVerrouillee, true));
    joueur.recharge = 70;
  } else if (key === 'c' || key === 'C') {
    vue = vue === 'poursuite' ? 'cockpit' : 'poursuite';
  } else if (key === 'p' || key === 'P') {
    enPause = !enPause;
  } else if (key === 'd' || key === 'D') {
    Vehicle.debug = !Vehicle.debug;
  } else if ((key === 'n' || key === 'N') && etat === 'jeu') {
    fugitifs = [];
  } else if ((key === 'm' || key === 'M') && etat !== 'menu') {
    etat = 'menu';
    construireNiveau(1);
  }
  if ([LEFT_ARROW, RIGHT_ARROW, UP_ARROW, DOWN_ARROW].includes(keyCode) || key === ' ') {
    return false;
  }
}

function mousePressed() {
  if (etat === 'menu' || etat === 'perdu') {
    nouvellePartie();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  creerHud();
}

function lireMeilleurScore() {
  try {
    return parseInt(localStorage.getItem('chasseAerienne.meilleur') || '0', 10);
  } catch (e) {
    return 0;
  }
}

function enregistrerMeilleurScore() {
  meilleurScore = max(meilleurScore, score);
  try {
    localStorage.setItem('chasseAerienne.meilleur', String(meilleurScore));
  } catch (e) {
    // stockage indisponible
  }
}
