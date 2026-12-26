// =============================================================================
// matchstick-anim.js — Reusable 3D Matchstick Rig & Procedural Animation Library
// Used by both sepak-takraw-3d.html (main game) and animation-lab.html (tester)
// Note: ES module (.js) so any HTML page can import it cleanly offline.
// =============================================================================
import * as THREE from 'three';

const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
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
    duration: 0.52,
    spinTurns: 1.0, // 1.0 = full 360° flip
    rigYaw: -0.35,
    rigRoll: -0.22,
    rHipBase: -1.25,
    rHipSnap: -0.65,
    rHipYaw: 0.0,
    rHipRoll: 0.0,
    rKneeStart: 0.25,
    rKneeTuck: 1.15,
    rKneeSnap: 0.08,
    rKneeEnd: 0.72,
    rAnkle: -0.35,
    lHip: -0.45,
    lHipYaw: 0.0,
    lHipRoll: 0.0,
    lKnee: 1.05,
    lAnkle: 0.15,
    lArm: -1.10,
    lElbow: -0.95,
    rArm: 0.80,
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

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.58, 10), matBody);
  torso.position.y = 0.98;
  torso.castShadow = true;
  rig.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), matHead);
  head.position.y = 1.44;
  head.castShadow = true;
  rig.add(head);

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.022, 8, 18), matAccent);
  band.rotation.x = Math.PI / 2;
  band.position.y = 1.49;
  rig.add(band);

  const roleDotColor = role === 'striker' ? 0xfacc15 : (role === 'feeder' ? 0x4ade80 : 0xffffff);
  const roleDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 8, 8),
    new THREE.MeshBasicMaterial({ color: roleDotColor })
  );
  roleDot.position.set(0, 1.66, 0);
  rig.add(roleDot);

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

    rig.add(shoulder);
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

    rig.add(hip);
    return { hip, knee, ankle };
  };

  // True RIGHT side is -X and LEFT side is +X when facing +Z
  const rightArm = createArm(-0.15);
  const leftArm = createArm(0.15);
  const rightLeg = createLeg(-0.09);
  const leftLeg = createLeg(0.09);

  return { root, rig, activeRing, leftArm, rightArm, leftLeg, rightLeg };
}

// Compute exact joint angles for a given actionType at normalized phase (0 -> 1)
export function applyActionPose(p, actionType, rawPhase, params = DEFAULT_ANIM_PARAMS) {
  const phase = clamp(rawPhase, 0, 1);
  const snap = Math.sin(phase * Math.PI);

  if (actionType === 'roll_spike') {
    const a = params.roll_spike || DEFAULT_ANIM_PARAMS.roll_spike;
    p.rig.rotation.x = phase * Math.PI * 2 * a.spinTurns;
    p.rig.rotation.y = snap * a.rigYaw;
    p.rig.rotation.z = snap * a.rigRoll;

    const rKnee = phase < 0.30
      ? lerp(a.rKneeStart, a.rKneeTuck, phase / 0.30)
      : (phase < 0.65
        ? lerp(a.rKneeTuck, a.rKneeSnap, (phase - 0.30) / 0.35)
        : lerp(a.rKneeSnap, a.rKneeEnd, (phase - 0.65) / 0.35));

    p.rightLeg.hip.rotation.x = a.rHipBase + snap * a.rHipSnap;
    p.rightLeg.hip.rotation.y = snap * (a.rHipYaw || 0);
    p.rightLeg.hip.rotation.z = snap * (a.rHipRoll || 0);
    p.rightLeg.knee.rotation.x = rKnee;
    p.rightLeg.ankle.rotation.x = a.rAnkle;

    p.leftLeg.hip.rotation.x = a.lHip;
    p.leftLeg.hip.rotation.y = a.lHipYaw || 0;
    p.leftLeg.hip.rotation.z = a.lHipRoll || 0;
    p.leftLeg.knee.rotation.x = a.lKnee;
    p.leftLeg.ankle.rotation.x = a.lAnkle;

    p.leftArm.shoulder.rotation.x = a.lArm;
    p.leftArm.shoulder.rotation.z = 0.14;
    p.leftArm.elbow.rotation.x = a.lElbow ?? -0.85;
    p.rightArm.shoulder.rotation.x = a.rArm;
    p.rightArm.shoulder.rotation.z = -0.14;
    p.rightArm.elbow.rotation.x = a.rElbow ?? -0.85;
  } else if (actionType === 'block') {
    const a = params.block || DEFAULT_ANIM_PARAMS.block;
    p.rig.rotation.x = ease(p.rig.rotation.x, a.rigPitch, 0.3);
    p.rig.rotation.y = snap * a.rigYaw;
    p.rig.rotation.z = ease(p.rig.rotation.z, 0, 0.3);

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
    p.rig.rotation.x = snap * a.rigPitch;
    p.rig.rotation.y = ease(p.rig.rotation.y, 0, 0.3);
    p.rig.rotation.z = ease(p.rig.rotation.z, 0, 0.3);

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
    p.rig.rotation.x = a.rigPitch * snap;
    p.rig.rotation.y = ease(p.rig.rotation.y, 0, 0.3);
    p.rig.rotation.z = ease(p.rig.rotation.z, 0, 0.3);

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

    p.leftArm.shoulder.rotation.x = a.lArm;
    p.leftArm.shoulder.rotation.z = 0.16;
    p.leftArm.elbow.rotation.x = a.lElbow ?? -0.85;
    p.rightArm.shoulder.rotation.x = a.rArm;
    p.rightArm.shoulder.rotation.z = -0.16;
    p.rightArm.elbow.rotation.x = a.rElbow ?? -0.85;
  } else {
    // 'serve_kick': low-ball sweep near the floor
    const a = params.serve_kick || DEFAULT_ANIM_PARAMS.serve_kick;
    p.rig.rotation.x = a.rigPitch * snap;
    p.rig.rotation.y = ease(p.rig.rotation.y, 0, 0.3);
    p.rig.rotation.z = ease(p.rig.rotation.z, 0, 0.3);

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
  if (p.actionTimer > 0) {
    p.actionTimer = Math.max(0, p.actionTimer - dt);
    p.kickAnim = p.actionTimer;
    const phase = clamp(1 - p.actionTimer / (p.actionDuration || 0.30), 0, 1);
    applyActionPose(p, p.actionType, phase, params);

    if (p.actionTimer === 0) {
      p.actionType = 'none';
      p.rig.rotation.set(0, 0, 0);
    }
  } else if (p.rig.position.y > 0.08) {
    // Airborne tucked pose
    p.rig.rotation.x = ease(p.rig.rotation.x, 0, 0.25);
    p.rig.rotation.y = ease(p.rig.rotation.y, 0, 0.25);
    p.rig.rotation.z = ease(p.rig.rotation.z, 0, 0.25);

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
    p.rig.rotation.x = ease(p.rig.rotation.x, 0.05, 0.2);
    p.rig.rotation.y = ease(p.rig.rotation.y, 0, 0.25);
    p.rig.rotation.z = ease(p.rig.rotation.z, 0, 0.25);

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
    p.rig.rotation.x = ease(p.rig.rotation.x, 0, 0.2);
    p.rig.rotation.y = ease(p.rig.rotation.y, 0, 0.25);
    p.rig.rotation.z = ease(p.rig.rotation.z, 0, 0.25);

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
