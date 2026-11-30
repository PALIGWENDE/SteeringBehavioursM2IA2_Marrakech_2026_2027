let ships = [];
let obstacles = [];
let target;
let imageFusee;
let debugCheckbox;
let mobileCheckbox;

function preload() {
  // on charge une image de fusée pour les vaisseaux
  imageFusee = loadImage('./assets/vehicule.png');
}

function setup() {
  let canvas = createCanvas(windowWidth, windowHeight);
  describe('Des fusées suivent une cible rose (la souris) en évitant des obstacles verts.');

  // un clic sur le canvas (pas sur les sliders) ajoute un obstacle
  canvas.mousePressed(ajouterObstacleSouris);

  target = new Target(width / 2, height / 2);

  let nbShips = 10;
  for (let i = 0; i < nbShips; i++) {
    ships.push(new Ship(random(width * 0.1), random(height), imageFusee));
  }

  creerObstaclesInitiaux(6);
  creerInterface();
}

function creerObstaclesInitiaux(nombre) {
  for (let i = 0; i < nombre; i++) {
    // on évite la zone des sliders en haut à gauche
    let x = random(width * 0.4, width * 0.9);
    let y = random(height * 0.15, height * 0.85);
    obstacles.push(new Obstacle(x, y, random(30, 70)));
  }
}

function ajouterObstacleSouris() {
  let obstacle = new Obstacle(mouseX, mouseY, random(30, 70));
  obstacle.rendreMobile(mobileCheckbox.checked());
  obstacles.push(obstacle);
}

function creerInterface() {
  creerSliderPourProprieteVehicules('Vitesse Max:', 'maxSpeed', 1, 15, 5, 1, 10, 10);
  creerSliderPourProprieteVehicules('Force Max:', 'maxForce', 0.05, 1, 0.25, 0.05, 10, 40);
  creerSliderPourProprieteVehicules('Poids évitement:', 'poidsEvitement', 0, 10, 3, 0.5, 10, 70);
  creerSliderPourProprieteVehicules('Poids séparation:', 'poidsSeparation', 0, 5, 1.5, 0.5, 10, 100);
  creerSliderPourProprieteVehicules('Anticipation:', 'distanceAnticipation', 20, 300, 100, 10, 10, 130);

  // Checkbox pour activer/désactiver le mode debug
  debugCheckbox = createCheckbox('Mode Debug (touche d)', false);
  debugCheckbox.position(10, 160);
  debugCheckbox.style('color', 'white');
  debugCheckbox.style('font-size', '20px');
  debugCheckbox.changed(() => {
    Vehicle.debug = debugCheckbox.checked();
  });

  // Checkbox pour rendre les obstacles mobiles (ce sont des Vehicle !)
  mobileCheckbox = createCheckbox('Obstacles mobiles (touche o)', false);
  mobileCheckbox.position(10, 190);
  mobileCheckbox.style('color', 'white');
  mobileCheckbox.style('font-size', '20px');
  mobileCheckbox.changed(() => {
    rendreObstaclesMobiles(mobileCheckbox.checked());
  });
}

// repris de 4-Wander : un slider qui modifie une propriété de tous les vaisseaux
function creerSliderPourProprieteVehicules(labelText, propertyName,
  min, max, initialValue, step, posX, posY) {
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
    ships.forEach((ship) => {
      ship[propertyName] = slider.value();
    });
  });
}

function rendreObstaclesMobiles(mobile) {
  obstacles.forEach((obstacle) => {
    obstacle.rendreMobile(mobile);
  });
}

// appelée 60 fois par seconde
function draw() {
  background(0);

  // la cible arrive vers la souris
  target.applyBehaviors(createVector(mouseX, mouseY));
  target.update();
  target.show();

  obstacles.forEach((obstacle) => {
    obstacle.applyBehaviors();
    obstacle.update();
    obstacle.show();
  });

  ships.forEach((ship) => {
    ship.applyBehaviors(target, obstacles, ships);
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
  text('Clic : ajouter un obstacle   |   d : debug   |   o : obstacles mobiles   |   c : supprimer les obstacles',
    10, height - 12);
  pop();
}

function keyPressed() {
  if (key === 'd') {
    Vehicle.debug = !Vehicle.debug;
    debugCheckbox.checked(Vehicle.debug);
  } else if (key === 'o') {
    mobileCheckbox.checked(!mobileCheckbox.checked());
    rendreObstaclesMobiles(mobileCheckbox.checked());
  } else if (key === 'c') {
    obstacles = [];
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
