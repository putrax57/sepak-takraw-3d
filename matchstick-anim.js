// =============================================================================
// matchstick-anim.js — Reusable 3D Matchstick Rig & Procedural Animation Library
// Used by both sepak-takraw-3d.html (main game) and animation-lab.html (tester)
// Note: ES module (.js) so any HTML page can import it cleanly offline.
// =============================================================================
import * as THREE from 'three';

const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const smoothstep = (t) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };
const ease = (curr, target, factor = 0.22) => curr + (target - curr) * factor;

// Editable default parameters for every matchstick action (angles in radians)
export const DEFAULT_ANIM_PARAMS = {
  sepak_sila: {
    duration: 0.34,
    rigPitch: 0.16,  // Slight forward lean over the ball
    rHipBase: -0.25,
    rHipSnap: -1.05, // Lifts thigh up to -1.30 rad at impact
    rHipYaw: -1.35,  // External hip twist: turns instep flat UP (+Y)
    rHipRoll: -0.58, // Opens right knee wide to the right (-X)
    rKneeBase: 0.45,
    rKneeSnap: 1.25, // Folds shin inward across center to 1.70 rad
    rAnkle: -0.15,   // Locked flat foot
    lHip: -0.18,
    lHipYaw: 0.0,
    lHipRoll: 0.0,
    lKnee: 0.34,     // Planted athletic standing knee bend
    lAnkle: -0.12,
    lArm: -0.35,
    lElbow: -0.85,   // Negative elbow bends forearm forward/up naturally
    rArm: -0.35,
    rElbow: -0.85
  },
  serve_kick: {
    duration: 0.34,
    rigPitch: -0.18,
    rHipBase: 0.20,  // Low-ball sweep near the floor
    rHipSnap: -0.85,
    rHipYaw: 0.0,
    rHipRoll: 0.0,
    rKneeStart: 0.95,
    rKneeMid: 0.12,
    rKneeEnd: 0.55,
    rAnkleBase: -0.25,
    rAnkleSnap: 0.15,
    lHip: 0.22,
    lHipYaw: 0.0,
    lHipRoll: 0.0,
    lKnee: 0.36,
    lAnkle: -0.18,
    lArm: -0.65,
    lElbow: -0.75,
    rArm: 0.45,
    rElbow: -0.55
  },
  roll_spike: {
    duration: 0.62,
    spinTurns: -1.0,  // -1.0 = backward roll over back/shoulders (chest faces sky at impact)
    impactPitch: -1.83, // -105° inverted hang angle at ball contact
    crouchPitch: 0.68,  // +39° forward landing crouch before standing up
    rigYaw: 0.45,       // Side twist toward the net
    rigRoll: 0.34,      // Barrel-roll tilt ("gulung")
    rHipCock: 0.28,     // Right leg cocks back during takeoff
    rHipKick: -1.55,    // Right leg whips straight UP at impact
    rHipYaw: 0.0,
    rHipRoll: 0.0,
    rKneeCock: 1.05,    // Bent during windup
    rKneeKick: 0.06,    // Ramrod straight at impact
    rAnkle: 0.28,       // Pointed foot whip
    lHipDrive: -1.45,   // Left leg drives UP first on takeoff
    lHipSplit: 0.55,    // Left leg snaps DOWN into wide scissor split at impact
    lHipYaw: 0.0,
    lHipRoll: 0.0,
    lKneeDrive: 0.35,
    lKneeSplit: 0.68,
    lAnkle: 0.15,
    lArm: -2.05,
    lElbow: -0.45,
    rArm: -0.95,
    rElbow: -0.85
  },
  block: {
    duration: 0.38,
    rigPitch: 0.05,
    rigYaw: 1.15,
    rHip: -0.68,
    rHipYaw: 0.0,
    rHipRoll: 0.0,
    rKnee: 0.98,
    rAnkle: 0.18,
    lHip: -0.62,
    lHipYaw: 0.0,
    lHipRoll: 0.0,
    lKnee: 0.95,
    lAnkle: 0.18,
    lArm: -0.25,
    lElbow: -1.15,
    rArm: -0.25,
    rElbow: -1.15
  },
  heading: {
    duration: 0.32,
    rigPitch: 0.42,
    rHip: 0.12,
    rHipYaw: 0.0,
    rHipRoll: 0.0,
    rKnee: 0.30,
    rAnkle: 0.0,
    lHip: -0.18,
    lHipYaw: 0.0,
    lHipRoll: 0.0,
    lKnee: 0.38,
    lAnkle: 0.0,
    lArm: -0.70,
    lElbow: -0.95,
    rArm: -0.70,
    rElbow: -0.95
  }
};

export function cloneAnimParams(source = DEFAULT_ANIM_PARAMS) {
  return JSON.parse(JSON.stringify(source));
}

// Build an articulated 3D matchstick rig (hip -> thigh -> knee -> shin -> ankle -> foot)
// Local space faces +Z, so player's true RIGHT side is -X and LEFT side is +X.
export function createMatchstickRig(team = 'blue', role = 'striker') {
  const root = new THREE.Group();
  const bodyColor = team === 'blue' ? 0x38bdf8 : 0xf43f5e;
  const accentColor = team === 'blue' ? 0x1e3a8a : 0x9a3412;

  const matBody = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.4 });
  const matAccent = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.5 });
  const matHead = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 });
  const matJoint = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.15 });
  const matShoe = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 });

  const activeRing = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.42, 32),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
  );
  activeRing.rotation.x = -Math.PI / 2;
  activeRing.position.y = 0.02;
  activeRing.visible = false;
  root.add(activeRing);

  const rig = new THREE.Group();
  root.add(rig);

  // Center-of-mass pivot at waist/hip height (0.85m) so airborne flips rotate around
  // the player's body center instead of the feet (prevents head clipping underground)
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.85;
  rig.add(bodyPivot);

  const body = new THREE.Group();
  body.position.y = -0.85;
  bodyPivot.add(body);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.58, 10), matBody);
  torso.position.y = 0.98;
  torso.castShadow = true;
  body.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), matHead);
  head.position.y = 1.44;
  head.castShadow = true;
  body.add(head);

  // Clean matchstick eyes on the front (+Z) of the head so facing direction is always obvious
  const matEyeWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const matEyePupil = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const eyeWhiteGeo = new THREE.SphereGeometry(0.025, 10, 10);
  const eyePupilGeo = new THREE.SphereGeometry(0.015, 8, 8);
  [-0.052, 0.052].forEach((ex) => {
    const sclera = new THREE.Mesh(eyeWhiteGeo, matEyeWhite);
    sclera.position.set(ex, 0.006, 0.128);
    sclera.scale.set(1, 1.1, 0.55);
    head.add(sclera);

    const pupil = new THREE.Mesh(eyePupilGeo, matEyePupil);
    pupil.position.set(ex, 0.006, 0.137);
    pupil.scale.set(1, 1.05, 0.6);
    head.add(pupil);
  });

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.022, 8, 18), matAccent);
  band.rotation.x = Math.PI / 2;
  band.position.y = 1.49;
  body.add(band);

  const roleDotColor = role === 'striker' ? 0xfacc15 : (role === 'feeder' ? 0x4ade80 : 0xffffff);
  const roleDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 8, 8),
    new THREE.MeshBasicMaterial({ color: roleDotColor })
  );
  roleDot.position.set(0, 1.66, 0);
  body.add(roleDot);

  const createArm = (xOffset) => {
    const upperLen = 0.24;
    const forearmLen = 0.22;

    const shoulder = new THREE.Group();
    shoulder.rotation.order = 'XZY';
    shoulder.position.set(xOffset, 1.24, 0);
    shoulder.add(new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), matJoint));

    // Upper arm (jersey sleeve)
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, upperLen, 10), matBody);
    upperArm.position.y = -upperLen / 2;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    // Elbow pivot (negative rotation.x bends forearm forward/up naturally)
    const elbow = new THREE.Group();
    elbow.position.y = -upperLen;
    elbow.add(new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), matJoint));
    shoulder.add(elbow);

    // Forearm + hand
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.028, forearmLen, 10), matHead);
    forearm.position.y = -forearmLen / 2;
    forearm.castShadow = true;
    elbow.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), matHead);
    hand.position.y = -forearmLen;
    hand.castShadow = true;
    elbow.add(hand);

    body.add(shoulder);
    return { shoulder, elbow };
  };

  const createLeg = (xOffset) => {
    const thighLen = 0.35;
    const shinLen = 0.31;

    const hip = new THREE.Group();
    // Anatomical hip Euler order: X (lift) -> Z (open sideways) -> Y (twist thigh along femur)
    hip.rotation.order = 'XZY';
    hip.position.set(xOffset, 0.70, 0);
    hip.add(new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), matJoint));

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.048, thighLen, 10), matAccent);
    thigh.position.y = -thighLen / 2;
    thigh.castShadow = true;
    hip.add(thigh);

    // Positive knee rotation.x bends the lower leg backward
    const knee = new THREE.Group();
    knee.position.y = -thighLen;
    knee.add(new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), matJoint));
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.038, shinLen, 10), matBody);
    shin.position.y = -shinLen / 2;
    shin.castShadow = true;
    knee.add(shin);

    const ankle = new THREE.Group();
    ankle.position.y = -shinLen;
    ankle.add(new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), matJoint));

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.048, 0.17), matShoe);
    foot.position.set(0, -0.018, 0.055);
    foot.castShadow = true;
    ankle.add(foot);
    knee.add(ankle);

    body.add(hip);
    return { hip, knee, ankle };
  };

  // True RIGHT side is -X and LEFT side is +X when facing +Z
  const rightArm = createArm(-0.15);
  const leftArm = createArm(0.15);
  const rightLeg = createLeg(-0.09);
  const leftLeg = createLeg(0.09);

  return { root, rig, bodyPivot, activeRing, leftArm, rightArm, leftLeg, rightLeg };
}

// Analytical 2-bone Sepak Sila leg IK (hip XZY + knee X + torso yaw).
// Target is in player-local space (origin at feet, facing +Z, Right = -X, Left = +X).
// Automatically pivots torso toward the ball and opens the right knee so the flat instep
// physically reaches any ball inside the assist ring (front, sides, behind, low, or high).
export function solveSepakSilaIK(targetLocal) {
  const L1 = 0.35;      // thigh length
  const L2 = 0.31;      // shin length
  const HIP_X = -0.09;  // right hip X in local space
  const HIP_Y = 0.70;   // right hip Y in local space

  const tx = targetLocal.x;
  const ty = targetLocal.y;
  const tz = targetLocal.z;

  const horiz = Math.hypot(tx, tz);
  const aimYaw = horiz > 0.05 ? Math.atan2(tx, tz) : 0;

  // Clamped reachable point directly ahead in the yaw-aligned vertical plane
  const fZ = clamp(horiz, 0.14, 0.72);
  const fY = clamp(ty, 0.14, 1.30);

  // Aim ankle slightly under/behind ball center so the shoe instep contacts the ball cleanly
  const gx = 0 - HIP_X;
  const gy = (fY - 0.04) - HIP_Y;
  const gz = fZ - 0.04;

  const D = Math.hypot(gx, gy, gz);
  const Dclamped = clamp(D, 0.20, L1 + L2 - 0.015);
  const invD = 1 / Math.max(1e-6, D);
  const ugx = gx * invD;
  const ugy = gy * invD;
  const ugz = gz * invD;

  // Law of cosines for knee bend & thigh-to-chord angle
  const cosK = clamp((L1 * L1 + L2 * L2 - Dclamped * Dclamped) / (2 * L1 * L2), -1, 1);
  const kneeX = Math.PI - Math.acos(cosK);
  const cosA = clamp((L1 * L1 + Dclamped * Dclamped - L2 * L2) / (2 * L1 * Dclamped), -1, 1);
  const alpha = Math.acos(cosA);

  // Project preferred Sepak Sila knee pole (outward to player's RIGHT = -X, slightly down)
  const prefX = -1.0, prefY = -0.20, prefZ = 0.0;
  const dot = prefX * ugx + prefY * ugy + prefZ * ugz;
  let pkx = prefX - dot * ugx;
  let pky = prefY - dot * ugy;
  let pkz = prefZ - dot * ugz;
  const pkLen = Math.hypot(pkx, pky, pkz);
  if (pkLen < 1e-4) {
    pkx = -1; pky = 0; pkz = 0;
  } else {
    pkx /= pkLen; pky /= pkLen; pkz /= pkLen;
  }

  // Construct orthonormal hip rotation basis [X_loc, Y_loc, Z_loc]
  const ca = Math.cos(alpha);
  const sa = Math.sin(alpha);
  const yx = -(ca * ugx + sa * pkx);
  const yy = -(ca * ugy + sa * pky);
  const yz = -(ca * ugz + sa * pkz);

  const zx = -sa * ugx + ca * pkx;
  const zy = -sa * ugy + ca * pky;
  const zz = -sa * ugz + ca * pkz;

  // X_loc = Y_loc x Z_loc
  const xx = yy * zz - yz * zy;

  // Extract intrinsic Euler 'XZY' (R = Rx * Rz * Ry)
  const hipZ = Math.asin(clamp(-yx, -1, 1));
  const cz = Math.cos(hipZ);
  let hipX, hipY;
  if (Math.abs(cz) > 1e-4) {
    hipX = Math.atan2(yz, yy);
    hipY = Math.atan2(zx, xx);
  } else {
    hipX = Math.atan2(-zy, zz);
    hipY = 0;
  }

  return { aimYaw, hipX, hipY, hipZ, kneeX, ankleX: -0.15 };
}

// Compute exact joint angles for a given actionType at normalized phase (0 -> 1)
export function applyActionPose(p, actionType, rawPhase, params = DEFAULT_ANIM_PARAMS) {
  const phase = clamp(rawPhase, 0, 1);
  const snap = Math.sin(phase * Math.PI);
  const pivot = p.bodyPivot || p.rig;

  if (actionType === 'roll_spike') {
    // Authentic 4-phase Sepak Takraw Roll Spike (Libas Gulung):
    // 1) 0.00-0.25 Takeoff & Scissor Windup (left leg drives up first, right leg cocks back)
    // 2) 0.25-0.52 Scissor Switch & Overhead Whip Impact (back faces floor, right leg whips straight UP, left splits DOWN)
    // 3) 0.52-0.85 Barrel Roll ("gulung") over shoulders into forward landing crouch
    // 4) 0.85-1.00 Stand up recovery back to ready stance
    const a = params.roll_spike || DEFAULT_ANIM_PARAMS.roll_spike;
    const fullTurn = Math.PI * 2 * a.spinTurns;
    const flipDir = a.spinTurns > 0 ? -1 : 1; // -1.0 default rolls backward (negative X)
    const impactX = a.impactPitch * flipDir;
    const windupX = impactX * 0.74;
    const landX = a.spinTurns === 0 ? 0 : fullTurn + a.crouchPitch * flipDir;
    const endX = fullTurn;

    let rx, ry, rz;
    let rHipX, rKnee, rAnkle;
    let lHipX, lKnee, lAnkle;
    let lArmX, lElbow, rArmX, rElbow;
    let hipTwistBlend = 0;

    if (phase < 0.25) {
      const t = smoothstep(phase / 0.25);
      rx = lerp(0, windupX, t);
      ry = lerp(0, a.rigYaw * 0.65, t);
      rz = lerp(0, a.rigRoll * 0.60, t);

      rHipX = lerp(-0.06, a.rHipCock, t);
      rKnee = lerp(0.12, a.rKneeCock, t);
      rAnkle = lerp(-0.06, a.rAnkle * 0.5, t);

      lHipX = lerp(-0.06, a.lHipDrive, t);
      lKnee = lerp(0.12, a.lKneeDrive, t);
      lAnkle = lerp(-0.06, a.lAnkle, t);

      lArmX = lerp(0.08, -2.25, t);
      lElbow = lerp(-0.42, -0.35, t);
      rArmX = lerp(0.08, -2.10, t);
      rElbow = lerp(-0.42, -0.35, t);
      hipTwistBlend = t * 0.5;
    } else if (phase < 0.52) {
      const t = smoothstep((phase - 0.25) / 0.27);
      rx = lerp(windupX, impactX, t);
      ry = lerp(a.rigYaw * 0.65, a.rigYaw, t);
      rz = lerp(a.rigRoll * 0.60, a.rigRoll, t);

      rHipX = lerp(a.rHipCock, a.rHipKick, t);
      rKnee = lerp(a.rKneeCock, a.rKneeKick, t);
      rAnkle = lerp(a.rAnkle * 0.5, a.rAnkle, t);

      lHipX = lerp(a.lHipDrive, a.lHipSplit, t);
      lKnee = lerp(a.lKneeDrive, a.lKneeSplit, t);
      lAnkle = a.lAnkle;

      lArmX = lerp(-2.25, a.lArm, t);
      lElbow = lerp(-0.35, a.lElbow ?? -0.45, t);
      rArmX = lerp(-2.10, a.rArm, t);
      rElbow = lerp(-0.35, a.rElbow ?? -0.85, t);
      hipTwistBlend = lerp(0.5, 1.0, t);
    } else if (phase < 0.85) {
      const t = smoothstep((phase - 0.52) / 0.33);
      rx = lerp(impactX, landX, t);
      ry = lerp(a.rigYaw, a.rigYaw * 0.2, t);
      rz = lerp(a.rigRoll, -a.rigRoll * 0.45, t);

      rHipX = lerp(a.rHipKick, -0.58, t);
      rKnee = lerp(a.rKneeKick, 0.92, t);
      rAnkle = lerp(a.rAnkle, -0.18, t);

      lHipX = lerp(a.lHipSplit, -0.52, t);
      lKnee = lerp(a.lKneeSplit, 0.88, t);
      lAnkle = lerp(a.lAnkle, -0.18, t);

      lArmX = lerp(a.lArm, -0.95, t);
      lElbow = lerp(a.lElbow ?? -0.45, -0.40, t);
      rArmX = lerp(a.rArm, -0.95, t);
      rElbow = lerp(a.rElbow ?? -0.85, -0.40, t);
      hipTwistBlend = lerp(1.0, 0.0, t);
    } else {
      const t = smoothstep((phase - 0.85) / 0.15);
      rx = lerp(landX, endX, t);
      ry = lerp(a.rigYaw * 0.2, 0, t);
      rz = lerp(-a.rigRoll * 0.45, 0, t);

      rHipX = lerp(-0.58, -0.06, t);
      rKnee = lerp(0.92, 0.12, t);
      rAnkle = lerp(-0.18, -0.06, t);

      lHipX = lerp(-0.52, -0.06, t);
      lKnee = lerp(0.88, 0.12, t);
      lAnkle = lerp(-0.18, -0.06, t);

      lArmX = lerp(-0.95, 0.08, t);
      lElbow = lerp(-0.40, -0.42, t);
      rArmX = lerp(-0.95, 0.08, t);
      rElbow = lerp(-0.40, -0.42, t);
      hipTwistBlend = 0;
    }

    pivot.rotation.x = rx;
    pivot.rotation.y = ry;
    pivot.rotation.z = rz;

    p.rightLeg.hip.rotation.x = rHipX;
    p.rightLeg.hip.rotation.y = hipTwistBlend * (a.rHipYaw || 0);
    p.rightLeg.hip.rotation.z = hipTwistBlend * (a.rHipRoll || 0);
    p.rightLeg.knee.rotation.x = rKnee;
    p.rightLeg.ankle.rotation.x = rAnkle;

    p.leftLeg.hip.rotation.x = lHipX;
    p.leftLeg.hip.rotation.y = hipTwistBlend * (a.lHipYaw || 0);
    p.leftLeg.hip.rotation.z = hipTwistBlend * (a.lHipRoll || 0);
    p.leftLeg.knee.rotation.x = lKnee;
    p.leftLeg.ankle.rotation.x = lAnkle;

    p.leftArm.shoulder.rotation.x = lArmX;
    p.leftArm.shoulder.rotation.z = 0.24;
    p.leftArm.elbow.rotation.x = lElbow;
    p.rightArm.shoulder.rotation.x = rArmX;
    p.rightArm.shoulder.rotation.z = -0.24;
    p.rightArm.elbow.rotation.x = rElbow;
  } else if (actionType === 'block') {
    const a = params.block || DEFAULT_ANIM_PARAMS.block;
    pivot.rotation.x = ease(pivot.rotation.x, a.rigPitch, 0.3);
    pivot.rotation.y = snap * a.rigYaw;
    pivot.rotation.z = ease(pivot.rotation.z, 0, 0.3);

    p.leftLeg.hip.rotation.x = a.lHip;
    p.leftLeg.hip.rotation.y = a.lHipYaw || 0;
    p.leftLeg.hip.rotation.z = a.lHipRoll || 0;
    p.leftLeg.knee.rotation.x = a.lKnee;
    p.leftLeg.ankle.rotation.x = a.lAnkle;

    p.rightLeg.hip.rotation.x = a.rHip;
    p.rightLeg.hip.rotation.y = a.rHipYaw || 0;
    p.rightLeg.hip.rotation.z = a.rHipRoll || 0;
    p.rightLeg.knee.rotation.x = a.rKnee;
    p.rightLeg.ankle.rotation.x = a.rAnkle;

    p.leftArm.shoulder.rotation.x = a.lArm;
    p.leftArm.shoulder.rotation.z = 0.08;
    p.leftArm.elbow.rotation.x = a.lElbow ?? -1.15;
    p.rightArm.shoulder.rotation.x = a.rArm;
    p.rightArm.shoulder.rotation.z = -0.08;
    p.rightArm.elbow.rotation.x = a.rElbow ?? -1.15;
  } else if (actionType === 'heading') {
    const a = params.heading || DEFAULT_ANIM_PARAMS.heading;
    pivot.rotation.x = snap * a.rigPitch;
    pivot.rotation.y = ease(pivot.rotation.y, 0, 0.3);
    pivot.rotation.z = ease(pivot.rotation.z, 0, 0.3);

    p.leftLeg.hip.rotation.x = a.lHip;
    p.leftLeg.hip.rotation.y = a.lHipYaw || 0;
    p.leftLeg.hip.rotation.z = a.lHipRoll || 0;
    p.leftLeg.knee.rotation.x = a.lKnee;
    p.leftLeg.ankle.rotation.x = a.lAnkle || 0;

    p.rightLeg.hip.rotation.x = a.rHip;
    p.rightLeg.hip.rotation.y = a.rHipYaw || 0;
    p.rightLeg.hip.rotation.z = a.rHipRoll || 0;
    p.rightLeg.knee.rotation.x = a.rKnee;
    p.rightLeg.ankle.rotation.x = a.rAnkle || 0;

    p.leftArm.shoulder.rotation.x = a.lArm;
    p.leftArm.shoulder.rotation.z = 0.14;
    p.leftArm.elbow.rotation.x = a.lElbow ?? -0.95;
    p.rightArm.shoulder.rotation.x = a.rArm;
    p.rightArm.shoulder.rotation.z = -0.14;
    p.rightArm.elbow.rotation.x = a.rElbow ?? -0.95;
  } else if (actionType === 'sepak_sila') {
    const a = params.sepak_sila || DEFAULT_ANIM_PARAMS.sepak_sila;

    if (p.kickTargetLocal) {
      // Dynamic auto-aim Sepak Sila: body & right leg automatically reach exact ball spot
      const ik = solveSepakSilaIK(p.kickTargetLocal);
      pivot.rotation.x = 0.06 * snap;
      pivot.rotation.y = ik.aimYaw * snap;
      pivot.rotation.z = 0;

      p.rightLeg.hip.rotation.x = lerp(-0.06, ik.hipX, snap);
      p.rightLeg.hip.rotation.y = lerp(0, ik.hipY, snap);
      p.rightLeg.hip.rotation.z = lerp(0, ik.hipZ, snap);
      p.rightLeg.knee.rotation.x = lerp(0.12, ik.kneeX, snap);
      p.rightLeg.ankle.rotation.x = lerp(-0.06, ik.ankleX, snap);

      p.leftLeg.hip.rotation.x = lerp(-0.06, a.lHip, snap);
      p.leftLeg.hip.rotation.y = 0;
      p.leftLeg.hip.rotation.z = 0;
      p.leftLeg.knee.rotation.x = lerp(0.12, a.lKnee, snap);
      p.leftLeg.ankle.rotation.x = lerp(-0.06, a.lAnkle, snap);
    } else {
      pivot.rotation.x = a.rigPitch * snap;
      pivot.rotation.y = ease(pivot.rotation.y, 0, 0.3);
      pivot.rotation.z = ease(pivot.rotation.z, 0, 0.3);

      p.rightLeg.hip.rotation.x = a.rHipBase + snap * a.rHipSnap;
      p.rightLeg.hip.rotation.y = snap * (a.rHipYaw || 0);
      p.rightLeg.hip.rotation.z = snap * (a.rHipRoll || 0);
      p.rightLeg.knee.rotation.x = a.rKneeBase + snap * a.rKneeSnap;
      p.rightLeg.ankle.rotation.x = a.rAnkle;

      p.leftLeg.hip.rotation.x = a.lHip;
      p.leftLeg.hip.rotation.y = a.lHipYaw || 0;
      p.leftLeg.hip.rotation.z = a.lHipRoll || 0;
      p.leftLeg.knee.rotation.x = a.lKnee;
      p.leftLeg.ankle.rotation.x = a.lAnkle;
    }

    p.leftArm.shoulder.rotation.x = a.lArm;
    p.leftArm.shoulder.rotation.z = 0.16;
    p.leftArm.elbow.rotation.x = a.lElbow ?? -0.85;
    p.rightArm.shoulder.rotation.x = a.rArm;
    p.rightArm.shoulder.rotation.z = -0.16;
    p.rightArm.elbow.rotation.x = a.rElbow ?? -0.85;
  } else {
    // 'serve_kick': low-ball sweep near the floor
    const a = params.serve_kick || DEFAULT_ANIM_PARAMS.serve_kick;
    pivot.rotation.x = a.rigPitch * snap;
    pivot.rotation.y = ease(pivot.rotation.y, 0, 0.3);
    pivot.rotation.z = ease(pivot.rotation.z, 0, 0.3);

    const rKnee = phase < 0.35
      ? lerp(a.rKneeStart, a.rKneeMid, phase / 0.35)
      : lerp(a.rKneeMid, a.rKneeEnd, (phase - 0.35) / 0.65);

    p.rightLeg.hip.rotation.x = a.rHipBase + snap * a.rHipSnap;
    p.rightLeg.hip.rotation.y = snap * (a.rHipYaw || 0);
    p.rightLeg.hip.rotation.z = snap * (a.rHipRoll || 0);
    p.rightLeg.knee.rotation.x = rKnee;
    p.rightLeg.ankle.rotation.x = a.rAnkleBase + snap * a.rAnkleSnap;

    p.leftLeg.hip.rotation.x = a.lHip;
    p.leftLeg.hip.rotation.y = a.lHipYaw || 0;
    p.leftLeg.hip.rotation.z = a.lHipRoll || 0;
    p.leftLeg.knee.rotation.x = a.lKnee;
    p.leftLeg.ankle.rotation.x = a.lAnkle;

    p.leftArm.shoulder.rotation.x = a.lArm;
    p.leftArm.shoulder.rotation.z = 0.14;
    p.leftArm.elbow.rotation.x = a.lElbow ?? -0.75;
    p.rightArm.shoulder.rotation.x = a.rArm;
    p.rightArm.shoulder.rotation.z = -0.14;
    p.rightArm.elbow.rotation.x = a.rElbow ?? -0.55;
  }

  return { phase, snap };
}

// Per-frame procedural animation controller for gameplay
export function updateMatchstickAnimation(p, dt, isMoving = false, params = DEFAULT_ANIM_PARAMS) {
  const pivot = p.bodyPivot || p.rig;

  if (p.actionTimer > 0) {
    p.actionTimer = Math.max(0, p.actionTimer - dt);
    p.kickAnim = p.actionTimer;
    const phase = clamp(1 - p.actionTimer / (p.actionDuration || 0.30), 0, 1);
    applyActionPose(p, p.actionType, phase, params);

    if (p.actionTimer === 0) {
      p.actionType = 'none';
      p.kickTargetLocal = null;
      p.rig.rotation.set(0, 0, 0);
      pivot.rotation.set(0, 0, 0);
    }
  } else if (p.rig.position.y > 0.08) {
    // Airborne tucked pose
    pivot.rotation.x = ease(pivot.rotation.x, 0, 0.25);
    pivot.rotation.y = ease(pivot.rotation.y, 0, 0.25);
    pivot.rotation.z = ease(pivot.rotation.z, 0, 0.25);

    p.leftLeg.hip.rotation.x = ease(p.leftLeg.hip.rotation.x, -0.45, 0.28);
    p.leftLeg.hip.rotation.y = ease(p.leftLeg.hip.rotation.y, 0, 0.28);
    p.leftLeg.hip.rotation.z = ease(p.leftLeg.hip.rotation.z, 0, 0.28);
    p.leftLeg.knee.rotation.x = ease(p.leftLeg.knee.rotation.x, 0.85, 0.28);
    p.leftLeg.ankle.rotation.x = ease(p.leftLeg.ankle.rotation.x, 0.22, 0.28);

    p.rightLeg.hip.rotation.x = ease(p.rightLeg.hip.rotation.x, -0.35, 0.28);
    p.rightLeg.hip.rotation.y = ease(p.rightLeg.hip.rotation.y, 0, 0.28);
    p.rightLeg.hip.rotation.z = ease(p.rightLeg.hip.rotation.z, 0, 0.28);
    p.rightLeg.knee.rotation.x = ease(p.rightLeg.knee.rotation.x, 0.78, 0.28);
    p.rightLeg.ankle.rotation.x = ease(p.rightLeg.ankle.rotation.x, 0.22, 0.28);

    p.leftArm.shoulder.rotation.x = ease(p.leftArm.shoulder.rotation.x, -0.75, 0.2);
    p.leftArm.shoulder.rotation.z = ease(p.leftArm.shoulder.rotation.z, 0.16, 0.2);
    p.leftArm.elbow.rotation.x = ease(p.leftArm.elbow.rotation.x, -0.90, 0.25);
    p.rightArm.shoulder.rotation.x = ease(p.rightArm.shoulder.rotation.x, -0.75, 0.2);
    p.rightArm.shoulder.rotation.z = ease(p.rightArm.shoulder.rotation.z, -0.16, 0.2);
    p.rightArm.elbow.rotation.x = ease(p.rightArm.elbow.rotation.x, -0.90, 0.25);
  } else if (isMoving) {
    // Walking / jogging cycle with natural bent-elbow arm pump
    pivot.rotation.x = ease(pivot.rotation.x, 0.05, 0.2);
    pivot.rotation.y = ease(pivot.rotation.y, 0, 0.25);
    pivot.rotation.z = ease(pivot.rotation.z, 0, 0.25);

    const sL = Math.sin(p.walkPhase);
    const sR = Math.sin(p.walkPhase + Math.PI);

    p.leftLeg.hip.rotation.x = sL * 0.52;
    p.leftLeg.hip.rotation.y = ease(p.leftLeg.hip.rotation.y, 0, 0.25);
    p.leftLeg.hip.rotation.z = ease(p.leftLeg.hip.rotation.z, 0, 0.25);
    p.leftLeg.knee.rotation.x = 0.08 + Math.max(0, -sL) * 0.68;
    p.leftLeg.ankle.rotation.x = -sL * 0.14;

    p.rightLeg.hip.rotation.x = sR * 0.52;
    p.rightLeg.hip.rotation.y = ease(p.rightLeg.hip.rotation.y, 0, 0.25);
    p.rightLeg.hip.rotation.z = ease(p.rightLeg.hip.rotation.z, 0, 0.25);
    p.rightLeg.knee.rotation.x = 0.08 + Math.max(0, -sR) * 0.68;
    p.rightLeg.ankle.rotation.x = -sR * 0.14;

    p.leftArm.shoulder.rotation.x = -sL * 0.48;
    p.leftArm.shoulder.rotation.z = ease(p.leftArm.shoulder.rotation.z, 0.08, 0.25);
    p.leftArm.elbow.rotation.x = -0.45 - Math.max(0, sL) * 0.45;

    p.rightArm.shoulder.rotation.x = -sR * 0.48;
    p.rightArm.shoulder.rotation.z = ease(p.rightArm.shoulder.rotation.z, -0.08, 0.25);
    p.rightArm.elbow.rotation.x = -0.45 - Math.max(0, sR) * 0.45;
  } else {
    // Relaxed athletic ready stance
    pivot.rotation.x = ease(pivot.rotation.x, 0, 0.2);
    pivot.rotation.y = ease(pivot.rotation.y, 0, 0.25);
    pivot.rotation.z = ease(pivot.rotation.z, 0, 0.25);

    p.leftLeg.hip.rotation.x = ease(p.leftLeg.hip.rotation.x, -0.06, 0.2);
    p.leftLeg.hip.rotation.y = ease(p.leftLeg.hip.rotation.y, 0, 0.2);
    p.leftLeg.hip.rotation.z = ease(p.leftLeg.hip.rotation.z, 0, 0.2);
    p.leftLeg.knee.rotation.x = ease(p.leftLeg.knee.rotation.x, 0.12, 0.2);
    p.leftLeg.ankle.rotation.x = ease(p.leftLeg.ankle.rotation.x, -0.06, 0.2);

    p.rightLeg.hip.rotation.x = ease(p.rightLeg.hip.rotation.x, -0.06, 0.2);
    p.rightLeg.hip.rotation.y = ease(p.rightLeg.hip.rotation.y, 0, 0.2);
    p.rightLeg.hip.rotation.z = ease(p.rightLeg.hip.rotation.z, 0, 0.2);
    p.rightLeg.knee.rotation.x = ease(p.rightLeg.knee.rotation.x, 0.12, 0.2);
    p.rightLeg.ankle.rotation.x = ease(p.rightLeg.ankle.rotation.x, -0.06, 0.2);

    p.leftArm.shoulder.rotation.x = ease(p.leftArm.shoulder.rotation.x, 0.08, 0.2);
    p.leftArm.shoulder.rotation.z = ease(p.leftArm.shoulder.rotation.z, 0.08, 0.2);
    p.leftArm.elbow.rotation.x = ease(p.leftArm.elbow.rotation.x, -0.42, 0.2);

    p.rightArm.shoulder.rotation.x = ease(p.rightArm.shoulder.rotation.x, 0.08, 0.2);
    p.rightArm.shoulder.rotation.z = ease(p.rightArm.shoulder.rotation.z, -0.08, 0.2);
    p.rightArm.elbow.rotation.x = ease(p.rightArm.elbow.rotation.x, -0.42, 0.2);
  }
}
