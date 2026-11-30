// 9-SourisChats : des groupes de souris (flocking de Reynolds : séparation,
// alignement, cohésion) fuient (evade) des chats qui les chassent (pursuit).
let souris = [];
let chats = [];
let sol;
let panneau;
let debugCheckbox;

// réglages
let nbGroupes = 3;
let sourisParGroupe = 12;
let nbChats = 2;
let naissances = true;
let prochaineNaissance = 0;
let nbMangees = 0;
let reglages = {
  rayon: 70,
  angle: 270,
  poidsSeparation: 1.5,
  poidsAlignement: 1,
  poidsCohesion: 1,
  poidsFuite: 3,
  poidsWander: 0.3,
  distancePanique: 110,
  distanceSeparation: 20,
};
let curseurAngle;

let couleursGroupes = ['#3a86ff', '#ff006e', '#ffbe0b', '#06d6a0', '#8338ec', '#fb5607'];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  describe('Des groupes de souris se déplacent ensemble et fuient des chats qui les chassent.');
  creerSol();
  recommencer();
  creerPanneau();
}

// ---------------------------------------------------------------------------
// Population
// ---------------------------------------------------------------------------
function recommencer() {
  souris = [];
  for (let g = 0; g < nbGroupes; g++) {
    // chaque groupe démarre regroupé autour d'un point au hasard
    let centre = createVector(random(150, width - 450), random(150, height - 150));
    for (let i = 0; i < sourisParGroupe; i++) {
      souris.push(new Souris(centre.x + random(-40, 40), centre.y + random(-40, 40), g, couleursGroupes[g]));
    }
  }
  chats = [];
  for (let i = 0; i < nbChats; i++) {
    chats.push(new Chat(random(width * 0.2, width * 0.7), random(height * 0.2, height * 0.8)));
  }
  nbMangees = 0;
  prochaineNaissance = millis() + 3000;
}

// toutes les 3 s, une souris naît près d'une souris du groupe le moins nombreux
function gererNaissances() {
  if (!naissances || millis() < prochaineNaissance) {
    return;
  }
  prochaineNaissance = millis() + 3000;
  if (souris.length >= nbGroupes * sourisParGroupe) {
    return;
  }
  let effectifs = [];
  for (let g = 0; g < nbGroupes; g++) {
    effectifs.push(souris.filter((s) => s.groupe === g).length);
  }
  let groupe = effectifs.indexOf(min(effectifs));
  let parents = souris.filter((s) => s.groupe === groupe);
  let lieu = parents.length > 0 ? random(parents).pos : createVector(random(100, width - 450), random(100, height - 100));
  souris.push(new Souris(lieu.x + random(-15, 15), lieu.y + random(-15, 15), groupe, couleursGroupes[groupe]));
}

// ---------------------------------------------------------------------------
// Panneau
// ---------------------------------------------------------------------------
function creerPanneau() {
  panneau = new PanneauReglages('Réglages (cliquer pour replier)');

  panneau.ajouterGroupe('Population');
  panneau.ajouterCurseur('Groupes de souris', 1, 6, nbGroupes, 1, (valeur) => {
    nbGroupes = valeur;
    recommencer();
  });
  panneau.ajouterCurseur('Souris par groupe', 3, 30, sourisParGroupe, 1, (valeur) => {
    sourisParGroupe = valeur;
    recommencer();
  });
  panneau.ajouterCurseur('Chats', 0, 6, nbChats, 1, (valeur) => {
    nbChats = valeur;
    recommencer();
  });
  panneau.ajouterCaseACocher('Naissances (une souris / 3 s)', naissances, (coche) => {
    naissances = coche;
  });
  panneau.ajouterBouton('Recommencer (R)', () => recommencer());

  panneau.ajouterGroupe('Groupe de souris (Reynolds)');
  panneau.ajouterMenuDeroulant('Voisinage', [
    ['arc', 'Arc de cercle (angle de vue)'],
    ['cercle', 'Cercle (360°)'],
  ], 'arc', (valeur) => {
    reglages.angle = valeur === 'cercle' ? 360 : curseurAngle.value();
  });
  panneau.ajouterCurseur('Rayon du voisinage', 20, 200, reglages.rayon, 5, (valeur) => {
    reglages.rayon = valeur;
  });
  curseurAngle = panneau.ajouterCurseur('Angle de vue (°)', 30, 360, reglages.angle, 5, (valeur) => {
    reglages.angle = valeur;
  });
  panneau.ajouterCurseur('Poids séparation', 0, 4, reglages.poidsSeparation, 0.1, (valeur) => {
    reglages.poidsSeparation = valeur;
  });
  panneau.ajouterCurseur('Poids alignement', 0, 4, reglages.poidsAlignement, 0.1, (valeur) => {
    reglages.poidsAlignement = valeur;
  });
  panneau.ajouterCurseur('Poids cohésion', 0, 4, reglages.poidsCohesion, 0.1, (valeur) => {
    reglages.poidsCohesion = valeur;
  });

  panneau.ajouterGroupe('Fuite et chasse');
  panneau.ajouterCurseur('Poids fuite (evade)', 0, 6, reglages.poidsFuite, 0.1, (valeur) => {
    reglages.poidsFuite = valeur;
  });
  panneau.ajouterCurseur('Distance de panique', 30, 250, reglages.distancePanique, 5, (valeur) => {
    reglages.distancePanique = valeur;
  });
  panneau.ajouterCurseur('Vitesse de chasse des chats', 1, 8, 4.6, 0.1, (valeur) => {
    chats.forEach((chat) => {
      chat.vitesseChasse = valeur;
    });
  });

  panneau.ajouterGroupe('Affichage');
  debugCheckbox = panneau.ajouterCaseACocher('Mode debug (touche D)', Vehicle.debug, (coche) => {
    Vehicle.debug = coche;
  });
  panneau.ajouterCaseACocher('Design', Vehicle.design, (coche) => {
    Vehicle.design = coche;
    document.body.classList.toggle('sans-design', !coche);
  });
}

// ---------------------------------------------------------------------------
// Boucle
// ---------------------------------------------------------------------------
function draw() {
  if (Vehicle.design) {
    image(sol, 0, 0);
  } else {
    background(30);
  }

  gererNaissances();

  // forces calculées pour tout le monde, puis déplacements (tout le monde voit la même image)
  souris.forEach((s) => s.applyBehaviors(souris, chats, reglages));
  chats.forEach((chat) => {
    let mangee = chat.applyBehaviors(souris, chats);
    if (mangee !== null) {
      nbMangees += 1;
    }
  });
  souris = souris.filter((s) => !s.mort);

  souris.forEach((s) => {
    s.update();
    s.contraindreDansEcran();
  });
  chats.forEach((chat) => {
    chat.update();
    chat.contraindreDansEcran();
  });

  if (Vehicle.debug) {
    souris.forEach((s) => {
      let couleur = color(s.couleur);
      couleur.setAlpha(16);
      s.dessinerVoisinage(reglages.rayon, reglages.angle, couleur);
    });
  }
  souris.forEach((s) => s.show());
  chats.forEach((chat) => chat.show());

  afficherInfos();
}

// ---------------------------------------------------------------------------
// Affichage
// ---------------------------------------------------------------------------

// sol de la pièce (carrelage), dessiné une seule fois
function creerSol() {
  sol = createGraphics(width, height);
  sol.pixelDensity(1);
  sol.background(52, 40, 34);
  let cote = 60;
  sol.noStroke();
  for (let x = 0; x < width; x += cote) {
    for (let y = 0; y < height; y += cote) {
      let pair = (x / cote + y / cote) % 2 === 0;
      sol.fill(pair ? color(70, 54, 44) : color(60, 46, 38));
      sol.rect(x, y, cote, cote);
    }
  }
}

function afficherInfos() {
  let x = 16;
  let y = 16;
  let largeur = 290;
  let hauteur = 70 + nbGroupes * 20;
  push();
  noStroke();
  fill(10, 10, 20, 200);
  rect(x, y, largeur, hauteur, 12);
  if (Vehicle.design) {
    textFont('Orbitron');
  }
  fill(255, 200, 90);
  textSize(14);
  text('SOURIS  ·  CHATS', x + 14, y + 24);
  textFont('Inter');
  textSize(12);
  fill(210);
  text(`Mangées : ${nbMangees}   ·   chats : ${chats.length}   ·   D : debug   ·   R`, x + 14, y + 44);
  for (let g = 0; g < nbGroupes; g++) {
    let ly = y + 66 + g * 20;
    let membres = souris.filter((s) => s.groupe === g);
    let apeures = membres.filter((s) => s.peur).length;
    fill(couleursGroupes[g]);
    circle(x + 22, ly - 4, 10);
    fill(255);
    textSize(13);
    text(`Groupe ${g + 1} : ${membres.length} souris${apeures > 0 ? `  (${apeures} en fuite)` : ''}`, x + 34, ly);
  }
  pop();
}

// ---------------------------------------------------------------------------
// Clavier, fenêtre
// ---------------------------------------------------------------------------
function keyPressed() {
  if (key === 'd' || key === 'D') {
    Vehicle.debug = !Vehicle.debug;
    debugCheckbox.checked(Vehicle.debug);
  }
  if (key === 'r' || key === 'R') {
    recommencer();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  creerSol();
}
