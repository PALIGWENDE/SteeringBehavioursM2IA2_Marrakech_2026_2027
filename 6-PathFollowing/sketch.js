let ships = [];
let obstacles = [];
let path;
let imageFusee;
let debugCheckbox;
let waypointSaisi = null;

function preload() {
  // on charge une image de fusée pour les vaisseaux
  imageFusee = loadImage('./assets/vehicule.png');
}

function setup() {
  let canvas = createCanvas(windowWidth, windowHeight);
  describe('Des fusées suivent un circuit fermé dont on peut déplacer les points bleus à la souris.');

  // clic sur le canvas : saisir un point du chemin, sinon ajouter un obstacle
  canvas.mousePressed(clicSurCanvas);

  creerChemin();

  let nbShips = 12;
  for (let i = 0; i < nbShips; i++) {
    ships.push(new Ship(random(width), random(height), imageFusee));
  }

  creerInterface();
}

// circuit fermé : des points répartis sur une ellipse, un peu décalés au hasard
function creerChemin() {
  path = new Path(30);
  let nbPoints = 10;
  let centreX = width * 0.55;
  let centreY = height * 0.55;
  for (let i = 0; i < nbPoints; i++) {
    let angle = map(i, 0, nbPoints, 0, TWO_PI);
    let rayonX = width * 0.33 + random(-40, 40);
    let rayonY = height * 0.3 + random(-40, 40);
    path.ajouterPoint(centreX + cos(angle) * rayonX, centreY + sin(angle) * rayonY);
  }
}

function clicSurCanvas() {
  waypointSaisi = path.waypointSous(mouseX, mouseY);
  if (waypointSaisi) {
    waypointSaisi.saisir();
  } else {
    obstacles.push(new Obstacle(mouseX, mouseY, random(20, 40)));
  }
}

function mouseReleased() {
  if (waypointSaisi) {
    waypointSaisi.lacher();
    waypointSaisi = null;
  }
}

function creerInterface() {
  creerSlider('Vitesse Max:', 1, 12, 4, 0.5, 10, 10, (valeur) => {
    ships.forEach((ship) => {
      ship.maxSpeed = valeur;
    });
  });
  creerSlider('Force Max:', 0.05, 1, 0.25, 0.05, 10, 40, (valeur) => {
    ships.forEach((ship) => {
      ship.maxForce = valeur;
    });
  });
  creerSlider('Poids chemin:', 0, 5, 1, 0.5, 10, 70, (valeur) => {
    ships.forEach((ship) => {
      ship.poidsChemin = valeur;
    });
  });
  creerSlider('Poids séparation:', 0, 5, 1.5, 0.5, 10, 100, (valeur) => {
    ships.forEach((ship) => {
      ship.poidsSeparation = valeur;
    });
  });
  creerSlider('Largeur chemin:', 5, 100, 30, 5, 10, 130, (valeur) => {
    path.rayon = valeur;
  });

  // Checkbox pour activer/désactiver le mode debug
  debugCheckbox = createCheckbox('Mode Debug (touche d)', false);
  debugCheckbox.position(10, 160);
  debugCheckbox.style('color', 'white');
  debugCheckbox.style('font-size', '20px');
  debugCheckbox.changed(() => {
    Vehicle.debug = debugCheckbox.checked();
  });
}

// slider générique (inspiré de 4-Wander) : appelle surChangement(valeur)
function creerSlider(labelText, min, max, initialValue, step, posX, posY, surChangement) {
  let slider = createSlider(min, max, initialValue, step);
  slider.position(posX + 180, posY);
  slider.size(180);

  let label = createDiv(labelText);
  label.position(posX, posY - 3);
  label.style('color', 'white');
  label.style('font-size', '20px');

  let valueDisplay = createDiv(slider.value());
  valueDisplay.position(posX + 380, posY - 3);
  valueDisplay.style('color', 'white');
  valueDisplay.style('font-size', '20px');

  slider.input(() => {
    valueDisplay.html(slider.value());
    surChangement(slider.value());
  });
}

// appelée 60 fois par seconde
function draw() {
  background(0);

  path.update(createVector(mouseX, mouseY));
  path.show();

  obstacles.forEach((obstacle) => {
    obstacle.applyBehaviors();
    obstacle.update();
    obstacle.show();
  });

  ships.forEach((ship) => {
    ship.applyBehaviors(path, obstacles, ships);
    ship.update();
    ship.edges();
    ship.show();
  });

  afficherAide();
}

function afficherAide() {
  push();
  fill(255, 255, 255, 180);
  noStroke();
  textSize(14);
  text('Glisser un point bleu : déformer le chemin   |   Clic ailleurs : obstacle   |   d : debug   |   '
    + 'v : ajouter un vaisseau   |   c : supprimer les obstacles', 10, height - 12);
  pop();
}

function keyPressed() {
  if (key === 'd') {
    Vehicle.debug = !Vehicle.debug;
    debugCheckbox.checked(Vehicle.debug);
  } else if (key === 'v') {
    ships.push(new Ship(mouseX, mouseY, imageFusee));
  } else if (key === 'c') {
    obstacles = [];
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
