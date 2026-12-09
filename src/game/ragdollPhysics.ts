import * as THREE from 'three';

export interface ArticulatedRig {
  pelvis: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  leftAnkle: THREE.Group;
  leftToe: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  rightAnkle: THREE.Group;
  rightToe: THREE.Group;
  leftClavicle: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  leftWrist: THREE.Group;
  rightClavicle: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  rightWrist: THREE.Group;
  baseHipY: number;
  thighLen: number;
  shinLen: number;
  shoeHeight: number;
  legSpacing: number;
}

export interface CharacterRagdollState {
  active: boolean;
  // Root tumble orientation & spin velocities (radians, rad/s)
  rotX: number;
  rotY: number;
  rotZ: number;
  angVx: number;
  angVy: number;
  angVz: number;

  // Crash-test dummy elastic stretch/squash under impact & centrifugal whip
  stretch: number;
  stretchVel: number;

  // Multi-joint angles (radians)
  spineX: number;
  spineY: number;
  spineZ: number;
  chestX: number;
  chestY: number;
  chestZ: number;
  headX: number;
  headY: number;
  headZ: number;
  hipLX: number;
  hipLZ: number;
  hipRX: number;
  hipRZ: number;
  kneeL: number;
  kneeR: number;
  ankleL: number;
  ankleR: number;
  toeL: number;
  toeR: number;
  clavLZ: number;
  clavLY: number;
  clavRZ: number;
  clavRY: number;
  armLX: number;
  armLZ: number;
  armRX: number;
  armRZ: number;
  elbowL: number;
  elbowR: number;
  wristLX: number;
  wristLZ: number;
  wristRX: number;
  wristRZ: number;

  // Joint angular velocities (rad/s)
  vSpineX: number;
  vSpineY: number;
  vSpineZ: number;
  vChestX: number;
  vChestY: number;
  vChestZ: number;
  vHeadX: number;
  vHeadY: number;
  vHeadZ: number;
  vHipLX: number;
  vHipLZ: number;
  vHipRX: number;
  vHipRZ: number;
  vKneeL: number;
  vKneeR: number;
  vArmLX: number;
  vArmLZ: number;
  vArmRX: number;
  vArmRZ: number;
  vElbowL: number;
  vElbowR: number;
  vWristLX: number;
  vWristRX: number;

  // Relaxed resting offsets so every fallen dummy lands uniquely
  restBias: number;
  bounceCount: number;
  settledTimer: number;
}

const clampJoint = (
  val: number,
  vel: number,
  min: number,
  max: number,
  restitution = 0.34
): [number, number] => {
  if (val < min) {
    return [min, vel < 0 ? -vel * restitution : vel];
  }
  if (val > max) {
    return [max, vel > 0 ? -vel * restitution : vel];
  }
  return [val, vel];
};

const stepSingleJoint = (
  angle: number,
  vel: number,
  target: number,
  stiffness: number,
  damping: number,
  impulseTorque: number,
  min: number,
  max: number,
  dt: number
): [number, number] => {
  const springAccel = (target - angle) * stiffness - vel * damping + impulseTorque;
  let nextVel = Math.max(-28, Math.min(28, vel + springAccel * dt));
  let nextAngle = angle + nextVel * dt;
  [nextAngle, nextVel] = clampJoint(nextAngle, nextVel, min, max, 0.36);
  return [nextAngle, nextVel];
};

export function createRagdollState(
  vx: number,
  vy: number,
  vz: number,
  facingYaw: number,
  impactSpeedMs: number
): CharacterRagdollState {
  const speedMag = Math.max(2.5, Math.hypot(vx, vy, vz), impactSpeedMs);
  const sideSign = Math.random() > 0.5 ? 1 : -1;
  const spinScale = Math.min(13, 3.2 + speedMag * 0.48);

  // Project horizontal velocity into character local forward/right to get realistic pitch/roll direction
  const fwdX = Math.sin(facingYaw);
  const fwdZ = Math.cos(facingYaw);
  const rightX = Math.cos(facingYaw);
  const rightZ = -Math.sin(facingYaw);
  const localFwd = vx * fwdX + vz * fwdZ;
  const localRight = vx * rightX + vz * rightZ;

  const pitchSign = Math.abs(localFwd) > 0.8 ? Math.sign(localFwd) : 1;
  const rollSign = Math.abs(localRight) > 0.8 ? -Math.sign(localRight) : sideSign;

  return {
    active: true,
    rotX: 0.15 * pitchSign,
    rotY: facingYaw,
    rotZ: 0.12 * rollSign,
    angVx: pitchSign * spinScale * (0.75 + Math.random() * 0.55),
    angVy: sideSign * spinScale * (0.45 + Math.random() * 0.7),
    angVz: rollSign * spinScale * (0.45 + Math.random() * 0.6),

    stretch: Math.min(0.08, speedMag * 0.004),
    stretchVel: 0.45,

    spineX: 0.12,
    spineY: sideSign * 0.1,
    spineZ: rollSign * 0.08,
    chestX: 0.14,
    chestY: sideSign * 0.12,
    chestZ: rollSign * 0.09,
    headX: -0.25,
    headY: -sideSign * 0.2,
    headZ: 0.1,
    hipLX: -0.38,
    hipLZ: -0.18,
    hipRX: 0.25,
    hipRZ: 0.18,
    kneeL: 0.85,
    kneeR: 0.45,
    ankleL: 0.22,
    ankleR: -0.15,
    toeL: 0.12,
    toeR: -0.1,
    clavLZ: -0.14,
    clavLY: 0.08,
    clavRZ: 0.14,
    clavRY: -0.08,
    armLX: -1.15,
    armLZ: -0.65,
    armRX: -0.65,
    armRZ: 0.75,
    elbowL: -0.85,
    elbowR: -0.55,
    wristLX: -0.25,
    wristLZ: 0.12,
    wristRX: 0.2,
    wristRZ: -0.12,

    vSpineX: (Math.random() - 0.5) * 12,
    vSpineY: (Math.random() - 0.5) * 10,
    vSpineZ: (Math.random() - 0.5) * 8,
    vChestX: (Math.random() - 0.5) * 14,
    vChestY: (Math.random() - 0.5) * 12,
    vChestZ: (Math.random() - 0.5) * 9,
    vHeadX: (Math.random() - 0.5) * 18,
    vHeadY: (Math.random() - 0.5) * 16,
    vHeadZ: (Math.random() - 0.5) * 12,
    vHipLX: -6 - Math.random() * 10,
    vHipLZ: -3 - Math.random() * 5,
    vHipRX: 4 + Math.random() * 10,
    vHipRZ: 3 + Math.random() * 5,
    vKneeL: 6 + Math.random() * 12,
    vKneeR: 4 + Math.random() * 12,
    vArmLX: -8 - Math.random() * 12,
    vArmLZ: -6 - Math.random() * 8,
    vArmRX: -6 - Math.random() * 12,
    vArmRZ: 6 + Math.random() * 8,
    vElbowL: -8 - Math.random() * 10,
    vElbowR: -6 - Math.random() * 10,
    vWristLX: (Math.random() - 0.5) * 14,
    vWristRX: (Math.random() - 0.5) * 14,

    restBias: (Math.random() - 0.5) * 2,
    bounceCount: 0,
    settledTimer: 0
  };
}

export function injectRagdollShock(
  s: CharacterRagdollState,
  shockIntensity: number,
  lateralDir = 0
) {
  const k = Math.min(2.6, Math.max(0.3, shockIntensity));
  const sign = lateralDir !== 0 ? Math.sign(lateralDir) : Math.random() > 0.5 ? 1 : -1;

  s.stretch = Math.max(-0.08, s.stretch - 0.06 * k);
  s.stretchVel = 0.85 * k;

  s.angVx += (Math.random() - 0.5) * 9 * k;
  s.angVy += sign * (3.5 + Math.random() * 6.5) * k;
  s.angVz += (Math.random() - 0.5) * 8 * k;

  s.vSpineX += (Math.random() - 0.35) * 12 * k;
  s.vSpineY += (Math.random() - 0.5) * 10 * k;
  s.vSpineZ += (Math.random() - 0.5) * 9 * k;
  s.vChestX += (Math.random() - 0.35) * 14 * k;
  s.vChestY += (Math.random() - 0.5) * 12 * k;
  s.vChestZ += (Math.random() - 0.5) * 10 * k;
  s.vHeadX += (Math.random() - 0.5) * 22 * k;
  s.vHeadY += (Math.random() - 0.5) * 18 * k;
  s.vHeadZ += (Math.random() - 0.5) * 14 * k;

  s.vHipLX += (Math.random() - 0.5) * 16 * k;
  s.vHipLZ += -Math.random() * 7 * k;
  s.vHipRX += (Math.random() - 0.5) * 16 * k;
  s.vHipRZ += Math.random() * 7 * k;
  s.vKneeL += (Math.random() - 0.25) * 18 * k;
  s.vKneeR += (Math.random() - 0.25) * 18 * k;

  s.vArmLX += (Math.random() - 0.5) * 20 * k;
  s.vArmLZ += -Math.random() * 10 * k;
  s.vArmRX += (Math.random() - 0.5) * 20 * k;
  s.vArmRZ += Math.random() * 10 * k;
  s.vElbowL += (Math.random() - 0.5) * 18 * k;
  s.vElbowR += (Math.random() - 0.5) * 18 * k;
  s.vWristLX += (Math.random() - 0.5) * 22 * k;
  s.vWristRX += (Math.random() - 0.5) * 22 * k;
  s.bounceCount += 1;
}

export function stepCharacterRagdoll(
  s: CharacterRagdollState,
  vx: number,
  vy: number,
  vz: number,
  isAirborne: boolean,
  dt: number,
  onSlope = false
) {
  const safeDt = Math.min(0.05, Math.max(0.001, dt));
  const horizSpeed = Math.hypot(vx, vz);
  const spinMag = Math.hypot(s.angVx, s.angVy, s.angVz);

  // 1. Elastic stretch/squash under centrifugal whip vs ground settling
  const centrifugalStretch = isAirborne
    ? Math.min(0.075, spinMag * 0.005)
    : Math.min(0.035, horizSpeed * 0.002);
  const stretchForce = (centrifugalStretch - s.stretch) * 65 - s.stretchVel * 8.5;
  s.stretchVel += stretchForce * safeDt;
  s.stretch = Math.max(-0.07, Math.min(0.085, s.stretch + s.stretchVel * safeDt));

  // 2. Root body tumble orientation & pavement/slope roll friction
  if (!isAirborne) {
    const rollSpeedTarget = onSlope
      ? Math.min(11.5, Math.max(2.2, horizSpeed * 0.85))
      : Math.min(9.5, horizSpeed * 0.72);
    const fwdSign = Math.cos(s.rotY) * vz + Math.sin(s.rotY) * vx >= 0 ? 1 : -1;
    const rollThreshold = onSlope ? 0.45 : 1.2;

    if (horizSpeed > rollThreshold) {
      s.angVx += (fwdSign * rollSpeedTarget - s.angVx) * Math.min(1, safeDt * (onSlope ? 4.4 : 3.8));
      s.angVy *= Math.pow(onSlope ? 0.42 : 0.28, safeDt);
      if (onSlope) {
        const barrelTarget = Math.sin(s.rotY * 1.35 + s.restBias * 2.1) * Math.min(4.8, horizSpeed * 0.45);
        s.angVz += (barrelTarget - s.angVz) * Math.min(1, safeDt * 2.6);
        s.settledTimer = 0;
      } else {
        s.angVz *= Math.pow(0.32, safeDt);
      }
    } else if (onSlope) {
      s.angVx *= Math.pow(0.25, safeDt);
      s.angVy *= Math.pow(0.25, safeDt);
      s.angVz *= Math.pow(0.25, safeDt);
      s.settledTimer = 0;
    } else {
      const nearestFlatX = s.rotX >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      s.angVx += (nearestFlatX - s.rotX) * 14 * safeDt - s.angVx * 6.5 * safeDt;
      s.angVy *= Math.pow(0.08, safeDt);
      s.angVz += (0.08 * s.restBias - s.rotZ) * 10 * safeDt - s.angVz * 6.5 * safeDt;
      s.settledTimer += safeDt;
    }
  } else {
    const airDamp = Math.pow(0.84, safeDt);
    s.angVx *= airDamp;
    s.angVy *= airDamp;
    s.angVz *= airDamp;
  }

  s.rotX += s.angVx * safeDt;
  s.rotY += s.angVy * safeDt;
  s.rotZ += s.angVz * safeDt;

  if (s.rotX > Math.PI) s.rotX -= Math.PI * 2;
  if (s.rotX < -Math.PI) s.rotX += Math.PI * 2;
  if (s.rotZ > Math.PI) s.rotZ -= Math.PI * 2;
  if (s.rotZ < -Math.PI) s.rotZ += Math.PI * 2;

  // 3. Multi-segment spine (lumbar + thoracic chest) & limbs within human bounds
  const whip = Math.min(28, spinMag * 2.1 + Math.abs(vy) * 0.4 + (onSlope && !isAirborne ? horizSpeed * 0.9 : 0));
  const spreadOut = Math.min(1.5, spinMag * 0.14);
  const rb = s.restBias;
  const stiffness = isAirborne ? 4.5 : onSlope ? 5.6 : 8.5;
  const jointDamp = isAirborne ? 1.85 : onSlope ? 2.4 : 3.6;

  // Lumbar spine
  [s.spineX, s.vSpineX] = stepSingleJoint(
    s.spineX,
    s.vSpineX,
    0.12 + rb * 0.1,
    stiffness + 5,
    jointDamp + 0.9,
    Math.sin(s.rotX * 2.1) * whip * 0.35,
    -0.38,
    0.65,
    safeDt
  );
  [s.spineY, s.vSpineY] = stepSingleJoint(
    s.spineY,
    s.vSpineY,
    rb * 0.18,
    stiffness + 4,
    jointDamp + 0.8,
    s.angVy * 0.45,
    -0.45,
    0.45,
    safeDt
  );
  [s.spineZ, s.vSpineZ] = stepSingleJoint(
    s.spineZ,
    s.vSpineZ,
    rb * 0.12,
    stiffness + 4,
    jointDamp + 0.8,
    -s.angVz * 0.4,
    -0.3,
    0.3,
    safeDt
  );

  // Thoracic chest (secondary whip follow-through)
  [s.chestX, s.vChestX] = stepSingleJoint(
    s.chestX,
    s.vChestX,
    0.14 + rb * 0.12,
    stiffness + 4,
    jointDamp + 0.7,
    Math.sin(s.rotX * 2.1 + 0.4) * whip * 0.38 - s.vSpineX * 0.25,
    -0.35,
    0.68,
    safeDt
  );
  [s.chestY, s.vChestY] = stepSingleJoint(
    s.chestY,
    s.vChestY,
    rb * 0.22,
    stiffness + 3.5,
    jointDamp + 0.7,
    s.angVy * 0.5 - s.vSpineY * 0.2,
    -0.5,
    0.5,
    safeDt
  );
  [s.chestZ, s.vChestZ] = stepSingleJoint(
    s.chestZ,
    s.vChestZ,
    rb * 0.14,
    stiffness + 3.5,
    jointDamp + 0.7,
    -s.angVz * 0.42,
    -0.32,
    0.32,
    safeDt
  );

  // Head/Neck lag & rebound
  [s.headX, s.vHeadX] = stepSingleJoint(
    s.headX,
    s.vHeadX,
    0.15 + rb * 0.15,
    stiffness + 2,
    jointDamp + 0.4,
    -(s.vSpineX + s.vChestX) * 0.65 - Math.cos(s.rotX) * whip * 0.35,
    -0.68,
    0.72,
    safeDt
  );
  [s.headY, s.vHeadY] = stepSingleJoint(
    s.headY,
    s.vHeadY,
    -rb * 0.42,
    stiffness + 1,
    jointDamp + 0.3,
    -(s.vSpineY + s.vChestY) * 0.6,
    -1.12,
    1.12,
    safeDt
  );
  [s.headZ, s.vHeadZ] = stepSingleJoint(
    s.headZ,
    s.vHeadZ,
    rb * 0.24,
    stiffness + 1,
    jointDamp + 0.3,
    -(s.vSpineZ + s.vChestZ) * 0.5,
    -0.52,
    0.52,
    safeDt
  );

  // Hips, Knees, Ankles & Forefoot Toes
  [s.hipLX, s.vHipLX] = stepSingleJoint(
    s.hipLX,
    s.vHipLX,
    -0.42 + rb * 0.22,
    stiffness,
    jointDamp,
    Math.cos(s.rotX + 0.7) * whip * 0.65,
    -1.92,
    0.78,
    safeDt
  );
  [s.hipLZ, s.vHipLZ] = stepSingleJoint(
    s.hipLZ,
    s.vHipLZ,
    -0.22 - spreadOut * 0.35,
    stiffness,
    jointDamp,
    -spreadOut * 4.5,
    -0.82,
    0.22,
    safeDt
  );
  [s.hipRX, s.vHipRX] = stepSingleJoint(
    s.hipRX,
    s.vHipRX,
    -0.18 - rb * 0.25,
    stiffness,
    jointDamp,
    -Math.cos(s.rotX - 0.5) * whip * 0.65,
    -1.92,
    0.78,
    safeDt
  );
  [s.hipRZ, s.vHipRZ] = stepSingleJoint(
    s.hipRZ,
    s.vHipRZ,
    0.22 + spreadOut * 0.35,
    stiffness,
    jointDamp,
    spreadOut * 4.5,
    -0.22,
    0.82,
    safeDt
  );

  [s.kneeL, s.vKneeL] = stepSingleJoint(
    s.kneeL,
    s.vKneeL,
    0.68 + Math.max(0, rb) * 0.35,
    stiffness - 0.5,
    jointDamp - 0.2,
    s.vHipLX * 0.65 + whip * 0.25,
    0.03,
    2.32,
    safeDt
  );
  [s.kneeR, s.vKneeR] = stepSingleJoint(
    s.kneeR,
    s.vKneeR,
    0.52 + Math.max(0, -rb) * 0.45,
    stiffness - 0.5,
    jointDamp - 0.2,
    s.vHipRX * 0.65 + whip * 0.22,
    0.03,
    2.32,
    safeDt
  );
  s.ankleL = Math.max(-0.55, Math.min(0.68, 0.25 + s.vKneeL * 0.04));
  s.ankleR = Math.max(-0.55, Math.min(0.68, 0.22 + s.vKneeR * 0.04));
  s.toeL = Math.max(-0.48, Math.min(0.4, 0.12 + s.vKneeL * 0.025));
  s.toeR = Math.max(-0.48, Math.min(0.4, 0.1 + s.vKneeR * 0.025));

  // Clavicles, Shoulders, Elbows & Wrists
  [s.armLX, s.vArmLX] = stepSingleJoint(
    s.armLX,
    s.vArmLX,
    -0.85 - rb * 0.35,
    stiffness - 1.0,
    jointDamp - 0.3,
    -Math.sin(s.rotX + 1.1) * whip * 0.85,
    -2.82,
    1.12,
    safeDt
  );
  [s.armLZ, s.vArmLZ] = stepSingleJoint(
    s.armLZ,
    s.vArmLZ,
    -0.62 - spreadOut * 0.85,
    stiffness - 1.0,
    jointDamp - 0.2,
    -spreadOut * 8.0,
    -2.5,
    0.28,
    safeDt
  );
  [s.armRX, s.vArmRX] = stepSingleJoint(
    s.armRX,
    s.vArmRX,
    -0.55 + rb * 0.38,
    stiffness - 1.0,
    jointDamp - 0.3,
    Math.sin(s.rotX - 0.8) * whip * 0.85,
    -2.82,
    1.12,
    safeDt
  );
  [s.armRZ, s.vArmRZ] = stepSingleJoint(
    s.armRZ,
    s.vArmRZ,
    0.62 + spreadOut * 0.85,
    stiffness - 1.0,
    jointDamp - 0.2,
    spreadOut * 8.0,
    -0.28,
    2.5,
    safeDt
  );

  // Clavicles follow arm elevation and forward/back reach automatically
  s.clavLZ = THREE.MathUtils.clamp(-0.08 + s.armLZ * 0.18, -0.35, 0.22);
  s.clavLY = THREE.MathUtils.clamp(-s.armLX * 0.14, -0.26, 0.26);
  s.clavRZ = THREE.MathUtils.clamp(0.08 + s.armRZ * 0.18, -0.22, 0.35);
  s.clavRY = THREE.MathUtils.clamp(s.armRX * 0.14, -0.26, 0.26);

  [s.elbowL, s.vElbowL] = stepSingleJoint(
    s.elbowL,
    s.vElbowL,
    -0.78 - Math.abs(rb) * 0.28,
    stiffness - 1.2,
    jointDamp - 0.35,
    s.vArmLX * 0.65 - whip * 0.25,
    -2.42,
    0.05,
    safeDt
  );
  [s.elbowR, s.vElbowR] = stepSingleJoint(
    s.elbowR,
    s.vElbowR,
    -0.64 - Math.abs(rb) * 0.22,
    stiffness - 1.2,
    jointDamp - 0.35,
    s.vArmRX * 0.65 - whip * 0.22,
    -2.42,
    0.05,
    safeDt
  );

  [s.wristLX, s.vWristLX] = stepSingleJoint(
    s.wristLX,
    s.vWristLX,
    -0.18 + rb * 0.24,
    stiffness + 2.0,
    jointDamp - 0.2,
    -s.vElbowL * 0.45 - whip * 0.2,
    -0.95,
    0.85,
    safeDt
  );
  [s.wristRX, s.vWristRX] = stepSingleJoint(
    s.wristRX,
    s.vWristRX,
    0.16 - rb * 0.24,
    stiffness + 2.0,
    jointDamp - 0.2,
    -s.vElbowR * 0.45 + whip * 0.2,
    -0.95,
    0.85,
    safeDt
  );
  s.wristLZ = Math.max(-0.42, Math.min(0.42, s.vArmLZ * 0.03 + 0.08));
  s.wristRZ = Math.max(-0.42, Math.min(0.42, s.vArmRZ * 0.03 - 0.08));
}

export function applyRagdollToRig(
  rig: ArticulatedRig,
  s: CharacterRagdollState,
  useLocalPelvisYaw = false
) {
  const tiltFactor = Math.min(1, (Math.abs(Math.sin(s.rotX)) + Math.abs(Math.sin(s.rotZ))) * 0.85);
  rig.pelvis.rotation.order = 'YXZ';
  rig.pelvis.position.set(0, rig.baseHipY * (1 - tiltFactor * 0.62) + 0.08, 0);
  rig.pelvis.rotation.set(s.rotX, useLocalPelvisYaw ? s.rotY : 0, s.rotZ);

  const limbLenScale = 1 + s.stretch;
  const thicknessComp = 1 / Math.sqrt(limbLenScale);
  rig.spine.scale.set(thicknessComp, 1 + s.stretch * 0.5, thicknessComp);
  rig.chest.scale.set(thicknessComp, 1 + s.stretch * 0.5, thicknessComp);
  rig.leftHip.scale.set(thicknessComp, limbLenScale, thicknessComp);
  rig.rightHip.scale.set(thicknessComp, limbLenScale, thicknessComp);
  rig.leftShoulder.scale.set(thicknessComp, limbLenScale, thicknessComp);
  rig.rightShoulder.scale.set(thicknessComp, limbLenScale, thicknessComp);

  rig.spine.rotation.order = 'YXZ';
  rig.spine.rotation.set(s.spineX, s.spineY, s.spineZ);
  rig.chest.rotation.order = 'YXZ';
  rig.chest.rotation.set(s.chestX, s.chestY, s.chestZ);

  rig.neck.rotation.set(s.headX * 0.42, s.headY * 0.36, s.headZ * 0.42);
  rig.head.rotation.set(s.headX * 0.58, s.headY * 0.64, s.headZ * 0.58);

  rig.leftHip.rotation.set(s.hipLX, 0, s.hipLZ);
  rig.leftKnee.rotation.x = s.kneeL;
  rig.leftAnkle.rotation.set(s.ankleL, 0, 0);
  rig.leftToe.rotation.x = s.toeL;

  rig.rightHip.rotation.set(s.hipRX, 0, s.hipRZ);
  rig.rightKnee.rotation.x = s.kneeR;
  rig.rightAnkle.rotation.set(s.ankleR, 0, 0);
  rig.rightToe.rotation.x = s.toeR;

  rig.leftClavicle.rotation.set(0, s.clavLY, s.clavLZ);
  rig.leftShoulder.rotation.set(s.armLX, 0, s.armLZ);
  rig.leftElbow.rotation.x = s.elbowL;
  rig.leftWrist.rotation.set(s.wristLX, 0, s.wristLZ);

  rig.rightClavicle.rotation.set(0, s.clavRY, s.clavRZ);
  rig.rightShoulder.rotation.set(s.armRX, 0, s.armRZ);
  rig.rightElbow.rotation.x = s.elbowR;
  rig.rightWrist.rotation.set(s.wristRX, 0, s.wristRZ);
}

export function resetRigScale(rig: ArticulatedRig) {
  rig.spine.scale.set(1, 1, 1);
  rig.chest.scale.set(1, 1, 1);
  rig.leftHip.scale.set(1, 1, 1);
  rig.rightHip.scale.set(1, 1, 1);
  rig.leftShoulder.scale.set(1, 1, 1);
  rig.rightShoulder.scale.set(1, 1, 1);
}

export function applyArticulatedWalkGait(
  rig: ArticulatedRig,
  phase: number,
  intensity01: number,
  isSprinting: boolean,
  turnLean = 0,
  dt = 0.016
) {
  resetRigScale(rig);
  const k = Math.max(0.15, Math.min(1.25, intensity01));
  const sinP = Math.sin(phase);
  const cosP = Math.cos(phase);
  const sin2P = Math.sin(phase * 2);

  // Pelvis vertical double-frequency bob + natural lateral weight sway + hip drop + yaw twist
  const bobY = Math.abs(cosP) * (isSprinting ? 0.088 : 0.048) * k;
  const swayX = -sinP * (isSprinting ? 0.022 : 0.028) * k;
  const hipYaw = sinP * (isSprinting ? 0.14 : 0.105) * k;
  const hipRoll = cosP * (isSprinting ? 0.072 : 0.055) * k + turnLean * 0.085;

  rig.pelvis.rotation.order = 'YXZ';
  rig.pelvis.position.set(
    swayX,
    rig.baseHipY + bobY - (isSprinting ? 0.042 : 0.016),
    0
  );
  rig.pelvis.rotation.set(isSprinting ? 0.095 : 0.025, hipYaw, hipRoll);

  // Lumbar spine absorbs pelvic twist; thoracic chest counter-rotates smoothly with breath
  const spineForward = (isSprinting ? 0.16 : 0.05) * k;
  const chestForward = (isSprinting ? 0.14 : 0.045) * k + sin2P * 0.014 * k;
  rig.spine.rotation.order = 'YXZ';
  rig.spine.rotation.set(spineForward, -hipYaw * 0.65, -hipRoll * 0.45 + turnLean * 0.06);

  rig.chest.rotation.order = 'YXZ';
  rig.chest.rotation.set(chestForward, -hipYaw * 1.15, -hipRoll * 0.4 + turnLean * 0.08);
  rig.chest.scale.set(1 + sin2P * 0.012, 1, 1 + sin2P * 0.016);

  // Neck + Head stabilize horizon & look slightly into turns
  rig.neck.rotation.set(-(spineForward + chestForward) * 0.48, hipYaw * 0.45 + turnLean * 0.22, -hipRoll * 0.18);
  rig.head.rotation.set(-(spineForward + chestForward) * 0.32 + sin2P * 0.018, turnLean * 0.24, -hipRoll * 0.1);

  // Multi-phase bipedal leg gait: heel strike -> stance absorption -> push-off (toe bend) -> swing clearance
  const legAmp = (isSprinting ? 0.94 : 0.58) * k;
  const lHipX = sinP * legAmp;
  const rHipX = -sinP * legAmp;

  const lSwingLift = Math.max(0, -cosP);
  const rSwingLift = Math.max(0, cosP);
  const lStanceLoad = Math.max(0, cosP) * 0.14 * k;
  const rStanceLoad = Math.max(0, -cosP) * 0.14 * k;

  const lKnee = 0.08 + lStanceLoad + lSwingLift * (isSprinting ? 1.42 : 0.88) * k + Math.max(0, sinP) * 0.34 * k;
  const rKnee = 0.08 + rStanceLoad + rSwingLift * (isSprinting ? 1.42 : 0.88) * k + Math.max(0, -sinP) * 0.34 * k;

  // Push-off happens when leg is trailing behind (`sinP > 0` for left, `-sinP > 0` for right)
  const lPushOff = Math.max(0, sinP - 0.15) * (isSprinting ? 0.72 : 0.48) * k;
  const rPushOff = Math.max(0, -sinP - 0.15) * (isSprinting ? 0.72 : 0.48) * k;

  rig.leftHip.rotation.set(lHipX, 0, -0.038 - swayX * 0.4);
  rig.leftKnee.rotation.x = lKnee;
  rig.leftAnkle.rotation.set(-lHipX * 0.32 - lSwingLift * 0.22 + lPushOff * 0.38, 0, 0);
  rig.leftToe.rotation.x = -lPushOff * 0.88 + lSwingLift * 0.18;

  rig.rightHip.rotation.set(rHipX, 0, 0.038 - swayX * 0.4);
  rig.rightKnee.rotation.x = rKnee;
  rig.rightAnkle.rotation.set(-rHipX * 0.32 - rSwingLift * 0.22 + rPushOff * 0.38, 0, 0);
  rig.rightToe.rotation.x = -rPushOff * 0.88 + rSwingLift * 0.18;

  // Clavicles protract/retract smoothly with arm swing + slight shrug under sprint effort
  const armAmp = (isSprinting ? 1.08 : 0.55) * k;
  const lArmX = -sinP * armAmp;
  const rArmX = sinP * armAmp;
  const baseElbowBend = isSprinting ? -1.44 : -0.44;
  const sprintShrug = isSprinting ? 0.055 * k : 0.01;

  rig.leftClavicle.rotation.set(0, -lArmX * 0.18, -sprintShrug + Math.max(0, -lArmX) * 0.04);
  rig.leftShoulder.rotation.set(lArmX, lArmX < 0 ? -lArmX * 0.14 : 0, -0.09 - k * 0.06);
  rig.leftElbow.rotation.x = baseElbowBend - Math.max(0, -lArmX) * 0.4;
  rig.leftWrist.rotation.set(Math.sin(phase + 0.55) * (isSprinting ? 0.22 : 0.14) * k, 0, 0.08);

  rig.rightClavicle.rotation.set(0, rArmX * 0.18, sprintShrug - Math.max(0, -rArmX) * 0.04);
  rig.rightShoulder.rotation.set(rArmX, rArmX < 0 ? rArmX * 0.14 : 0, 0.09 + k * 0.06);
  rig.rightElbow.rotation.x = baseElbowBend - Math.max(0, -rArmX) * 0.4;
  rig.rightWrist.rotation.set(-Math.sin(phase + 0.55) * (isSprinting ? 0.22 : 0.14) * k, 0, -0.08);

  void dt;
}

export function applyArticulatedIdlePose(rig: ArticulatedRig, timeSec: number, dt: number) {
  resetRigScale(rig);
  const safeDt = Math.min(0.1, Math.max(0.001, dt));
  const breathe = Math.sin(timeSec * 2.05);
  const breatheDeep = Math.sin(timeSec * 1.02 + 0.6);
  const weightShift = Math.sin(timeSec * 0.78) * 0.032;
  const headGlanceY = Math.sin(timeSec * 0.52) * 0.18 + Math.sin(timeSec * 1.31) * 0.04;
  const headNodX = Math.sin(timeSec * 1.05) * 0.038;

  rig.pelvis.rotation.order = 'YXZ';
  rig.pelvis.position.x = THREE.MathUtils.damp(rig.pelvis.position.x, weightShift * 0.7, 8, safeDt);
  rig.pelvis.position.y = THREE.MathUtils.damp(rig.pelvis.position.y, rig.baseHipY - Math.abs(weightShift) * 0.22, 10, safeDt);
  rig.pelvis.rotation.x = THREE.MathUtils.damp(rig.pelvis.rotation.x, 0.018, 10, safeDt);
  rig.pelvis.rotation.y = THREE.MathUtils.damp(rig.pelvis.rotation.y, weightShift * 1.35, 8, safeDt);
  rig.pelvis.rotation.z = THREE.MathUtils.damp(rig.pelvis.rotation.z, weightShift * 1.05, 8, safeDt);

  rig.spine.rotation.order = 'YXZ';
  rig.spine.rotation.x = THREE.MathUtils.damp(rig.spine.rotation.x, 0.015 + breathe * 0.012, 8, safeDt);
  rig.spine.rotation.y = THREE.MathUtils.damp(rig.spine.rotation.y, -weightShift * 0.55, 8, safeDt);
  rig.spine.rotation.z = THREE.MathUtils.damp(rig.spine.rotation.z, -weightShift * 0.45, 8, safeDt);

  rig.chest.rotation.order = 'YXZ';
  rig.chest.rotation.x = THREE.MathUtils.damp(rig.chest.rotation.x, -0.012 - breathe * 0.028 - breatheDeep * 0.01, 7, safeDt);
  rig.chest.rotation.y = THREE.MathUtils.damp(rig.chest.rotation.y, -weightShift * 0.55 + headGlanceY * 0.14, 7, safeDt);
  rig.chest.rotation.z = THREE.MathUtils.damp(rig.chest.rotation.z, -weightShift * 0.38, 7, safeDt);
  const chestExpand = 1 + breathe * 0.016 + breatheDeep * 0.008;
  rig.chest.scale.set(chestExpand, 1, 1 + breathe * 0.022);

  rig.neck.rotation.x = THREE.MathUtils.damp(rig.neck.rotation.x, -0.02 + headNodX * 0.45, 6, safeDt);
  rig.neck.rotation.y = THREE.MathUtils.damp(rig.neck.rotation.y, headGlanceY * 0.38, 5, safeDt);
  rig.neck.rotation.z = THREE.MathUtils.damp(rig.neck.rotation.z, -weightShift * 0.25, 6, safeDt);
  rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, headNodX * 0.55 + breathe * 0.014, 6, safeDt);
  rig.head.rotation.y = THREE.MathUtils.damp(rig.head.rotation.y, headGlanceY * 0.62, 5, safeDt);
  rig.head.rotation.z = THREE.MathUtils.damp(rig.head.rotation.z, -weightShift * 0.42 + Math.sin(timeSec * 0.41) * 0.035, 6, safeDt);

  // Subtle weight-bearing knee shift
  rig.leftHip.rotation.x = THREE.MathUtils.damp(rig.leftHip.rotation.x, -0.035 + weightShift * 0.9, 10, safeDt);
  rig.leftHip.rotation.z = THREE.MathUtils.damp(rig.leftHip.rotation.z, -0.048 - weightShift * 0.35, 10, safeDt);
  rig.leftKnee.rotation.x = THREE.MathUtils.damp(rig.leftKnee.rotation.x, 0.06 + Math.max(0, weightShift) * 2.1, 10, safeDt);
  rig.leftAnkle.rotation.x = THREE.MathUtils.damp(rig.leftAnkle.rotation.x, -0.035 - Math.max(0, weightShift) * 1.1, 10, safeDt);
  rig.leftAnkle.rotation.z = THREE.MathUtils.damp(rig.leftAnkle.rotation.z, 0, 10, safeDt);
  rig.leftToe.rotation.x = THREE.MathUtils.damp(rig.leftToe.rotation.x, 0, 10, safeDt);

  rig.rightHip.rotation.x = THREE.MathUtils.damp(rig.rightHip.rotation.x, -0.035 - weightShift * 0.9, 10, safeDt);
  rig.rightHip.rotation.z = THREE.MathUtils.damp(rig.rightHip.rotation.z, 0.048 - weightShift * 0.35, 10, safeDt);
  rig.rightKnee.rotation.x = THREE.MathUtils.damp(rig.rightKnee.rotation.x, 0.06 + Math.max(0, -weightShift) * 2.1, 10, safeDt);
  rig.rightAnkle.rotation.x = THREE.MathUtils.damp(rig.rightAnkle.rotation.x, -0.035 - Math.max(0, -weightShift) * 1.1, 10, safeDt);
  rig.rightAnkle.rotation.z = THREE.MathUtils.damp(rig.rightAnkle.rotation.z, 0, 10, safeDt);
  rig.rightToe.rotation.x = THREE.MathUtils.damp(rig.rightToe.rotation.x, 0, 10, safeDt);

  // Clavicles rise softly on inhale; elbows & wrists have natural relaxed micro-sway
  rig.leftClavicle.rotation.set(0, Math.sin(timeSec * 0.7) * 0.025, -0.02 - breathe * 0.028);
  rig.leftShoulder.rotation.x = THREE.MathUtils.damp(rig.leftShoulder.rotation.x, 0.04 + breathe * 0.025, 10, safeDt);
  rig.leftShoulder.rotation.z = THREE.MathUtils.damp(rig.leftShoulder.rotation.z, -0.1 - breathe * 0.022, 10, safeDt);
  rig.leftElbow.rotation.x = THREE.MathUtils.damp(rig.leftElbow.rotation.x, -0.34 - Math.sin(timeSec * 1.3) * 0.04, 10, safeDt);
  rig.leftWrist.rotation.set(
    THREE.MathUtils.damp(rig.leftWrist.rotation.x, 0.06 + Math.sin(timeSec * 1.6) * 0.05, 8, safeDt),
    0,
    THREE.MathUtils.damp(rig.leftWrist.rotation.z, 0.08, 8, safeDt)
  );

  rig.rightClavicle.rotation.set(0, -Math.sin(timeSec * 0.7) * 0.025, 0.02 + breathe * 0.028);
  rig.rightShoulder.rotation.x = THREE.MathUtils.damp(rig.rightShoulder.rotation.x, 0.04 + breathe * 0.025, 10, safeDt);
  rig.rightShoulder.rotation.z = THREE.MathUtils.damp(rig.rightShoulder.rotation.z, 0.1 + breathe * 0.022, 10, safeDt);
  rig.rightElbow.rotation.x = THREE.MathUtils.damp(rig.rightElbow.rotation.x, -0.34 + Math.sin(timeSec * 1.3) * 0.04, 10, safeDt);
  rig.rightWrist.rotation.set(
    THREE.MathUtils.damp(rig.rightWrist.rotation.x, 0.06 - Math.sin(timeSec * 1.6) * 0.05, 8, safeDt),
    0,
    THREE.MathUtils.damp(rig.rightWrist.rotation.z, -0.08, 8, safeDt)
  );
}

export function applyArticulatedAirbornePose(rig: ArticulatedRig, velY: number, dt: number) {
  resetRigScale(rig);
  const safeDt = Math.min(0.1, Math.max(0.001, dt));
  const rising = velY > 0;
  rig.pelvis.rotation.order = 'YXZ';
  rig.pelvis.position.x = THREE.MathUtils.damp(rig.pelvis.position.x, 0, 12, safeDt);
  rig.pelvis.position.y = THREE.MathUtils.damp(rig.pelvis.position.y, rig.baseHipY + 0.04, 14, safeDt);
  rig.pelvis.rotation.x = THREE.MathUtils.damp(rig.pelvis.rotation.x, rising ? 0.1 : 0.22, 12, safeDt);
  rig.pelvis.rotation.y = THREE.MathUtils.damp(rig.pelvis.rotation.y, 0.08, 12, safeDt);
  rig.pelvis.rotation.z = THREE.MathUtils.damp(rig.pelvis.rotation.z, 0, 12, safeDt);

  rig.spine.rotation.x = THREE.MathUtils.damp(rig.spine.rotation.x, rising ? 0.08 : -0.04, 12, safeDt);
  rig.spine.rotation.y = THREE.MathUtils.damp(rig.spine.rotation.y, -0.06, 12, safeDt);
  rig.chest.rotation.x = THREE.MathUtils.damp(rig.chest.rotation.x, rising ? 0.09 : -0.06, 12, safeDt);
  rig.chest.rotation.y = THREE.MathUtils.damp(rig.chest.rotation.y, -0.08, 12, safeDt);
  rig.neck.rotation.x = THREE.MathUtils.damp(rig.neck.rotation.x, -0.15, 12, safeDt);
  rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, rising ? -0.1 : 0.15, 12, safeDt);

  // Athletic jump pose: front knee tucked, rear leg trailing with knee bent & toes curled
  rig.leftHip.rotation.x = THREE.MathUtils.damp(rig.leftHip.rotation.x, -0.92, 14, safeDt);
  rig.leftHip.rotation.z = THREE.MathUtils.damp(rig.leftHip.rotation.z, -0.12, 14, safeDt);
  rig.leftKnee.rotation.x = THREE.MathUtils.damp(rig.leftKnee.rotation.x, 1.38, 14, safeDt);
  rig.leftAnkle.rotation.x = THREE.MathUtils.damp(rig.leftAnkle.rotation.x, 0.36, 14, safeDt);
  rig.leftAnkle.rotation.z = THREE.MathUtils.damp(rig.leftAnkle.rotation.z, 0, 14, safeDt);
  rig.leftToe.rotation.x = THREE.MathUtils.damp(rig.leftToe.rotation.x, 0.25, 14, safeDt);

  rig.rightHip.rotation.x = THREE.MathUtils.damp(rig.rightHip.rotation.x, 0.38, 14, safeDt);
  rig.rightHip.rotation.z = THREE.MathUtils.damp(rig.rightHip.rotation.z, 0.12, 14, safeDt);
  rig.rightKnee.rotation.x = THREE.MathUtils.damp(rig.rightKnee.rotation.x, 0.65, 14, safeDt);
  rig.rightAnkle.rotation.x = THREE.MathUtils.damp(rig.rightAnkle.rotation.x, 0.44, 14, safeDt);
  rig.rightAnkle.rotation.z = THREE.MathUtils.damp(rig.rightAnkle.rotation.z, 0, 14, safeDt);
  rig.rightToe.rotation.x = THREE.MathUtils.damp(rig.rightToe.rotation.x, 0.22, 14, safeDt);

  // Clavicles elevate & arms reach for balance with responsive wrists
  rig.leftClavicle.rotation.set(0, 0.12, -0.16);
  rig.leftShoulder.rotation.x = THREE.MathUtils.damp(rig.leftShoulder.rotation.x, rising ? -1.15 : -1.75, 12, safeDt);
  rig.leftShoulder.rotation.z = THREE.MathUtils.damp(rig.leftShoulder.rotation.z, -0.55, 12, safeDt);
  rig.leftElbow.rotation.x = THREE.MathUtils.damp(rig.leftElbow.rotation.x, -0.92, 12, safeDt);
  rig.leftWrist.rotation.set(rising ? 0.22 : -0.28, 0, 0.14);

  rig.rightClavicle.rotation.set(0, -0.12, 0.16);
  rig.rightShoulder.rotation.x = THREE.MathUtils.damp(rig.rightShoulder.rotation.x, rising ? -0.45 : -1.45, 12, safeDt);
  rig.rightShoulder.rotation.z = THREE.MathUtils.damp(rig.rightShoulder.rotation.z, 0.62, 12, safeDt);
  rig.rightElbow.rotation.x = THREE.MathUtils.damp(rig.rightElbow.rotation.x, -0.78, 12, safeDt);
  rig.rightWrist.rotation.set(rising ? 0.18 : -0.24, 0, -0.14);
}

export function applyArticulatedSitPose(rig: ArticulatedRig, dt: number) {
  resetRigScale(rig);
  const safeDt = Math.min(0.1, Math.max(0.001, dt));
  rig.pelvis.rotation.order = 'YXZ';
  rig.pelvis.position.x = THREE.MathUtils.damp(rig.pelvis.position.x, 0, 14, safeDt);
  rig.pelvis.position.y = THREE.MathUtils.damp(rig.pelvis.position.y, rig.baseHipY - 0.38, 14, safeDt);
  rig.pelvis.rotation.set(0, 0, 0);

  rig.spine.rotation.x = THREE.MathUtils.damp(rig.spine.rotation.x, -0.05, 14, safeDt);
  rig.spine.rotation.y = THREE.MathUtils.damp(rig.spine.rotation.y, 0, 14, safeDt);
  rig.spine.rotation.z = THREE.MathUtils.damp(rig.spine.rotation.z, 0, 14, safeDt);
  rig.chest.rotation.x = THREE.MathUtils.damp(rig.chest.rotation.x, -0.05, 14, safeDt);
  rig.chest.rotation.y = THREE.MathUtils.damp(rig.chest.rotation.y, 0, 14, safeDt);
  rig.chest.rotation.z = THREE.MathUtils.damp(rig.chest.rotation.z, 0, 14, safeDt);
  rig.neck.rotation.set(0.04, 0, 0);
  rig.head.rotation.set(0.05, 0, 0);

  rig.leftHip.rotation.x = THREE.MathUtils.damp(rig.leftHip.rotation.x, -1.48, 14, safeDt);
  rig.leftHip.rotation.z = THREE.MathUtils.damp(rig.leftHip.rotation.z, -0.1, 14, safeDt);
  rig.leftKnee.rotation.x = THREE.MathUtils.damp(rig.leftKnee.rotation.x, 1.48, 14, safeDt);
  rig.leftAnkle.rotation.x = THREE.MathUtils.damp(rig.leftAnkle.rotation.x, 0, 14, safeDt);
  rig.leftAnkle.rotation.z = THREE.MathUtils.damp(rig.leftAnkle.rotation.z, 0, 14, safeDt);
  rig.leftToe.rotation.x = THREE.MathUtils.damp(rig.leftToe.rotation.x, 0, 14, safeDt);

  rig.rightHip.rotation.x = THREE.MathUtils.damp(rig.rightHip.rotation.x, -1.48, 14, safeDt);
  rig.rightHip.rotation.z = THREE.MathUtils.damp(rig.rightHip.rotation.z, 0.1, 14, safeDt);
  rig.rightKnee.rotation.x = THREE.MathUtils.damp(rig.rightKnee.rotation.x, 1.48, 14, safeDt);
  rig.rightAnkle.rotation.x = THREE.MathUtils.damp(rig.rightAnkle.rotation.x, 0, 14, safeDt);
  rig.rightAnkle.rotation.z = THREE.MathUtils.damp(rig.rightAnkle.rotation.z, 0, 14, safeDt);
  rig.rightToe.rotation.x = THREE.MathUtils.damp(rig.rightToe.rotation.x, 0, 14, safeDt);

  rig.leftClavicle.rotation.set(0, 0.04, -0.03);
  rig.leftShoulder.rotation.x = THREE.MathUtils.damp(rig.leftShoulder.rotation.x, -0.42, 14, safeDt);
  rig.leftShoulder.rotation.z = THREE.MathUtils.damp(rig.leftShoulder.rotation.z, -0.14, 14, safeDt);
  rig.leftElbow.rotation.x = THREE.MathUtils.damp(rig.leftElbow.rotation.x, -0.88, 14, safeDt);
  rig.leftWrist.rotation.set(0.16, 0, 0.08);

  rig.rightClavicle.rotation.set(0, -0.04, 0.03);
  rig.rightShoulder.rotation.x = THREE.MathUtils.damp(rig.rightShoulder.rotation.x, -0.42, 14, safeDt);
  rig.rightShoulder.rotation.z = THREE.MathUtils.damp(rig.rightShoulder.rotation.z, 0.14, 14, safeDt);
  rig.rightElbow.rotation.x = THREE.MathUtils.damp(rig.rightElbow.rotation.x, -0.88, 14, safeDt);
  rig.rightWrist.rotation.set(0.16, 0, -0.08);
}

export function applyArticulatedGestureOverlay(
  rig: ArticulatedRig,
  kind: 'wave' | 'anger' | 'panic' | 'pose',
  timeSec: number
) {
  if (kind === 'wave') {
    rig.chest.rotation.z = -0.06;
    rig.chest.rotation.y = 0.08;
    rig.head.rotation.z = 0.07;
    rig.rightClavicle.rotation.set(0, -0.08, 0.2);
    rig.rightShoulder.rotation.set(-2.12, 0, 0.36);
    rig.rightElbow.rotation.x = -0.84 + Math.sin(timeSec * 7.5) * 0.42;
    rig.rightWrist.rotation.set(0, 0, Math.sin(timeSec * 9.0) * 0.34);
  } else if (kind === 'anger') {
    rig.spine.rotation.x = 0.08;
    rig.chest.rotation.x = 0.1;
    rig.head.rotation.y = Math.sin(timeSec * 5.0) * 0.22;
    rig.rightClavicle.rotation.set(0, -0.16, 0.08);
    rig.rightShoulder.rotation.set(-1.32 + Math.sin(timeSec * 8.2) * 0.28, 0, 0.22);
    rig.rightElbow.rotation.x = -1.12;
    rig.rightWrist.rotation.set(-0.22 + Math.sin(timeSec * 8.2) * 0.2, 0, -0.12);
    rig.leftClavicle.rotation.set(0, 0.08, -0.06);
    rig.leftShoulder.rotation.set(-0.78, 0, -0.22);
    rig.leftElbow.rotation.x = -1.25;
    rig.leftWrist.rotation.set(-0.18, 0, 0.15);
  } else if (kind === 'panic') {
    rig.spine.rotation.x = -0.06;
    rig.chest.rotation.x = -0.08;
    rig.head.rotation.y = Math.sin(timeSec * 9.0) * 0.38;
    rig.leftClavicle.rotation.set(0, 0.1, -0.24);
    rig.leftShoulder.rotation.set(-2.22 + Math.sin(timeSec * 8.0) * 0.18, 0, -0.34);
    rig.leftElbow.rotation.x = -0.92;
    rig.leftWrist.rotation.set(Math.sin(timeSec * 11.0) * 0.28, 0, 0.18);
    rig.rightClavicle.rotation.set(0, -0.1, 0.24);
    rig.rightShoulder.rotation.set(-2.22 - Math.sin(timeSec * 8.0) * 0.18, 0, 0.34);
    rig.rightElbow.rotation.x = -0.92;
    rig.rightWrist.rotation.set(-Math.sin(timeSec * 11.0) * 0.28, 0, -0.18);
  } else if (kind === 'pose') {
    rig.spine.rotation.set(-0.03, 0.08, 0.02);
    rig.chest.rotation.set(-0.03, 0.12, 0.03);
    rig.head.rotation.y = -0.16;
    rig.leftClavicle.rotation.set(0, 0.08, -0.06);
    rig.leftShoulder.rotation.set(-0.42, 0, -0.32);
    rig.leftElbow.rotation.x = -1.35;
    rig.leftWrist.rotation.set(0.24, 0, 0.14);
    rig.rightClavicle.rotation.set(0, -0.1, 0.06);
    rig.rightShoulder.rotation.set(-0.85, 0, 0.22);
    rig.rightElbow.rotation.x = -0.58;
    rig.rightWrist.rotation.set(-0.18, 0, -0.1);
  }
}

export interface FootIKSample {
  groundDeltaY: number;
  pitchX: number;
  rollZ: number;
}

export interface FootIKBlendState {
  pelvisDrop: number;
  pelvisRollZ: number;
  leftDeltaY: number;
  rightDeltaY: number;
  leftPitchX: number;
  rightPitchX: number;
  leftRollZ: number;
  rightRollZ: number;
  appliedPelvisDrop: number;
  appliedPelvisRollZ: number;
  appliedSpineRollZ: number;
  appliedChestRollZ: number;
}

export function createFootIKBlendState(): FootIKBlendState {
  return {
    pelvisDrop: 0,
    pelvisRollZ: 0,
    leftDeltaY: 0,
    rightDeltaY: 0,
    leftPitchX: 0,
    rightPitchX: 0,
    leftRollZ: 0,
    rightRollZ: 0,
    appliedPelvisDrop: 0,
    appliedPelvisRollZ: 0,
    appliedSpineRollZ: 0,
    appliedChestRollZ: 0
  };
}

export function revertFootIKOffsets(rig: ArticulatedRig, state: FootIKBlendState): void {
  if (state.appliedPelvisDrop !== 0) {
    rig.pelvis.position.y += state.appliedPelvisDrop;
    state.appliedPelvisDrop = 0;
  }
  if (state.appliedPelvisRollZ !== 0) {
    rig.pelvis.rotation.z -= state.appliedPelvisRollZ;
    state.appliedPelvisRollZ = 0;
  }
  if (state.appliedSpineRollZ !== 0) {
    rig.spine.rotation.z -= state.appliedSpineRollZ;
    state.appliedSpineRollZ = 0;
  }
  if (state.appliedChestRollZ !== 0) {
    rig.chest.rotation.z -= state.appliedChestRollZ;
    state.appliedChestRollZ = 0;
  }
}

const smoothstep01 = (edge0: number, edge1: number, x: number): number => {
  const t = THREE.MathUtils.clamp((x - edge0) / Math.max(1e-5, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * Two-bone analytical Law-of-Cosines Foot IK solver for the 21-joint human rig.
 * - Drops pelvis only as much as needed so the downhill foot can reach lower ground without stretching.
 * - Tilts pelvis laterally toward the lower leg while counter-balancing lumbar/chest posture.
 * - Solves exact hip.rotation.x and knee.rotation.x for each leg to plant feet cleanly onto sloped or stepped terrain.
 * - Preserves swing clearance above local terrain when walking/running and aligns ankles/toes to local slope pitch & roll.
 */
export function applyArticulatedFootIK(
  rig: ArticulatedRig,
  left: FootIKSample,
  right: FootIKSample,
  state: FootIKBlendState,
  isMoving: boolean,
  dt: number
): void {
  const safeDt = Math.min(0.06, Math.max(0.001, dt));
  const L1 = Math.max(0.18, rig.thighLen || 0.4);
  const L2 = Math.max(0.18, rig.shinLen || 0.4);
  const shoeH = Math.max(0.04, rig.shoeHeight || 0.08);
  const legSpacing = Math.max(0.06, rig.legSpacing || 0.105);
  const legTotal = L1 + L2;
  const maxReach = legTotal * 0.996;
  const minReach = Math.abs(L1 - L2) + legTotal * 0.18;

  const maxDown = legTotal * 0.48;
  const maxUp = legTotal * 0.44;
  const smoothLambda = isMoving ? 19 : 14;

  const rawLeftDelta = THREE.MathUtils.clamp(left.groundDeltaY, -maxDown, maxUp);
  const rawRightDelta = THREE.MathUtils.clamp(right.groundDeltaY, -maxDown, maxUp);

  state.leftDeltaY = THREE.MathUtils.damp(state.leftDeltaY, rawLeftDelta, smoothLambda, safeDt);
  state.rightDeltaY = THREE.MathUtils.damp(state.rightDeltaY, rawRightDelta, smoothLambda, safeDt);
  state.leftPitchX = THREE.MathUtils.damp(
    state.leftPitchX,
    THREE.MathUtils.clamp(left.pitchX, -0.62, 0.62),
    smoothLambda,
    safeDt
  );
  state.rightPitchX = THREE.MathUtils.damp(
    state.rightPitchX,
    THREE.MathUtils.clamp(right.pitchX, -0.62, 0.62),
    smoothLambda,
    safeDt
  );
  state.leftRollZ = THREE.MathUtils.damp(
    state.leftRollZ,
    THREE.MathUtils.clamp(left.rollZ, -0.45, 0.45),
    smoothLambda,
    safeDt
  );
  state.rightRollZ = THREE.MathUtils.damp(
    state.rightRollZ,
    THREE.MathUtils.clamp(right.rollZ, -0.45, 0.45),
    smoothLambda,
    safeDt
  );

  // Measure pre-IK animated FK sole height & stride Z offset per leg
  const prePelvisY = rig.pelvis.position.y;
  const prePelvisPitchX = rig.pelvis.rotation.x;
  const prePelvisRollZ = rig.pelvis.rotation.z;

  const lAnimHipX = rig.leftHip.rotation.x;
  const lAnimKneeX = rig.leftKnee.rotation.x;
  const lAnimAnkleX = rig.leftAnkle.rotation.x;
  const lAnimToeX = rig.leftToe.rotation.x;
  const lAnimRelY = -L1 * Math.cos(lAnimHipX) - L2 * Math.cos(lAnimHipX + lAnimKneeX);
  const lAnimRelZ = -L1 * Math.sin(lAnimHipX) - L2 * Math.sin(lAnimHipX + lAnimKneeX);
  const lAnimSoleY = prePelvisY - legSpacing * Math.sin(prePelvisRollZ) + lAnimRelY - shoeH;

  const rAnimHipX = rig.rightHip.rotation.x;
  const rAnimKneeX = rig.rightKnee.rotation.x;
  const rAnimAnkleX = rig.rightAnkle.rotation.x;
  const rAnimToeX = rig.rightToe.rotation.x;
  const rAnimRelY = -L1 * Math.cos(rAnimHipX) - L2 * Math.cos(rAnimHipX + rAnimKneeX);
  const rAnimRelZ = -L1 * Math.sin(rAnimHipX) - L2 * Math.sin(rAnimHipX + rAnimKneeX);
  const rAnimSoleY = prePelvisY + legSpacing * Math.sin(prePelvisRollZ) + rAnimRelY - shoeH;

  const stanceFloor = 0.042 * (rig.baseHipY / 0.88);
  const lSwingLift = isMoving ? Math.max(0, lAnimSoleY - stanceFloor) : 0;
  const rSwingLift = isMoving ? Math.max(0, rAnimSoleY - stanceFloor) : 0;
  const lStanceWeight = isMoving ? 1 - smoothstep01(stanceFloor * 0.45, stanceFloor + 0.095, lAnimSoleY) : 1;
  const rStanceWeight = isMoving ? 1 - smoothstep01(stanceFloor * 0.45, stanceFloor + 0.095, rAnimSoleY) : 1;

  const lSlopeClearance =
    shoeH * (1 - Math.cos(state.leftPitchX)) * 0.5 + Math.abs(Math.sin(state.leftPitchX)) * 0.022;
  const rSlopeClearance =
    shoeH * (1 - Math.cos(state.rightPitchX)) * 0.5 + Math.abs(Math.sin(state.rightPitchX)) * 0.022;

  const lTargetSoleY = state.leftDeltaY + lSwingLift;
  const rTargetSoleY = state.rightDeltaY + rSwingLift;

  // Natural pelvic lateral tilt toward lower foot + counter-tilt on spine/chest
  const deltaDiff = state.rightDeltaY - state.leftDeltaY;
  const targetPelvisRoll = THREE.MathUtils.clamp(deltaDiff * 0.14, -0.11, 0.11) * (isMoving ? 0.65 : 1.0);
  state.pelvisRollZ = THREE.MathUtils.damp(state.pelvisRollZ, targetPelvisRoll, smoothLambda, safeDt);

  const newPelvisRollZ = prePelvisRollZ + state.pelvisRollZ;
  const spineDeltaZ = -state.pelvisRollZ * 0.52;
  const chestDeltaZ = -state.pelvisRollZ * 0.48;
  rig.pelvis.rotation.z = newPelvisRollZ;
  rig.spine.rotation.z += spineDeltaZ;
  rig.chest.rotation.z += chestDeltaZ;
  state.appliedPelvisRollZ = state.pelvisRollZ;
  state.appliedSpineRollZ = spineDeltaZ;
  state.appliedChestRollZ = chestDeltaZ;

  // Compute exact pelvis drop required so neither stance/planted leg over-extends on slopes or curbs
  const lHipBaseY = prePelvisY - legSpacing * Math.sin(newPelvisRollZ);
  const rHipBaseY = prePelvisY + legSpacing * Math.sin(newPelvisRollZ);

  const lAnkleCenterPreY = lTargetSoleY + shoeH + lSlopeClearance - lHipBaseY;
  const rAnkleCenterPreY = rTargetSoleY + shoeH + rSlopeClearance - rHipBaseY;

  const kneeSoftCushion = 0.008;
  const lMaxVert = Math.sqrt(
    Math.max(0.04, maxReach * maxReach - Math.min(maxReach * 0.68, Math.abs(lAnimRelZ)) ** 2)
  );
  const rMaxVert = Math.sqrt(
    Math.max(0.04, maxReach * maxReach - Math.min(maxReach * 0.68, Math.abs(rAnimRelZ)) ** 2)
  );

  const neededDropL = lStanceWeight > 0.05 ? Math.max(0, -lAnkleCenterPreY - (lMaxVert - kneeSoftCushion)) : 0;
  const neededDropR = rStanceWeight > 0.05 ? Math.max(0, -rAnkleCenterPreY - (rMaxVert - kneeSoftCushion)) : 0;
  const stepSplitCrouch = Math.abs(deltaDiff) * (isMoving ? 0.035 : 0.055);
  const rawPelvisDrop = THREE.MathUtils.clamp(
    Math.max(neededDropL, neededDropR) + stepSplitCrouch,
    0,
    legTotal * 0.52
  );

  state.pelvisDrop = THREE.MathUtils.damp(state.pelvisDrop, rawPelvisDrop, smoothLambda, safeDt);
  const newPelvisY = prePelvisY - state.pelvisDrop;
  rig.pelvis.position.y = newPelvisY;
  state.appliedPelvisDrop = state.pelvisDrop;

  const solveSingleLeg = (
    hip: THREE.Group,
    knee: THREE.Group,
    ankle: THREE.Group,
    toe: THREE.Group,
    side: -1 | 1,
    animHipX: number,
    animKneeX: number,
    animAnkleX: number,
    animToeX: number,
    animRelZ: number,
    targetSoleY: number,
    slopeClearance: number,
    stanceWeight: number,
    terrainPitchX: number,
    terrainRollZ: number
  ) => {
    const hipY = newPelvisY + side * legSpacing * Math.sin(newPelvisRollZ);
    let targetY = targetSoleY + shoeH + slopeClearance - hipY;
    let targetZ = animRelZ;

    // Keep ankle target inside strict 2-bone anatomical reach while preserving exact ground Y
    if (-targetY >= maxReach) {
      targetY = -maxReach * 0.994;
      targetZ = 0;
    } else {
      const distSq = targetZ * targetZ + targetY * targetY;
      if (distSq > maxReach * maxReach) {
        const maxZ = Math.sqrt(Math.max(0, maxReach * maxReach - targetY * targetY));
        targetZ = THREE.MathUtils.clamp(targetZ, -maxZ, maxZ);
      } else if (distSq < minReach * minReach) {
        const dNow = Math.max(1e-4, Math.sqrt(distSq));
        const scale = minReach / dNow;
        targetZ *= scale;
        targetY *= scale;
      }
    }

    const d = THREE.MathUtils.clamp(Math.hypot(targetZ, targetY), minReach, maxReach);
    const cosAlpha = THREE.MathUtils.clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -0.999, 0.999);
    const alpha = Math.acos(cosAlpha);
    const ikKneeX = THREE.MathUtils.clamp(Math.PI - alpha, 0.04, 2.28);

    const aimFromDown = Math.atan2(targetZ, -targetY);
    const cosBeta = THREE.MathUtils.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -0.999, 0.999);
    const beta = Math.acos(cosBeta);
    const ikHipX = THREE.MathUtils.clamp(-(aimFromDown + beta), -1.85, 1.15);

    hip.rotation.x = ikHipX;
    knee.rotation.x = ikKneeX;

    // Preserve push-off heel lift at trailing gait while locking planted sole to terrain slope
    const animFootPitchOffset = prePelvisPitchX + animHipX + animKneeX + animAnkleX;
    const pushOffRelease = isMoving ? smoothstep01(0.08, 0.34, animFootPitchOffset) : 0;
    const flatFootWeight = stanceWeight * (1 - pushOffRelease);

    const totalLegPitch = prePelvisPitchX + ikHipX + ikKneeX;
    const airDesiredWorldPitch = terrainPitchX * 0.45 + animFootPitchOffset;
    const plantedWorldPitch = terrainPitchX + pushOffRelease * animFootPitchOffset;
    const targetFootWorldPitch = THREE.MathUtils.lerp(airDesiredWorldPitch, plantedWorldPitch, stanceWeight);

    const rawAnkleX = THREE.MathUtils.lerp(
      targetFootWorldPitch - totalLegPitch,
      terrainPitchX - totalLegPitch,
      flatFootWeight
    );
    ankle.rotation.x = THREE.MathUtils.clamp(rawAnkleX, -0.78, 0.78);

    const totalLegRoll = newPelvisRollZ + hip.rotation.z;
    ankle.rotation.z = THREE.MathUtils.clamp((terrainRollZ - totalLegRoll) * stanceWeight, -0.44, 0.44);

    // Subtle forefoot toe relief on steep inclines
    const steepToeFlex = !isMoving ? THREE.MathUtils.clamp((terrainPitchX - (ankle.rotation.x + totalLegPitch)) * 0.6, -0.35, 0.35) : 0;
    toe.rotation.x = animToeX + steepToeFlex;
  };

  solveSingleLeg(
    rig.leftHip,
    rig.leftKnee,
    rig.leftAnkle,
    rig.leftToe,
    -1,
    lAnimHipX,
    lAnimKneeX,
    lAnimAnkleX,
    lAnimToeX,
    lAnimRelZ,
    lTargetSoleY,
    lSlopeClearance,
    lStanceWeight,
    state.leftPitchX,
    state.leftRollZ
  );

  solveSingleLeg(
    rig.rightHip,
    rig.rightKnee,
    rig.rightAnkle,
    rig.rightToe,
    1,
    rAnimHipX,
    rAnimKneeX,
    rAnimAnkleX,
    rAnimToeX,
    rAnimRelZ,
    rTargetSoleY,
    rSlopeClearance,
    rStanceWeight,
    state.rightPitchX,
    state.rightRollZ
  );
}

