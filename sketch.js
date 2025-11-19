let mic;
let circles = [];
const circleRadius = 40;
const maxCircles = 10;

function setup() {
  createCanvas(400, 400);
  noStroke();

  mic = new p5.AudioIn();
  mic.start();

  // create initial 3 circles
  for (let i = 0; i < 3; i++) {
    addCircle(random(circleRadius, width - circleRadius), random(circleRadius, height - circleRadius));
  }
}

// function to add a new circle
function addCircle(x, y) {
  if (circles.length >= maxCircles) return;

  let vx = random(1, 3) * (random() < 0.5 ? 1 : -1);
  let vy = random(1, 3) * (random() < 0.5 ? 1 : -1);

  let c = {
    x: x,
    y: y,
    vx: vx,
    vy: vy,
    color: [random(100, 200), random(50, 150), random(100, 200)],
    recorder: new p5.SoundRecorder(),
    soundFile: new p5.SoundFile(),
    amp: new p5.Amplitude(),
    state: 0,
    recordStartFrame: 0,
    recordDuration: 0,
    waves: []
  };

  c.recorder.setInput(mic);
  circles.push(c);
}

function draw() {
  background(220);

  // update positions
  for (let c of circles) {
    c.x += c.vx;
    c.y += c.vy;

    if (c.x < circleRadius || c.x > width - circleRadius) c.vx *= -1;
    if (c.y < circleRadius || c.y > height - circleRadius) c.vy *= -1;
  }

  // collisions
  for (let i = 0; i < circles.length; i++) {
    for (let j = i + 1; j < circles.length; j++) {
      let c1 = circles[i];
      let c2 = circles[j];
      let d = dist(c1.x, c1.y, c2.x, c2.y);
      if (d < circleRadius * 2) {
        // swap velocities
        let tempVx = c1.vx;
        let tempVy = c1.vy;
        c1.vx = c2.vx;
        c1.vy = c2.vy;
        c2.vx = tempVx;
        c2.vy = tempVy;

        // play recorded sounds on collision
        if (c1.state === 2 && !c1.soundFile.isPlaying()) c1.soundFile.play();
        if (c2.state === 2 && !c2.soundFile.isPlaying()) c2.soundFile.play();
      }
    }
  }

  // draw circles and waves
  for (let c of circles) {
    fill(c.color);
    ellipse(c.x, c.y, circleRadius * 2);

    // waves while playing
    if (c.state === 2 && c.soundFile.isPlaying()) {
      let vol = c.amp.getLevel();
      let waveSize = map(vol, 0, 0.3, 0, 100);
      c.waves.push(0);

      for (let i = c.waves.length - 1; i >= 0; i--) {
        c.waves[i] += 2 + waveSize;
        stroke(c.color[0], c.color[1], c.color[2], map(vol, 0, 0.3, 50, 200));
        noFill();
        ellipse(c.x, c.y, circleRadius * 2 + c.waves[i] * 2);
        if (c.waves[i] > 150) c.waves.splice(i, 1);
      }
      noStroke();
    }

    // text
    fill(0);
    textAlign(CENTER, CENTER);
    textSize(12);

    if (c.state === 0) {
      text("Click to record", c.x, c.y + circleRadius + 15);
    } else if (c.state === 1) {
      text("Recording...", c.x, c.y + circleRadius + 15);
      let elapsed = Math.ceil((frameCount - c.recordStartFrame) / frameRate());
      text(elapsed + "s", c.x, c.y);
    } else if (c.state === 2) {
      text("Click to play", c.x, c.y + circleRadius + 15);
      if (c.soundFile.isPlaying()) {
        let elapsed = c.soundFile.currentTime();
        let remaining = Math.max(0, Math.ceil(c.recordDuration - elapsed));
        text(remaining + "s", c.x, c.y);
      } else {
        text(c.recordDuration + "s", c.x, c.y);
      }
    }
  }
}

// click to record/play existing circles
function mousePressed() {
  userStartAudio(); // unlock audio context
  for (let c of circles) {
    let d = dist(mouseX, mouseY, c.x, c.y);
    if (d < circleRadius) {
      if (c.state === 0) {
        c.recorder.record(c.soundFile);
        c.recordStartFrame = frameCount;
        c.state = 1;
      } else if (c.state === 1) {
        c.recorder.stop();
        c.recordDuration = Math.ceil((frameCount - c.recordStartFrame) / frameRate());
        c.state = 2;
        c.amp.setInput(c.soundFile);
      } else if (c.state === 2) {
        if (!c.soundFile.isPlaying()) c.soundFile.play();
      }
      return; // prevent adding a new circle when clicking an existing one
    }
  }
}

// key press to add a new circle at a random location
function keyPressed() {
  addCircle(random(circleRadius, width - circleRadius), random(circleRadius, height - circleRadius));
}
