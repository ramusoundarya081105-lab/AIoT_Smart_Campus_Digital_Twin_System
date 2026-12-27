import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Camera,
  Droplets,
  Eye,
  EyeOff,
  Home,
  Lightbulb,
  RotateCcw,
  Thermometer,
  Users,
  AlertTriangle,
  WifiOff,
  X,
  Building2,
} from 'lucide-react';
import { formatRelativeAge } from '../utils/formatters';

const CAMERA_PRESETS = {
  overview: {
    pos: new THREE.Vector3(0, 14.5, 19.5),
    target: new THREE.Vector3(0, 1.2, -0.6),
    label: 'Overview',
  },
  'classroom-1': {
    pos: new THREE.Vector3(-10.5, 6.8, 8.8),
    target: new THREE.Vector3(-5.5, 1.5, 0.2),
    label: 'Classroom 1',
  },
  'classroom-2': {
    pos: new THREE.Vector3(10.5, 6.8, 8.8),
    target: new THREE.Vector3(5.5, 1.5, 0.2),
    label: 'Classroom 2',
  },
  'water-tank': {
    pos: new THREE.Vector3(5.2, 6.6, -0.2),
    target: new THREE.Vector3(0, 3.8, -5.8),
    label: 'Water Tank',
  },
};

function makeLabelSprite(title, subtitle, accentColor = '#2563eb', badgeBg = 'rgba(255,255,255,0.95)') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 148;
  const ctx = canvas.getContext('2d');

  drawBadgeCanvas(ctx, canvas.width, canvas.height, title, subtitle, accentColor, badgeBg);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(4.1, 1.18, 1);
  sprite.renderOrder = 20;
  sprite.userData = { canvas, ctx, texture, lastKey: `${title}|${subtitle}|${accentColor}` };
  return sprite;
}

function drawBadgeCanvas(ctx, w, h, title, subtitle, accentColor, badgeBg = 'rgba(255,255,255,0.95)') {
  ctx.clearRect(0, 0, w, h);

  // Drop shadow pill
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = badgeBg;
  roundRect(ctx, 18, 14, w - 36, h - 38, 28);
  ctx.fill();
  ctx.restore();

  // Accent border
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 4;
  roundRect(ctx, 18, 14, w - 36, h - 38, 28);
  ctx.stroke();

  // Status dot
  ctx.beginPath();
  ctx.fillStyle = accentColor;
  ctx.arc(54, 52, 10, 0, Math.PI * 2);
  ctx.fill();

  // Title
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 32px Inter, system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 78, 53);

  // Subtitle
  ctx.fillStyle = accentColor;
  ctx.font = '600 24px Inter, system-ui, sans-serif';
  ctx.fillText(subtitle, 78, 92);

  // Pointer triangle
  ctx.beginPath();
  ctx.fillStyle = badgeBg;
  ctx.moveTo(w / 2 - 14, h - 24);
  ctx.lineTo(w / 2 + 14, h - 24);
  ctx.lineTo(w / 2, h - 6);
  ctx.closePath();
  ctx.fill();
}

function updateLabelSprite(sprite, title, subtitle, accentColor) {
  const key = `${title}|${subtitle}|${accentColor}`;
  if (sprite.userData.lastKey === key) return;
  const { ctx, canvas, texture } = sprite.userData;
  drawBadgeCanvas(ctx, canvas.width, canvas.height, title, subtitle, accentColor);
  texture.needsUpdate = true;
  sprite.userData.lastKey = key;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function createBuilding({
  id,
  x,
  z,
  accentHex,
  hasLiveSensors,
}) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.userData = { entityId: id };

  const W = 7.2;
  const D = 5.2;
  const H = 3.0;
  const T = 0.22; // wall thickness

  // Foundation slab
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(W + 0.65, 0.28, D + 0.65),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.75, metalness: 0.05 })
  );
  slab.position.y = 0.14;
  slab.receiveShadow = true;
  slab.castShadow = true;
  group.add(slab);

  // Interior floor
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(W - 0.15, 0.06, D - 0.15),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.8 })
  );
  floor.position.y = 0.29;
  floor.receiveShadow = true;
  group.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.68,
    metalness: 0.04,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.38,
    metalness: 0.12,
  });

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.12,
    metalness: 0.25,
    transparent: true,
    opacity: 0.42,
  });

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.5,
    metalness: 0.4,
  });

  // Back wall
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, T), wallMat);
  backWall.position.set(0, 0.28 + H / 2, -D / 2 + T / 2);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);

  // Left & Right walls (lower solid + window opening + upper lintel)
  [-1, 1].forEach((side) => {
    const wx = side * (W / 2 - T / 2);
    const lower = new THREE.Mesh(new THREE.BoxGeometry(T, 1.0, D), wallMat);
    lower.position.set(wx, 0.28 + 0.5, 0);
    lower.castShadow = true;
    lower.receiveShadow = true;
    group.add(lower);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(T, 0.72, D), wallMat);
    upper.position.set(wx, 0.28 + H - 0.36, 0);
    upper.castShadow = true;
    group.add(upper);

    // Side corner pillars
    [-1, 1].forEach((end) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(T, 1.28, 0.85), wallMat);
      pillar.position.set(wx, 0.28 + 1.0 + 0.64, end * (D / 2 - 0.425));
      pillar.castShadow = true;
      group.add(pillar);
    });

    // Side window pane + mullion
    const winPane = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.28, D - 1.7), glassMat);
    winPane.position.set(wx, 0.28 + 1.0 + 0.64, 0);
    group.add(winPane);

    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.28, 0.08), frameMat);
    mullion.position.set(wx, 0.28 + 1.0 + 0.64, 0);
    group.add(mullion);
  });

  // Front wall with doorway center-left & large panoramic window
  const frontZ = D / 2 - T / 2;
  // Left corner pillar
  const fLeft = new THREE.Mesh(new THREE.BoxGeometry(0.9, H, T), wallMat);
  fLeft.position.set(-W / 2 + 0.45, 0.28 + H / 2, frontZ);
  fLeft.castShadow = true;
  group.add(fLeft);

  // Header above door
  const doorTop = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.82, T), wallMat);
  doorTop.position.set(-W / 2 + 0.9 + 0.65, 0.28 + H - 0.41, frontZ);
  group.add(doorTop);

  // Door frame & wooden leaf
  const doorLeaf = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 2.12, 0.09),
    new THREE.MeshStandardMaterial({ color: 0xb07d52, roughness: 0.65 })
  );
  doorLeaf.position.set(-W / 2 + 0.9 + 0.65, 0.28 + 1.06, frontZ + 0.03);
  doorLeaf.castShadow = true;
  group.add(doorLeaf);

  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.82, 0.11), glassMat);
  doorGlass.position.set(-W / 2 + 0.9 + 0.65, 0.28 + 1.48, frontZ + 0.035);
  group.add(doorGlass);

  const doorHandle = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.22, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.25 })
  );
  doorHandle.position.set(-W / 2 + 0.9 + 1.08, 0.28 + 1.05, frontZ + 0.08);
  group.add(doorHandle);

  // Entrance awning
  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.95), accentMat);
  awning.position.set(-W / 2 + 0.9 + 0.65, 0.28 + 2.34, frontZ + 0.5);
  awning.castShadow = true;
  group.add(awning);

  // Occupancy indicator strip on front awning
  const occStripMat = new THREE.MeshStandardMaterial({
    color: hasLiveSensors ? 0x94a3b8 : 0x94a3b8,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.3,
  });
  const occStrip = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.09, 0.08), occStripMat);
  occStrip.position.set(-W / 2 + 0.9 + 0.65, 0.28 + 2.36, frontZ + 0.96);
  group.add(occStrip);

  // Middle pillar between door and window
  const fMid = new THREE.Mesh(new THREE.BoxGeometry(0.55, H, T), wallMat);
  fMid.position.set(-W / 2 + 2.2 + 0.275, 0.28 + H / 2, frontZ);
  fMid.castShadow = true;
  group.add(fMid);

  // Front window low wall & upper lintel
  const winWidth = 3.7;
  const winCenterX = W / 2 - 0.75 - winWidth / 2;
  const fWinLow = new THREE.Mesh(new THREE.BoxGeometry(winWidth, 0.95, T), wallMat);
  fWinLow.position.set(winCenterX, 0.28 + 0.475, frontZ);
  fWinLow.castShadow = true;
  group.add(fWinLow);

  const fWinTop = new THREE.Mesh(new THREE.BoxGeometry(winWidth, 0.72, T), wallMat);
  fWinTop.position.set(winCenterX, 0.28 + H - 0.36, frontZ);
  group.add(fWinTop);

  // Front window glass + mullions
  const fWinGlass = new THREE.Mesh(new THREE.BoxGeometry(winWidth, 1.33, 0.05), glassMat);
  fWinGlass.position.set(winCenterX, 0.28 + 0.95 + 0.665, frontZ);
  group.add(fWinGlass);

  [-0.92, 0, 0.92].forEach((ox) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.33, 0.11), frameMat);
    m.position.set(winCenterX + ox, 0.28 + 0.95 + 0.665, frontZ);
    group.add(m);
  });

  // Right corner pillar
  const fRight = new THREE.Mesh(new THREE.BoxGeometry(0.75, H, T), wallMat);
  fRight.position.set(W / 2 - 0.375, 0.28 + H / 2, frontZ);
  fRight.castShadow = true;
  group.add(fRight);

  // Whiteboard on back wall
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 1.3, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 })
  );
  board.position.set(0, 0.28 + 1.55, -D / 2 + T + 0.04);
  group.add(board);
  const boardFrame = new THREE.Mesh(
    new THREE.BoxGeometry(3.52, 1.42, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 })
  );
  boardFrame.position.set(0, 0.28 + 1.55, -D / 2 + T + 0.02);
  group.add(boardFrame);

  // Teacher Desk
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xc89d6c, roughness: 0.6 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.35 });
  const tDesk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.72), woodMat);
  tDesk.position.set(0, 0.28 + 0.72, -1.45);
  group.add(tDesk);
  const tDeskFront = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.66, 0.06), legMat);
  tDeskFront.position.set(0, 0.28 + 0.36, -1.16);
  group.add(tDeskFront);

  // Student Desks, Chairs & Avatar slots (6 seats: 3 cols x 2 rows)
  const studentAvatars = [];
  const deskPositions = [
    [-1.85, 0.05],
    [0.0, 0.05],
    [1.85, 0.05],
    [-1.85, 1.25],
    [0.0, 1.25],
    [1.85, 1.25],
  ];

  deskPositions.forEach(([dx, dz], idx) => {
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.07, 0.58), woodMat);
    deskTop.position.set(dx, 0.28 + 0.65, dz);
    deskTop.castShadow = true;
    group.add(deskTop);

    [-0.48, 0.48].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.65, 0.48), legMat);
      leg.position.set(dx + lx, 0.28 + 0.325, dz);
      group.add(leg);
    });

    // Chair seat & backrest
    const seat = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.06, 0.44),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.55 })
    );
    seat.position.set(dx, 0.28 + 0.42, dz + 0.45);
    group.add(seat);

    const chairBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.42, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.55 })
    );
    chairBack.position.set(dx, 0.28 + 0.63, dz + 0.64);
    group.add(chairBack);

    // Stylized student silhouette (toggled by real student count on Classroom 1)
    if (hasLiveSensors) {
      const avatar = new THREE.Group();
      avatar.position.set(dx, 0.28 + 0.46, dz + 0.42);
      const shirtColors = [0x0ea5e9, 0x6366f1, 0x10b981, 0x2563eb, 0x0284c7, 0x14b8a6];
      const torso = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.2, 0.48, 12),
        new THREE.MeshStandardMaterial({ color: shirtColors[idx % shirtColors.length], roughness: 0.6 })
      );
      torso.position.y = 0.24;
      avatar.add(torso);

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.145, 14, 14),
        new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.7 })
      );
      head.position.y = 0.62;
      avatar.add(head);

      avatar.visible = false;
      group.add(avatar);
      studentAvatars.push(avatar);
    }
  });

  // Ceiling LED Light Panels (mounted to interior crossbeams so visible during cutaway!)
  const ledPanels = [];
  const ledPositions = [
    [-1.65, -0.55],
    [1.65, -0.55],
    [-1.65, 1.05],
    [1.65, 1.05],
  ];
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.6 });
  [-0.55, 1.05].forEach((bz) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(W - 0.5, 0.06, 0.12), beamMat);
    beam.position.set(0, 0.28 + H - 0.16, bz);
    group.add(beam);
  });

  ledPositions.forEach(([lx, lz]) => {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0xffe57f,
      emissiveIntensity: 0,
      roughness: 0.25,
    });
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.48), mat);
    panel.position.set(lx, 0.28 + H - 0.2, lz);
    group.add(panel);
    ledPanels.push(mat);
  });

  // Interior illumination lights (activated when ESP32 light === "ON")
  let interiorLights = [];
  if (hasLiveSensors) {
    [-1.6, 1.6].forEach((lx) => {
      const pLight = new THREE.PointLight(0xfff1a8, 0, 10, 1.5);
      pLight.position.set(lx, 0.28 + H - 0.45, 0.25);
      group.add(pLight);
      interiorLights.push(pLight);
    });
  }

  // Removable Roof Group (for Cutaway mode)
  const roofGroup = new THREE.Group();
  const roofBaseY = 0.28 + H + 0.12;
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.55,
    transparent: true,
    opacity: 0.94,
  });
  const roofPlate = new THREE.Mesh(new THREE.BoxGeometry(W + 0.35, 0.22, D + 0.35), roofMat);
  roofPlate.position.y = roofBaseY;
  roofPlate.castShadow = true;
  roofPlate.receiveShadow = true;
  roofGroup.add(roofPlate);

  // Accent parapet band
  const band = new THREE.Mesh(new THREE.BoxGeometry(W + 0.45, 0.16, D + 0.45), accentMat);
  band.position.y = roofBaseY + 0.12;
  roofGroup.add(band);

  // Translucent skylight on roof so lights glow through even with roof ON!
  const skylightMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0xfff3b0,
    emissiveIntensity: 0,
    roughness: 0.15,
    transparent: true,
    opacity: 0.52,
  });
  const skylight = new THREE.Mesh(new THREE.BoxGeometry(W - 1.9, 0.08, D - 1.9), skylightMat);
  skylight.position.y = roofBaseY + 0.22;
  roofGroup.add(skylight);

  group.add(roofGroup);

  // Selection highlight ring around building base
  const ringMat = new THREE.MeshBasicMaterial({
    color: accentHex,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
  });
  const selectRing = new THREE.Mesh(
    new THREE.RingGeometry(4.45, 4.78, 48),
    ringMat
  );
  selectRing.rotation.x = -Math.PI / 2;
  selectRing.position.y = 0.04;
  group.add(selectRing);

  // Floating Label Sprite
  const label = makeLabelSprite(
    hasLiveSensors ? 'Classroom 1' : 'Classroom 2',
    hasLiveSensors ? 'Connecting...' : 'Sensor Not Connected',
    hasLiveSensors ? '#2563eb' : '#64748b'
  );
  label.position.set(0, 5.15, 0);
  group.add(label);

  // Tag all descendant meshes for raycasting
  group.traverse((obj) => {
    if (obj.isMesh) {
      obj.userData.entityId = id;
    }
  });

  return {
    group,
    roofGroup,
    roofBaseY,
    roofMat,
    skylightMat,
    ledPanels,
    interiorLights,
    occStripMat,
    studentAvatars,
    selectRing,
    ringMat,
    label,
  };
}

function createWaterTower() {
  const group = new THREE.Group();
  group.position.set(0, 0, -5.8);
  group.userData = { entityId: 'water-tank' };

  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.55 });
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.4 });

  // Base pad
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.55, 0.28, 32), concreteMat);
  pad.position.y = 0.14;
  pad.receiveShadow = true;
  group.add(pad);

  // 4 Support Legs
  const legAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
  const legTopY = 2.65;
  legAngles.forEach((a) => {
    const lx = Math.cos(a) * 1.38;
    const lz = Math.sin(a) * 1.38;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, legTopY, 12), steelMat);
    leg.position.set(lx, 0.28 + legTopY / 2, lz);
    leg.castShadow = true;
    group.add(leg);
  });

  // Cross braces
  [1.05, 2.05].forEach((by) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.05, 8, 4), steelMat);
    ring.rotation.x = Math.PI / 2;
    ring.rotation.z = Math.PI / 4;
    ring.position.y = by;
    group.add(ring);
  });

  // Platform deck
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 0.18, 32), steelMat);
  deck.position.y = 0.28 + legTopY;
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  // Safety guardrail
  const rail = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.04, 8, 36), steelMat);
  rail.rotation.x = Math.PI / 2;
  rail.position.y = 0.28 + legTopY + 0.45;
  group.add(rail);

  // Tank inner dimensions
  const tankRadius = 1.56;
  const tankHeight = 3.0;
  const tankBottomY = 0.28 + legTopY + 0.09;

  // Translucent glass outer shell
  const shellMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    roughness: 0.12,
    metalness: 0.05,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(tankRadius, tankRadius, tankHeight, 36, 1, true),
    shellMat
  );
  shell.position.y = tankBottomY + tankHeight / 2;
  group.add(shell);

  // Graduation rings (20% critical red ring, 50%, 80% subtle rings)
  const lowRing = new THREE.Mesh(
    new THREE.TorusGeometry(tankRadius + 0.025, 0.032, 8, 42),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.25 })
  );
  lowRing.rotation.x = Math.PI / 2;
  lowRing.position.y = tankBottomY + tankHeight * 0.2;
  group.add(lowRing);

  [0.5, 0.8].forEach((frac) => {
    const gr = new THREE.Mesh(
      new THREE.TorusGeometry(tankRadius + 0.015, 0.018, 6, 42),
      new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.4 })
    );
    gr.rotation.x = Math.PI / 2;
    gr.position.y = tankBottomY + tankHeight * frac;
    group.add(gr);
  });

  // Animated water volume cylinder (scaled smoothly along Y)
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.18,
    roughness: 0.15,
    metalness: 0.1,
    transparent: true,
    opacity: 0.84,
  });
  const waterGeo = new THREE.CylinderGeometry(tankRadius - 0.09, tankRadius - 0.09, tankHeight - 0.1, 32);
  // Shift geometry bottom to y=0 so scaling Y grows cleanly upward from tankBottomY
  waterGeo.translate(0, (tankHeight - 0.1) / 2, 0);
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = tankBottomY + 0.04;
  waterMesh.scale.y = 0.001;
  waterMesh.visible = false;
  group.add(waterMesh);

  // Subtle surface shimmer disk on top of water
  const waterCapMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.28,
    roughness: 0.08,
    transparent: true,
    opacity: 0.9,
  });
  const waterCap = new THREE.Mesh(new THREE.CircleGeometry(tankRadius - 0.09, 32), waterCapMat);
  waterCap.rotation.x = -Math.PI / 2;
  waterCap.visible = false;
  group.add(waterCap);

  // Top dome lid
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, tankRadius + 0.12, 0.42, 32),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.15 })
  );
  lid.position.y = tankBottomY + tankHeight + 0.21;
  lid.castShadow = true;
  group.add(lid);

  // HC-SR04 Ultrasonic sensor cap at top
  const sensorBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.22, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 })
  );
  sensorBox.position.y = tankBottomY + tankHeight + 0.48;
  group.add(sensorBox);

  // Outlet pipe going down to campus supply
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, tankBottomY, 12), pipeMat);
  pipe.position.set(0.42, tankBottomY / 2, 0.9);
  group.add(pipe);

  // Access ladder
  [-0.18, 0.18].forEach((lx) => {
    const railSide = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, tankBottomY + tankHeight, 6), steelMat);
    railSide.position.set(-1.62, (tankBottomY + tankHeight) / 2, lx);
    group.add(railSide);
  });
  for (let ry = 0.6; ry < tankBottomY + tankHeight; ry += 0.45) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.36, 6), steelMat);
    rung.rotation.x = Math.PI / 2;
    rung.position.set(-1.62, ry, 0);
    group.add(rung);
  }

  // Selection ring
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x0284c7,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const selectRing = new THREE.Mesh(new THREE.RingGeometry(2.65, 2.95, 42), ringMat);
  selectRing.rotation.x = -Math.PI / 2;
  selectRing.position.y = 0.05;
  group.add(selectRing);

  // Label sprite
  const label = makeLabelSprite('Water Tank', 'Connecting...', '#0284c7');
  label.position.set(0, 7.65, 0);
  group.add(label);

  group.traverse((obj) => {
    if (obj.isMesh) {
      obj.userData.entityId = 'water-tank';
    }
  });

  return {
    group,
    waterMesh,
    waterMat,
    waterCap,
    waterCapMat,
    tankBottomY,
    tankHeight,
    selectRing,
    ringMat,
    label,
  };
}

function createTree(x, z, scale = 1, colorHex = 0x52a868) {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.17, 1.05, 8),
    new THREE.MeshStandardMaterial({ color: 0x8b6240, roughness: 0.9 })
  );
  trunk.position.y = 0.525;
  trunk.castShadow = true;
  tree.add(trunk);

  const foliageMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.8 });
  const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 10), foliageMat);
  c1.position.set(0, 1.38, 0);
  c1.castShadow = true;
  tree.add(c1);

  const c2 = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 10, 8),
    new THREE.MeshStandardMaterial({ color: colorHex + 0x101808, roughness: 0.8 })
  );
  c2.position.set(0.32, 1.7, 0.18);
  c2.castShadow = true;
  tree.add(c2);

  const c3 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), foliageMat);
  c3.position.set(-0.34, 1.62, -0.15);
  c3.castShadow = true;
  tree.add(c3);

  return tree;
}

function createLampPost(x, z) {
  const lamp = new THREE.Group();
  lamp.position.set(x, 0, z);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.055, 1.9, 8),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.5 })
  );
  pole.position.y = 0.95;
  pole.castShadow = true;
  lamp.add(pole);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 12, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xbae6fd,
      emissiveIntensity: 0.35,
      roughness: 0.2,
    })
  );
  bulb.position.y = 1.95;
  lamp.add(bulb);
  return lamp;
}

export default function Campus3D({ snapshot, compact = false, nowMs = Date.now() }) {
  const containerRef = useRef(null);
  const [selectedId, setSelectedId] = useState(null);
  const [cutaway, setCutaway] = useState(true);
  const [activePreset, setActivePreset] = useState('overview');
  const [webglError, setWebglError] = useState(null);

  // Refs synced with latest React props so animation loop never re-creates scene
  const snapshotRef = useRef(snapshot);
  const cutawayRef = useRef(cutaway);
  const selectedIdRef = useRef(selectedId);
  const cameraGoalRef = useRef(null);
  const animatedWaterRef = useRef(0);

  useEffect(() => {
    snapshotRef.current = snapshot;
  }, [snapshot]);
  useEffect(() => {
    cutawayRef.current = cutaway;
  }, [cutaway]);
  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  const jumpToPreset = (presetKey) => {
    const p = CAMERA_PRESETS[presetKey];
    if (!p) return;
    setActivePreset(presetKey);
    cameraGoalRef.current = {
      pos: p.pos.clone(),
      target: p.target.clone(),
    };
    if (presetKey !== 'overview') {
      setSelectedId(presetKey);
    }
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (err) {
      setWebglError('WebGL is unavailable in this browser environment.');
      return;
    }

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 420;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.className = 'twin-canvas';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeaf4ff);
    scene.fog = new THREE.Fog(0xeaf4ff, 28, 62);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    camera.position.copy(CAMERA_PRESETS.overview.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(CAMERA_PRESETS.overview.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.minDistance = 6;
    controls.maxDistance = 36;
    controls.maxPolarAngle = Math.PI / 2 - 0.07;
    controls.update();

    // Cancel camera tween when user manually drags/zooms
    const handleControlStart = () => {
      cameraGoalRef.current = null;
    };
    controls.addEventListener('start', handleControlStart);

    // Lighting — soft bright architectural daylight
    const hemiLight = new THREE.HemisphereLight(0xf0f8ff, 0xbfd4b8, 1.0);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffaf0, 1.35);
    sunLight.position.set(14, 22, 16);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 55;
    sunLight.shadow.camera.left = -18;
    sunLight.shadow.camera.right = 18;
    sunLight.shadow.camera.top = 15;
    sunLight.shadow.camera.bottom = -15;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xbfdbfe, 0.45);
    rimLight.position.set(-14, 8, -12);
    scene.add(rimLight);

    // Architectural diorama plinth base
    const basePlinth = new THREE.Mesh(
      new THREE.BoxGeometry(24.5, 0.7, 17.5),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 })
    );
    basePlinth.position.set(0, -0.36, -0.8);
    basePlinth.receiveShadow = true;
    scene.add(basePlinth);

    const grassSurface = new THREE.Mesh(
      new THREE.BoxGeometry(23.9, 0.08, 16.9),
      new THREE.MeshStandardMaterial({ color: 0x9fd392, roughness: 0.92 })
    );
    grassSurface.position.set(0, -0.02, -0.8);
    grassSurface.receiveShadow = true;
    scene.add(grassSurface);

    // Subtle soft surrounding floor grid
    const gridHelper = new THREE.GridHelper(64, 48, 0xc7dcf5, 0xdbeafe);
    gridHelper.position.y = -0.72;
    scene.add(gridHelper);

    // Paved Campus Pathways
    const pathMat = new THREE.MeshStandardMaterial({ color: 0xe6eaf0, roughness: 0.85 });
    const mainWalk = new THREE.Mesh(new THREE.BoxGeometry(19.2, 0.06, 2.2), pathMat);
    mainWalk.position.set(0, 0.03, 4.3);
    mainWalk.receiveShadow = true;
    scene.add(mainWalk);

    const centerWalk = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.06, 10.6), pathMat);
    centerWalk.position.set(0, 0.03, -0.3);
    centerWalk.receiveShadow = true;
    scene.add(centerWalk);

    const c1Path = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 2.6), pathMat);
    c1Path.position.set(-5.5, 0.03, 3.2);
    c1Path.receiveShadow = true;
    scene.add(c1Path);

    const c2Path = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 2.6), pathMat);
    c2Path.position.set(5.5, 0.03, 3.2);
    c2Path.receiveShadow = true;
    scene.add(c2Path);

    // Central courtyard planter
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.25, 0.08, 32),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.75 })
    );
    plaza.position.set(0, 0.04, 0.35);
    plaza.receiveShadow = true;
    scene.add(plaza);

    const planterRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.0, 0.32, 24),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.8 })
    );
    planterRing.position.set(0, 0.18, 0.35);
    planterRing.castShadow = true;
    scene.add(planterRing);

    const planterSoil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.82, 0.82, 0.34, 24),
      new THREE.MeshStandardMaterial({ color: 0x6ea862, roughness: 0.95 })
    );
    planterSoil.position.set(0, 0.18, 0.35);
    scene.add(planterSoil);

    const courtyardShrub = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0x4fa866, roughness: 0.8 })
    );
    courtyardShrub.position.set(0, 0.56, 0.35);
    courtyardShrub.castShadow = true;
    scene.add(courtyardShrub);

    // Create two classrooms + water tower
    const classroom1 = createBuilding({
      id: 'classroom-1',
      x: -5.5,
      z: 0,
      accentHex: 0x2563eb,
      hasLiveSensors: true,
    });
    scene.add(classroom1.group);

    const classroom2 = createBuilding({
      id: 'classroom-2',
      x: 5.5,
      z: 0,
      accentHex: 0x64748b,
      hasLiveSensors: false,
    });
    scene.add(classroom2.group);

    const waterTower = createWaterTower();
    scene.add(waterTower.group);

    // Trees & Landscaping
    const trees = [
      [-10.4, -5.8, 1.15, 0x4ca662],
      [-9.8, 5.2, 0.92, 0x5eb870],
      [-10.6, 0.8, 0.85, 0x52a868],
      [-4.6, -6.4, 1.0, 0x63bd75],
      [4.8, -6.3, 1.05, 0x4ea363],
      [10.2, -5.6, 1.12, 0x5ab26c],
      [10.5, 1.2, 0.88, 0x4ca662],
      [9.9, 5.3, 0.95, 0x62bc74],
      [-2.8, 6.2, 0.72, 0x5bb36d],
      [2.8, 6.2, 0.72, 0x4ea363],
    ];
    trees.forEach(([tx, tz, ts, tc]) => scene.add(createTree(tx, tz, ts, tc)));

    // Campus Lamp Posts
    [
      [-3.1, 3.2],
      [3.1, 3.2],
      [-1.55, -2.5],
      [1.55, -2.5],
    ].forEach(([lx, lz]) => scene.add(createLampPost(lx, lz)));

    // Raycaster for hover/click selection
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const interactiveRoots = [classroom1.group, classroom2.group, waterTower.group];
    let pointerDownPos = { x: 0, y: 0 };

    const getHitEntity = (clientX, clientY) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveRoots, true);
      if (hits.length > 0) {
        return hits[0].object.userData?.entityId || null;
      }
      return null;
    };

    const onPointerDown = (e) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e) => {
      const hit = getHitEntity(e.clientX, e.clientY);
      renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
    };

    const onPointerUp = (e) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return; // drag, not click
      const hit = getHitEntity(e.clientX, e.clientY);
      if (hit) {
        setSelectedId(hit);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Resize observer
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(100, entry.contentRect.width);
        const h = Math.max(100, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // Animation loop
    let animId;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Smooth camera preset transition
      if (cameraGoalRef.current) {
        camera.position.lerp(cameraGoalRef.current.pos, 0.08);
        controls.target.lerp(cameraGoalRef.current.target, 0.08);
        if (
          camera.position.distanceTo(cameraGoalRef.current.pos) < 0.08 &&
          controls.target.distanceTo(cameraGoalRef.current.target) < 0.08
        ) {
          cameraGoalRef.current = null;
        }
      }
      controls.update();

      const snap = snapshotRef.current;
      const connStatus = snap?.connection?.status || 'connecting';
      const data = snap?.data || null;
      const lowThreshold = snap?.alerts?.lowWaterThreshold ?? 20;

      // ---- Classroom 1 live visual updates ----
      const lightOn = data?.light === 'ON';
      const studentsCount = data?.students ?? null;
      const isOccupied = (studentsCount !== null && studentsCount > 0) || data?.classroom === 'OCCUPIED';

      const targetEmissive = lightOn ? 1.85 : 0;
      const targetLightIntensity = lightOn ? 6.5 : 0;
      classroom1.ledPanels.forEach((m) => {
        m.emissiveIntensity += (targetEmissive - m.emissiveIntensity) * 0.1;
        m.color.setHex(lightOn ? 0xfff9db : 0xdbe4ef);
      });
      classroom1.interiorLights.forEach((l) => {
        l.intensity += (targetLightIntensity - l.intensity) * 0.1;
      });
      classroom1.skylightMat.emissiveIntensity += ((lightOn ? 0.5 : 0) - classroom1.skylightMat.emissiveIntensity) * 0.08;

      // Occupancy indicator strip on awning
      if (!data) {
        classroom1.occStripMat.color.setHex(0x94a3b8);
        classroom1.occStripMat.emissive.setHex(0x000000);
        classroom1.occStripMat.emissiveIntensity = 0;
      } else if (connStatus === 'stale') {
        classroom1.occStripMat.color.setHex(0xf59e0b);
        classroom1.occStripMat.emissive.setHex(0xf59e0b);
        classroom1.occStripMat.emissiveIntensity = 0.65;
      } else if (isOccupied) {
        classroom1.occStripMat.color.setHex(0x10b981);
        classroom1.occStripMat.emissive.setHex(0x10b981);
        classroom1.occStripMat.emissiveIntensity = 0.95;
      } else {
        classroom1.occStripMat.color.setHex(0x3b82f6);
        classroom1.occStripMat.emissive.setHex(0x3b82f6);
        classroom1.occStripMat.emissiveIntensity = 0.25;
      }

      // Show up to 6 student avatars corresponding to real student count
      const visibleAvatars = studentsCount !== null ? Math.min(6, Math.max(0, studentsCount)) : 0;
      classroom1.studentAvatars.forEach((av, idx) => {
        av.visible = idx < visibleAvatars;
      });

      // Roof cutaway smooth animation
      const wantCutaway = cutawayRef.current;
      const targetRoofY = wantCutaway ? 2.15 : 0;
      const targetRoofOpacity = wantCutaway ? 0.0 : 0.94;
      [classroom1, classroom2].forEach((b) => {
        b.roofGroup.position.y += (targetRoofY - b.roofGroup.position.y) * 0.09;
        b.roofMat.opacity += (targetRoofOpacity - b.roofMat.opacity) * 0.1;
        b.roofGroup.visible = b.roofMat.opacity > 0.03;
      });

      // Update floating label sprites
      if (!data) {
        const sub = connStatus === 'disconnected' ? 'ESP32 Disconnected' : 'Connecting...';
        const col = connStatus === 'disconnected' ? '#dc2626' : '#3b82f6';
        updateLabelSprite(classroom1.label, 'Classroom 1', sub, col);
      } else if (connStatus === 'stale') {
        updateLabelSprite(
          classroom1.label,
          'Classroom 1 (STALE)',
          `${data.students ?? '—'} students • ${data.temperature ?? '—'}°C`,
          '#d97706'
        );
      } else {
        updateLabelSprite(
          classroom1.label,
          `Classroom 1 • ${data.classroom || 'LIVE'}`,
          `${data.students ?? '—'} students • ${data.temperature ?? '—'}°C • Light ${data.light || '—'}`,
          isOccupied ? '#059669' : '#2563eb'
        );
      }

      updateLabelSprite(classroom2.label, 'Classroom 2', 'Sensor Not Connected', '#64748b');

      // ---- Water tank live smooth animation ----
      const rawWater = data?.waterLevel;
      if (rawWater === null || rawWater === undefined) {
        waterTower.waterMesh.visible = false;
        waterTower.waterCap.visible = false;
        updateLabelSprite(
          waterTower.label,
          'Water Tank',
          connStatus === 'disconnected' ? 'No Signal' : 'Awaiting Data',
          '#64748b'
        );
      } else {
        const clamped = Math.max(0, Math.min(100, rawWater));
        const targetFrac = clamped / 100;
        animatedWaterRef.current += (targetFrac - animatedWaterRef.current) * 0.07;
        const frac = Math.max(0.015, animatedWaterRef.current);

        waterTower.waterMesh.visible = clamped > 0;
        waterTower.waterCap.visible = clamped > 0;
        waterTower.waterMesh.scale.y = frac;
        const capY = waterTower.tankBottomY + 0.04 + (waterTower.tankHeight - 0.1) * frac + Math.sin(elapsed * 2.4) * 0.014;
        waterTower.waterCap.position.y = capY;

        const isLow = clamped <= lowThreshold;
        const targetWaterHex = isLow ? 0xef4444 : 0x0ea5e9;
        const targetCapHex = isLow ? 0xfca5a5 : 0x7dd3fc;
        waterTower.waterMat.color.lerp(new THREE.Color(targetWaterHex), 0.1);
        waterTower.waterMat.emissive.lerp(new THREE.Color(isLow ? 0xdc2626 : 0x0284c7), 0.1);
        waterTower.waterCapMat.color.lerp(new THREE.Color(targetCapHex), 0.1);

        updateLabelSprite(
          waterTower.label,
          isLow ? `Water Tank • LOW (${clamped}%)` : `Water Tank • ${clamped}%`,
          `${data.waterStatus || 'UNKNOWN'}${connStatus === 'stale' ? ' • STALE' : ''}`,
          isLow ? '#dc2626' : connStatus === 'stale' ? '#d97706' : '#0284c7'
        );
      }

      // Selection ring pulse
      const sel = selectedIdRef.current;
      const pulse = 0.55 + Math.sin(elapsed * 3.5) * 0.25;
      classroom1.ringMat.opacity = sel === 'classroom-1' ? pulse : 0;
      classroom2.ringMat.opacity = sel === 'classroom-2' ? pulse : 0;
      waterTower.ringMat.opacity = sel === 'water-tank' ? pulse : 0;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.dispose();
    };
  }, []);

  const data = snapshot?.data || null;
  const conn = snapshot?.connection;
  const status = conn?.status || 'connecting';
  const lowWater = Boolean(snapshot?.alerts?.lowWaterWarning);

  if (webglError) {
    return (
      <div className="twin-wrapper compact" style={{ display: 'grid', placeItems: 'center', padding: 24 }}>
        <div style={{ textAlign: 'center', maxWidth: 360 }}>
          <Building2 size={36} color="#2563eb" style={{ marginBottom: 10 }} />
          <h3>3D Viewport Unavailable</h3>
          <p style={{ fontSize: 13, color: '#64748b', marginTop: 6 }}>{webglError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`twin-wrapper ${compact ? 'compact' : 'full'}`}>
      <div ref={containerRef} className="twin-canvas" />

      {/* Top HUD Toolbar */}
      <div className="twin-hud-top">
        <div className="twin-toolbar" role="toolbar" aria-label="Camera presets">
          {Object.entries(CAMERA_PRESETS).map(([key, preset]) => (
            <button
              key={key}
              type="button"
              className={`twin-chip ${activePreset === key ? 'active' : ''}`}
              onClick={() => jumpToPreset(key)}
            >
              {key === 'overview' && <Home size={13} />}
              {key === 'classroom-1' && <Building2 size={13} />}
              {key === 'classroom-2' && <Building2 size={13} />}
              {key === 'water-tank' && <Droplets size={13} />}
              {preset.label}
            </button>
          ))}
        </div>

        <div className="twin-toolbar">
          <button
            type="button"
            className={`twin-chip ${cutaway ? 'active' : ''}`}
            onClick={() => setCutaway((c) => !c)}
            title="Toggle roof cutaway to inspect desks, students, and ceiling lights"
          >
            {cutaway ? <Eye size={13} /> : <EyeOff size={13} />}
            {cutaway ? 'Roof Cutaway' : 'Full Roof'}
          </button>
          <button
            type="button"
            className="twin-chip"
            onClick={() => {
              setSelectedId(null);
              jumpToPreset('overview');
            }}
            title="Reset camera view"
          >
            <RotateCcw size={13} />
            Reset
          </button>
        </div>
      </div>

      {/* Bottom-left Legend */}
      <div className="twin-legend">
        <span className="legend-item">
          <span className="legend-swatch" style={{ background: '#2563eb' }} />
          Classroom 1 (Live ESP32)
        </span>
        <span className="legend-item">
          <span className="legend-swatch" style={{ background: '#64748b' }} />
          Classroom 2 (Not Connected)
        </span>
        <span className="legend-item">
          <span className="legend-swatch" style={{ background: lowWater ? '#ef4444' : '#0ea5e9' }} />
          Water Tank ({data?.waterLevel != null ? `${data.waterLevel}%` : '—'})
        </span>
        <span className="legend-item" style={{ color: '#475569' }}>
          <Camera size={12} /> Click building or tank to inspect
        </span>
      </div>

      {/* Floating Inspector Panel */}
      {selectedId && (
        <div className="twin-inspector">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div>
              <h4 style={{ fontSize: 15, fontWeight: 700 }}>
                {selectedId === 'classroom-1'
                  ? 'Classroom 1 (Block A)'
                  : selectedId === 'classroom-2'
                    ? 'Classroom 2 (Block B)'
                    : 'Campus Water Tank'}
              </h4>
              <span style={{ fontSize: 11, color: '#64748b' }}>
                {selectedId === 'classroom-2'
                  ? 'Hardware Pending'
                  : status === 'connected'
                    ? `Live • Updated ${formatRelativeAge(conn?.lastUpdated, nowMs)}`
                    : status === 'stale'
                      ? `Stale • Last seen ${formatRelativeAge(conn?.lastUpdated, nowMs)}`
                      : 'ESP32 Disconnected'}
              </span>
            </div>
            <button
              type="button"
              className="btn-ghost btn-icon"
              onClick={() => setSelectedId(null)}
              aria-label="Close inspector"
            >
              <X size={16} />
            </button>
          </div>

          {selectedId === 'classroom-1' && (
            <div className="info-list">
              <div className="info-row">
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Users size={14} color="#2563eb" /> Students
                </span>
                <strong className="mono">{data?.students ?? '—'}</strong>
              </div>
              <div className="info-row">
                <span>Occupancy</span>
                <span className={`tag ${data?.classroom === 'OCCUPIED' ? 'tag-emerald' : 'tag-blue'}`}>
                  {data?.classroom ?? 'Unavailable'}
                </span>
              </div>
              <div className="info-row">
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Thermometer size={14} color="#d97706" /> Temperature
                </span>
                <strong className="mono">
                  {data?.temperature != null ? `${data.temperature} °C` : '—'}
                </strong>
              </div>
              <div className="info-row">
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Droplets size={14} color="#0284c7" /> Humidity
                </span>
                <strong className="mono">
                  {data?.humidity != null ? `${data.humidity} %` : '—'}
                </strong>
              </div>
              <div className="info-row">
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Lightbulb size={14} color={data?.light === 'ON' ? '#f59e0b' : '#64748b'} /> Auto LED
                </span>
                <span className={`tag ${data?.light === 'ON' ? 'tag-amber' : 'tag-slate'}`}>
                  {data?.light ?? 'Unavailable'}
                </span>
              </div>
            </div>
          )}

          {selectedId === 'classroom-2' && (
            <div style={{ textAlign: 'center', padding: '14px 8px' }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  background: '#f1f5f9',
                  display: 'grid',
                  placeItems: 'center',
                  margin: '0 auto 10px',
                }}
              >
                <WifiOff size={20} color="#64748b" />
              </div>
              <div className="tag tag-slate" style={{ marginBottom: 8 }}>
                Sensor Not Connected
              </div>
              <p style={{ fontSize: 12, color: '#64748b', lineHeight: 1.45 }}>
                Classroom 2 awaits additional ESP32 hardware (IR counters, DHT11, and LED relay). No simulated readings are shown.
              </p>
            </div>
          )}

          {selectedId === 'water-tank' && (
            <div className="info-list">
              {lowWater && (
                <div className="alert-banner critical" style={{ marginBottom: 6, padding: '8px 10px', fontSize: 11.5 }}>
                  <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>Low water warning (&le; {snapshot?.alerts?.lowWaterThreshold ?? 20}%)</span>
                </div>
              )}
              <div className="info-row">
                <span>Water Level</span>
                <strong className="mono">
                  {data?.waterLevel != null ? `${data.waterLevel}%` : '—'}
                </strong>
              </div>
              <div className="info-row">
                <span>Tank Status</span>
                <span className={`tag ${lowWater ? 'tag-rose' : 'tag-blue'}`}>
                  {data?.waterStatus ?? 'Unavailable'}
                </span>
              </div>
              <div className="info-row">
                <span>Sensor</span>
                <strong>HC-SR04 Ultrasonic</strong>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
