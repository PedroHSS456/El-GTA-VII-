// Primeira pessoa: andar, correr, agachar, pular. Sem corpo, só a câmera.
const R = 0.32, STEP = 0.45, GRAVITY = 18, JUMP = 7.2;

export class Player {
  constructor() { this.x = 0; this.y = 0; this.z = 0; this.vy = 0; this.yaw = 0; this.pitch = 0; this.eye = 1.6; this.ground = true; this.walked = 0; }

  look(dx, dy) {
    this.yaw -= dx;
    this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - dy));
  }

  overlaps(box, x, z) { return box[0] < x + R && box[3] > x - R && box[2] < z + R && box[5] > z - R; }

  tryMove(boxes, x, z) {
    let y = this.y;
    for (const b of boxes) {
      if (!this.overlaps(b, x, z) || b[4] <= y + 0.01 || b[1] >= y + this.eye + 0.1) continue;
      if (this.ground && b[4] - this.y <= STEP) y = Math.max(y, b[4]); else return false;
    }
    this.x = x; this.z = z; this.y = y;
    return true;
  }

  update(dt, world, input, events) {
    const crouch = input.crouch;
    this.eye += ((crouch ? 1.0 : 1.6) - this.eye) * Math.min(1, dt * 12);
    let mx = input.moveX, mz = input.moveY;
    const len = Math.hypot(mx, mz);
    if (len > 1) { mx /= len; mz /= len; }
    const speed = crouch ? 2 : input.run ? 7.5 : 4.2;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const dx = (mx * cos - mz * sin) * speed * dt, dz = (-mx * sin - mz * cos) * speed * dt;
    const boxes = world.near(this.x, this.z);
    const px = this.x, pz = this.z;
    if (dx) this.tryMove(boxes, this.x + dx, this.z);
    if (dz) this.tryMove(boxes, this.x, this.z + dz);

    if (input.jumpPressed && this.ground) { this.vy = JUMP; this.ground = false; events.jump(); }
    this.vy -= GRAVITY * dt;
    let ny = this.y + this.vy * dt, floor = 0;
    for (const b of boxes) {
      if (!this.overlaps(b, this.x, this.z)) continue;
      if (b[4] <= this.y + 0.02) floor = Math.max(floor, b[4]);
      else if (this.vy > 0 && b[1] >= this.y + this.eye && ny + this.eye + 0.1 > b[1]) { this.vy = 0; ny = this.y; }
    }
    if (ny <= floor) {
      if (!this.ground && this.vy < -4) events.land();
      this.y = floor; this.vy = 0; this.ground = true;
    } else { this.y = ny; this.ground = false; }

    if (this.ground) {
      this.walked += Math.hypot(this.x - px, this.z - pz);
      const stride = input.run ? 2.1 : 1.6;
      if (this.walked > stride) { this.walked = 0; events.step(crouch ? 0.4 : 1); }
    }
  }

  apply(camera) {
    camera.position.set(this.x, this.y + this.eye, this.z);
    camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }
}
