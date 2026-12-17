import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HiluxColor } from '../types/launcher';

interface HiluxTransform3DStageProps {
  /** 'toMonster' = 0 -> 1, 'toHilux' = 1 -> 0, 'interactive' = orbit live at targetProgress */
  direction: 'toMonster' | 'toHilux' | 'interactive';
  targetProgress?: number; // 0 = Hilux SRV 2013, 1 = Rocket-Truck / Optimus Hilux Titan
  hiluxColor: HiluxColor;
  onComplete?: () => void;
}

const COLOR_HEX_MAP: Record<HiluxColor, number> = {
  prata: 0xc8cdd4,
};

// Pre-allocated scratch helpers (zero GC inside animation loop)
const _dummy = new THREE.Object3D();
const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _tmpColor = new THREE.Color();
const _monsterArmorColor = new THREE.Color(0x13151a);

function createTireSidewallTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#111215';
  ctx.fillRect(0, 0, 512, 512);

  // Outer rubber tread shoulder
  ctx.strokeStyle = '#24272e';
  ctx.lineWidth = 30;
  ctx.beginPath();
  ctx.arc(256, 256, 224, 0, Math.PI * 2);
  ctx.stroke();

  // Heavy off-road beadlock ring
  ctx.strokeStyle = '#EB0A1E';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(256, 256, 134, 0, Math.PI * 2);
  ctx.stroke();

  // Inner metallic rim
  ctx.fillStyle = '#1c1f26';
  ctx.beginPath();
  ctx.arc(256, 256, 126, 0, Math.PI * 2);
  ctx.fill();

  // 6 heavy Toyota SRV alloy spokes
  ctx.strokeStyle = '#b4bdc9';
  ctx.lineWidth = 16;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(a) * 30, 256 + Math.sin(a) * 30);
    ctx.lineTo(256 + Math.cos(a) * 116, 256 + Math.sin(a) * 116);
    ctx.stroke();
  }

  // Center red Toyota hub
  ctx.fillStyle = '#EB0A1E';
  ctx.beginPath();
  ctx.arc(256, 256, 28, 0, Math.PI * 2);
  ctx.fill();

  // Bold white raised sidewall lettering: HILUX MONSTER 37x12.50 M/T
  ctx.save();
  ctx.translate(256, 256);
  ctx.font = '900 30px "Barlow Condensed", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const drawArcText = (text: string, radius: number, startAngle: number, stepAngle: number) => {
    for (let i = 0; i < text.length; i++) {
      ctx.save();
      ctx.rotate(startAngle + i * stepAngle);
      ctx.fillText(text[i], 0, -radius);
      ctx.restore();
    }
  };
  drawArcText('HILUX MONSTER', 178, -0.94, 0.156);
  drawArcText('37x12.50 M/T', 178, Math.PI - 0.85, 0.156);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createDoorDecalTexture(baseHex: number, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const hexStr = `#${baseHex.toString(16).padStart(6, '0')}`;
  ctx.fillStyle = hexStr;
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = 'rgba(0,0,0,0.48)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 236);

  ctx.fillStyle = '#EB0A1E';
  ctx.beginPath();
  ctx.moveTo(30, 178);
  ctx.lineTo(482, 124);
  ctx.lineTo(482, 166);
  ctx.lineTo(30, 218);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#DCE0E6';
  ctx.beginPath();
  ctx.moveTo(50, 222);
  ctx.lineTo(462, 172);
  ctx.lineTo(462, 188);
  ctx.lineTo(50, 236);
  ctx.closePath();
  ctx.fill();

  ctx.font = '900 58px "Barlow Condensed", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('HILUX', 58, 120);

  ctx.font = '900 34px "Barlow Condensed", sans-serif';
  ctx.fillStyle = '#EB0A1E';
  ctx.fillText('MONSTER', 238, 120);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createHighwayAsphaltTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 256);
  grad.addColorStop(0, '#1e1b1b');
  grad.addColorStop(0.55, '#121114');
  grad.addColorStop(1, '#070709');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Gritty asphalt & mud specks
  for (let i = 0; i < 1200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 0.8 + Math.random() * 2.5;
    ctx.fillStyle = i % 4 === 0 ? 'rgba(130, 72, 42, 0.25)' : 'rgba(255, 255, 255, 0.045)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Twin highway lane stripes + glowing Toyota red track markers
  ctx.fillStyle = 'rgba(235, 10, 30, 0.72)';
  ctx.fillRect(108, 0, 6, 512);
  ctx.fillRect(398, 0, 6, 512);

  ctx.fillStyle = 'rgba(240, 244, 248, 0.35)';
  for (let y = 16; y < 512; y += 72) {
    ctx.fillRect(253, y, 6, 36);
  }

  // Skid marks from the rocket-truck braking launch
  ctx.fillStyle = 'rgba(4, 4, 5, 0.68)';
  ctx.fillRect(184, 140, 22, 340);
  ctx.fillRect(306, 140, 22, 340);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export const HiluxTransform3DStage: React.FC<HiluxTransform3DStageProps> = ({
  direction,
  targetProgress = 1,
  hiluxColor,
  onComplete,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const stateRef = useRef({
    direction,
    targetProgress,
    hiluxColor,
    completed: false,
  });
  stateRef.current.direction = direction;
  stateRef.current.targetProgress = targetProgress;
  stateRef.current.hiluxColor = hiluxColor;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 420;
    const height = container.clientHeight || 300;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070608);
    scene.fog = new THREE.FogExp2(0x070608, 0.036);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 100);
    camera.position.set(4.2, 1.35, 5.2);

    // High-contrast Cinema Lighting (Cool Moonlight Key + Toyota Red Rim + Plasma Thruster Glow)
    const hemiLight = new THREE.HemisphereLight(0xdcebff, 0x2c140c, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1e0, 2.9);
    keyLight.position.set(6.5, 10.0, 7.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -7;
      keyLight.shadow.camera.right = 7;
      keyLight.shadow.camera.top = 7;
      keyLight.shadow.camera.bottom = -7;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const redRimLight = new THREE.DirectionalLight(0xeb0a1e, 3.8);
    redRimLight.position.set(-6.5, 5.0, -5.5);
    scene.add(redRimLight);

    const blueBackLight = new THREE.DirectionalLight(0x38bdf8, 1.8);
    blueBackLight.position.set(2.5, 4.5, -7.5);
    scene.add(blueBackLight);

    const reactorLight = new THREE.PointLight(0xff481c, 5.0, 18);
    reactorLight.position.set(0, 2.4, 2.0);
    scene.add(reactorLight);

    // Procedural PBR Textures
    const tireSidewallTex = createTireSidewallTexture(maxAnisotropy);
    const doorDecalTex = createDoorDecalTexture(COLOR_HEX_MAP[hiluxColor], maxAnisotropy);
    const roadTex = createHighwayAsphaltTexture(maxAnisotropy);

    // PBR Materials
    const bodyPaintMat = new THREE.MeshStandardMaterial({
      color: COLOR_HEX_MAP[hiluxColor],
      metalness: 0.78,
      roughness: 0.2,
    });
    const matteArmorMat = new THREE.MeshStandardMaterial({
      color: 0x14161c,
      metalness: 0.72,
      roughness: 0.4,
    });
    const gunmetalMat = new THREE.MeshStandardMaterial({
      color: 0x2c313b,
      metalness: 0.9,
      roughness: 0.3,
    });
    const doorDecalMat = new THREE.MeshStandardMaterial({
      map: doorDecalTex,
      metalness: 0.62,
      roughness: 0.28,
    });
    const toyotaRedMat = new THREE.MeshStandardMaterial({
      color: 0xeb0a1e,
      metalness: 0.68,
      roughness: 0.2,
      emissive: 0x4a0308,
      emissiveIntensity: 0.6,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      metalness: 0.98,
      roughness: 0.08,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x0d1b2a,
      metalness: 0.94,
      roughness: 0.06,
    });
    const tireRubberMat = new THREE.MeshStandardMaterial({
      color: 0x141519,
      metalness: 0.08,
      roughness: 0.9,
    });
    const tireFaceMat = new THREE.MeshStandardMaterial({
      map: tireSidewallTex,
      metalness: 0.26,
      roughness: 0.58,
    });
    const ledGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xe6f6ff,
      emissiveIntensity: 4.2,
      roughness: 0.06,
    });
    const eyeBlueMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 5.5,
      roughness: 0.06,
    });
    const energonRedMat = new THREE.MeshStandardMaterial({
      color: 0xff4252,
      emissive: 0xeb0a1e,
      emissiveIntensity: 5.0,
      roughness: 0.08,
    });
    const rocketPlasmaMat = new THREE.MeshBasicMaterial({
      color: 0xff7b24,
      transparent: true,
      opacity: 0.92,
    });
    const rocketCoreMat = new THREE.MeshBasicMaterial({
      color: 0xfff5d6,
      transparent: true,
      opacity: 0.96,
    });

    // Wet Highway Asphalt Runway
    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 34),
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.55, metalness: 0.18 })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Double Expanding Ground-Slam Shockwave Rings
    const shockwaveMat1 = new THREE.MeshBasicMaterial({
      color: 0xeb0a1e,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const shockwaveRing1 = new THREE.Mesh(new THREE.RingGeometry(0.55, 1.05, 44), shockwaveMat1);
    shockwaveRing1.rotation.x = -Math.PI / 2;
    shockwaveRing1.position.y = 0.04;
    scene.add(shockwaveRing1);

    const shockwaveMat2 = new THREE.MeshBasicMaterial({
      color: 0xff8a3d,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const shockwaveRing2 = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.72, 44), shockwaveMat2);
    shockwaveRing2.rotation.x = -Math.PI / 2;
    shockwaveRing2.position.y = 0.06;
    scene.add(shockwaveRing2);

    // =========================================================================
    // HEAVY ROCKET-TRUCK / OPTIMUS PRIME 42-PART 3D HILUX SRV 2013 RIG
    // =========================================================================
    const rootRig = new THREE.Group();
    scene.add(rootRig);

    // 1. CENTRAL CHASSIS SPINE, PELVIS, 4 SPINNING TURBINE GEARS & ENERGON CORE
    const spineGroup = new THREE.Group();
    const chassisBeam = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.42, 2.75), gunmetalMat);
    chassisBeam.castShadow = true;
    spineGroup.add(chassisBeam);

    const pelvisBlock = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.46, 0.8), matteArmorMat);
    pelvisBlock.position.set(0, -0.04, -0.42);
    const pelvisCenter = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.54, 0.88), toyotaRedMat);
    pelvisCenter.position.set(0, -0.04, -0.42);
    const pelvisPlateL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.14), chromeMat);
    pelvisPlateL.position.set(-0.46, -0.08, 0.04);
    const pelvisPlateR = pelvisPlateL.clone();
    pelvisPlateR.position.x = 0.46;
    spineGroup.add(pelvisBlock, pelvisCenter, pelvisPlateL, pelvisPlateR);

    // Quad Spinning Internal Mechanical Gears + Glowing Core
    const gear1 = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.075, 8, 14), chromeMat);
    gear1.position.set(-0.34, 0.24, 0.2);
    const gear2 = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.065, 8, 12), toyotaRedMat);
    gear2.position.set(0.34, 0.24, 0.2);
    const gear3 = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 8, 10), chromeMat);
    gear3.position.set(0, -0.18, 0.24);
    const reactorCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 1), energonRedMat);
    reactorCore.position.set(0, 0.26, 0.44);
    spineGroup.add(gear1, gear2, gear3, reactorCore);
    rootRig.add(spineGroup);

    // 2. SPLIT WINDSHIELD PECTORAL CHEST PLATES (LEFT & RIGHT)
    const buildChestPectoral = (side: -1 | 1) => {
      const g = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.76, 0.54), toyotaRedMat);
      frame.castShadow = true;
      const windowPane = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.48, 0.14), glassMat);
      windowPane.position.set(side * 0.02, 0.06, 0.25);
      const chromeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.16), chromeMat);
      chromeTrim.position.set(0, -0.23, 0.26);
      const chestLamp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.12), ledGlowMat);
      chestLamp.position.set(side * 0.24, -0.27, 0.27);
      g.add(frame, windowPane, chromeTrim, chestLamp);
      return g;
    };
    const chestLeft = buildChestPectoral(-1);
    const chestRight = buildChestPectoral(1);
    rootRig.add(chestLeft, chestRight);

    // 3. SPLIT FRONT HOOD HALVES (LEFT & RIGHT) -> Interlocking Side Rib Armor!
    const buildHoodHalf = (side: -1 | 1) => {
      const g = new THREE.Group();
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.42, 1.38), bodyPaintMat);
      panel.castShadow = true;
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.48), matteArmorMat);
      vent.position.set(-side * 0.18, 0.24, 0.08);
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.12), ledGlowMat);
      hl.position.set(side * 0.24, 0.0, 0.7);
      g.add(panel, vent, hl);
      return g;
    };
    const hoodLeft = buildHoodHalf(-1);
    const hoodRight = buildHoodHalf(1);
    rootRig.add(hoodLeft, hoodRight);

    // 4. CENTER 2013 CHROME 3-BAR TOYOTA GRILLE + RED EMBLEM + IRON WINCH BUMPER (Becomes Optimus Abs!)
    const frontGrilleGroup = new THREE.Group();
    const grilleBacking = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.42, 0.42), matteArmorMat);
    frontGrilleGroup.add(grilleBacking);

    for (let i = -1; i <= 1; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.07, 0.14), chromeMat);
      bar.position.set(0, i * 0.115, 0.24);
      frontGrilleGroup.add(bar);
    }

    const emblemOuter = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.034, 10, 24), toyotaRedMat);
    emblemOuter.scale.set(1.28, 0.84, 1);
    emblemOuter.position.set(0, 0.0, 0.32);
    frontGrilleGroup.add(emblemOuter);

    // Iron Steel Winch Bumper + Bullbar + Red Recovery Hooks
    const bumperGroup = new THREE.Group();
    const bumperBar = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.3, 0.36), matteArmorMat);
    bumperBar.position.set(0, -0.34, 0.34);
    const bullArc = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.048, 8, 16, Math.PI), gunmetalMat);
    bullArc.position.set(0, -0.2, 0.44);
    const winch = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.46, 12), chromeMat);
    winch.rotation.z = Math.PI / 2;
    winch.position.set(0, -0.34, 0.5);
    const hookL = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.028, 8, 14), toyotaRedMat);
    hookL.position.set(-0.58, -0.46, 0.48);
    const hookR = hookL.clone();
    hookR.position.x = 0.58;
    bumperGroup.add(bumperBar, bullArc, winch, hookL, hookR);
    frontGrilleGroup.add(bumperGroup);
    rootRig.add(frontGrilleGroup);

    // 5. ROCKET-TRUCK BACKPACK: ROOF LED LIGHTBAR + DUAL CHROME SMOKESTACKS + TWIN ROCKET THRUSTER PODS!
    const backpackGroup = new THREE.Group();
    const roofPlate = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.18, 1.38), bodyPaintMat);
    const ledBarHousing = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 0.16), matteArmorMat);
    ledBarHousing.position.set(0, 0.14, 0.64);
    const ledBarStrip = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.08, 0.08), ledGlowMat);
    ledBarStrip.position.set(0, 0.14, 0.72);
    backpackGroup.add(roofPlate, ledBarHousing, ledBarStrip);

    // Oversized Rocket-Truck Thruster Pods (signature of the Rocket Truck video!)
    const buildRocketPod = (side: -1 | 1) => {
      const pod = new THREE.Group();
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 1.15, 16), gunmetalMat);
      const redBand = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.22, 16), toyotaRedMat);
      redBand.position.y = 0.15;
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.28, 16), chromeMat);
      nozzle.position.y = -0.64;

      const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.85, 14), rocketPlasmaMat);
      flameOuter.rotation.x = Math.PI;
      flameOuter.position.y = -1.65;
      const flameInner = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.25, 12), rocketCoreMat);
      flameInner.rotation.x = Math.PI;
      flameInner.position.y = -1.35;

      // Tall Chrome Smokestack rising above each pod
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.088, 1.65, 12), chromeMat);
      stack.position.set(side * 0.22, 0.92, 0.08);

      pod.add(barrel, redBand, nozzle, flameOuter, flameInner, stack);
      pod.position.set(side * 0.74, 0.22, -0.34);
      return { pod, flameOuter, flameInner, stack };
    };
    const rocketL = buildRocketPod(-1);
    const rocketR = buildRocketPod(1);
    const snorkelTube = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.84, 10), matteArmorMat);
    snorkelTube.position.set(0.9, -0.22, 0.56);
    backpackGroup.add(rocketL.pod, rocketR.pod, snorkelTube);
    rootRig.add(backpackGroup);

    // 6. OPTIMUS PRIME BATTLE HEAD + SLIDING CHROME BATTLE MASK + FLIP-UP ANTENNAE + BLUE-WHITE OPTICS!
    const headGroup = new THREE.Group();
    const helmCore = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.64, 0.66), matteArmorMat);
    const centerCrest = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.76), toyotaRedMat);
    centerCrest.position.set(0, 0.29, 0.02);
    const browPlate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.22), toyotaRedMat);
    browPlate.position.set(0, 0.18, 0.28);

    // Sliding 2-Piece Battle Mask (snaps shut at climax!)
    const maskLeft = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.15), chromeMat);
    const maskRight = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.15), chromeMat);
    maskLeft.position.set(-0.14, -0.14, 0.33);
    maskRight.position.set(0.14, -0.14, 0.33);

    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.1), eyeBlueMat);
    eyeL.position.set(-0.16, 0.06, 0.32);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.16;

    const earL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.54, 0.16), toyotaRedMat);
    earL.position.set(-0.37, 0.2, 0);
    const earR = earL.clone();
    earR.position.x = 0.37;

    headGroup.add(helmCore, centerCrest, browPlate, maskLeft, maskRight, eyeL, eyeR, earL, earR);
    rootRig.add(headGroup);

    // 7. ARTICULATED MULTI-JOINT OPTIMUS ARMS (Shoulder Pauldron + Door Upper Arm + Forearm + Blade/Blaster)
    const buildOptimusArm = (side: -1 | 1) => {
      const shoulder = new THREE.Group();
      const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.64, 0.74), toyotaRedMat);
      pauldron.castShadow = true;
      shoulder.add(pauldron);

      const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.9, 0.98), doorDecalMat);
      upperArm.position.set(side * 0.12, -0.48, 0);
      upperArm.castShadow = true;
      shoulder.add(upperArm);

      const forearmGroup = new THREE.Group();
      forearmGroup.position.set(side * 0.12, -0.96, 0);

      const elbowJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.44, 12), chromeMat);
      elbowJoint.rotation.z = Math.PI / 2;
      forearmGroup.add(elbowJoint);

      const forearmArmor = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.96, 0.54), gunmetalMat);
      forearmArmor.position.set(0, -0.48, 0.08);
      forearmArmor.castShadow = true;
      const gauntletRed = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.4, 0.6), toyotaRedMat);
      gauntletRed.position.set(0, -0.68, 0.1);
      const fist = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.46), matteArmorMat);
      fist.position.set(0, -1.08, 0.1);
      forearmGroup.add(forearmArmor, gauntletRed, fist);

      let bladeMesh: THREE.Mesh | null = null;
      if (side === 1) {
        bladeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.085, 1.48, 0.28), energonRedMat);
        bladeMesh.position.set(0.26, -1.42, 0.26);
        forearmGroup.add(bladeMesh);
      }

      shoulder.add(forearmGroup);
      return { shoulder, forearmGroup, bladeMesh };
    };
    const leftArmRig = buildOptimusArm(-1);
    const rightArmRig = buildOptimusArm(1);
    rootRig.add(leftArmRig.shoulder, rightArmRig.shoulder);

    // 8. ARTICULATED MULTI-JOINT OPTIMUS LEGS (Thigh + Piston + Knee Guard + Cargo Bed Shin + Heavy Foot!)
    const buildOptimusLeg = (side: -1 | 1) => {
      const hip = new THREE.Group();
      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.02, 0.68), gunmetalMat);
      thigh.position.set(0, -0.5, 0);
      thigh.castShadow = true;
      const thighPiston = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.98, 10), chromeMat);
      thighPiston.position.set(side * 0.29, -0.5, 0.18);
      hip.add(thigh, thighPiston);

      const shinGroup = new THREE.Group();
      shinGroup.position.set(0, -1.04, 0);

      const kneeGuard = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.46, 0.4), toyotaRedMat);
      kneeGuard.position.set(0, 0.05, 0.35);
      const shinArmor = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.26, 0.84), bodyPaintMat);
      shinArmor.position.set(0, -0.62, 0);
      shinArmor.castShadow = true;

      const tailLamp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.4, 0.22), energonRedMat);
      tailLamp.position.set(side * 0.39, -0.82, -0.26);

      const footBase = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.34, 1.22), matteArmorMat);
      footBase.position.set(0, -1.34, 0.22);
      const toeCap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 0.44), toyotaRedMat);
      toeCap.position.set(0, -1.36, 0.74);

      shinGroup.add(kneeGuard, shinArmor, tailLamp, footBase, toeCap);
      hip.add(shinGroup);
      return { hip, shinGroup };
    };
    const leftLegRig = buildOptimusLeg(-1);
    const rightLegRig = buildOptimusLeg(1);
    rootRig.add(leftLegRig.hip, rightLegRig.hip);

    // 9. FOUR MASSIVE 37" M/T TIRES
    const build37Wheel = () => {
      const g = new THREE.Group();
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.48, 0.38, 24),
        [tireRubberMat, tireFaceMat, tireFaceMat]
      );
      cyl.rotation.z = Math.PI / 2;
      cyl.castShadow = true;
      g.add(cyl);

      const lugGeo = new THREE.BoxGeometry(0.4, 0.09, 0.13);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const lug = new THREE.Mesh(lugGeo, tireRubberMat);
        lug.position.set(0, Math.cos(a) * 0.5, Math.sin(a) * 0.5);
        lug.rotation.x = a;
        g.add(lug);
      }
      return g;
    };
    const wheelFL = build37Wheel();
    const wheelFR = build37Wheel();
    const wheelRL = build37Wheel();
    const wheelRR = build37Wheel();
    rootRig.add(wheelFL, wheelFR, wheelRL, wheelRR);

    // 10. 140 INSTANCED 3D ROCKET SPARKS & ASPHALT DEBRIS
    const sparkCount = 140;
    const sparkGeo = new THREE.OctahedronGeometry(0.062, 0);
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xff6b24 });
    const sparksMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, sparkCount);
    sparksMesh.frustumCulled = false;
    scene.add(sparksMesh);

    const sparkSeeds = Array.from({ length: sparkCount }, () => ({
      angle: Math.random() * Math.PI * 2,
      radius: 0.7 + Math.random() * 3.8,
      speed: 1.8 + Math.random() * 3.4,
      phase: Math.random() * Math.PI * 2,
      scale: 0.45 + Math.random() * 1.35,
    }));

    // =========================================================================
    // ROCKET-TRUCK / OPTIMUS CINEMATIC 4-STAGE KINEMATIC SOLVER (t in [0..1])
    // =========================================================================
    const applyRocketOptimusTransform = (tRaw: number, elapsed: number) => {
      const t = THREE.MathUtils.clamp(tRaw, 0, 1);

      // Phase 1 (0.00 - 0.18): Braking roll + Rocket Booster Ignition + Launch Leap!
      const pLaunch = THREE.MathUtils.smoothstep(t, 0.0, 0.22);
      // Mid-air arc peaking at t ~ 0.26, slamming violently to ground at t = 0.45!
      const jumpArc = t > 0.06 && t < 0.46 ? Math.sin(((t - 0.06) / 0.4) * Math.PI) : 0;
      // Superhero 3-point knee crouch right after landing (t ~ 0.45 -> 0.74), then towering stand-up (0.74 -> 0.94)!
      const crouchDip =
        t > 0.44 && t < 0.88 ? Math.sin(((t - 0.44) / 0.44) * Math.PI) * 0.92 : 0;

      // Phase 2 (0.14 - 0.46): Mid-air split & legs swing 180° downward for ground slam
      const pLegs = THREE.MathUtils.smoothstep(t, 0.14, 0.46);
      // Phase 3 (0.36 - 0.72): Interlocking split hood, windshield chest, chrome grille abs & rocket pods
      const pTorso = THREE.MathUtils.smoothstep(t, 0.36, 0.72);
      // Phase 4 (0.56 - 0.88): Arms unfold, 37" shoulder tires clamp, Energon blade deploys
      const pArms = THREE.MathUtils.smoothstep(t, 0.56, 0.88);
      // Phase 5 (0.76 - 1.00): Stand tall, Optimus helmet + sliding battle mask snap shut!
      const pHero = THREE.MathUtils.smoothstep(t, 0.76, 1.0);

      // Scroll asphalt underneath during initial rolling start!
      if (t < 0.22) {
        roadTex.offset.y -= 0.032 * (1 - t / 0.22);
      }

      // Mechanical vibration during heavy part-interlocking
      const mechVib = Math.sin(t * Math.PI) * Math.sin(elapsed * 58) * 0.045;

      // Body paint shifts dynamically from Hilux SRV color -> matte black Monster Armor
      _tmpColor.setHex(COLOR_HEX_MAP[stateRef.current.hiluxColor]);
      bodyPaintMat.color.copy(_tmpColor).lerp(_monsterArmorColor, pTorso);

      // Whole rig lifts in the air on rocket boosters, then drops into hero crouch, then rises tall!
      rootRig.position.y = jumpArc * 1.95 - crouchDip * 0.62;
      // Dramatic mid-air nose pitch up during rocket leap
      rootRig.rotation.x = jumpArc * -0.26 + crouchDip * 0.14;

      // 1. Central Spine & Pelvis + Quad Spinning Gears
      spineGroup.position.set(0, THREE.MathUtils.lerp(0.68, 2.78, pLegs), 0);
      spineGroup.rotation.x = THREE.MathUtils.lerp(0, -Math.PI / 2, pTorso);
      const gearSpin = 3.0 + Math.sin(t * Math.PI) * 22;
      gear1.rotation.z = elapsed * gearSpin;
      gear2.rotation.z = -elapsed * (gearSpin * 1.15);
      gear3.rotation.z = elapsed * (gearSpin * 1.4);
      reactorCore.rotation.y = elapsed * 5.2;

      // 2. Iconic Split Windshield Pectoral Chest Plates
      const pecSpread = THREE.MathUtils.lerp(0.43, 0.57, pTorso);
      const pecY = THREE.MathUtils.lerp(1.44, 3.74, pTorso);
      const pecZ = THREE.MathUtils.lerp(0.28, 0.46, pTorso);
      chestLeft.position.set(-pecSpread - mechVib, pecY, pecZ);
      chestRight.position.set(pecSpread + mechVib, pecY, pecZ);
      chestLeft.rotation.set(
        THREE.MathUtils.lerp(-0.28, 0.08, pTorso),
        THREE.MathUtils.lerp(0, -0.24, pTorso),
        0
      );
      chestRight.rotation.set(
        THREE.MathUtils.lerp(-0.28, 0.08, pTorso),
        THREE.MathUtils.lerp(0, 0.24, pTorso),
        0
      );

      // 3. Split Front Hood Halves swing outward mid-air and fold into armored side ribs!
      const hoodSplitX = THREE.MathUtils.lerp(0.44, 0.88, pTorso) + Math.sin(pTorso * Math.PI) * 0.45;
      const hoodY = THREE.MathUtils.lerp(0.98, 3.16, pTorso);
      const hoodZ = THREE.MathUtils.lerp(1.42, 0.02, pTorso);
      hoodLeft.position.set(-hoodSplitX, hoodY, hoodZ);
      hoodRight.position.set(hoodSplitX, hoodY, hoodZ);
      hoodLeft.rotation.set(
        THREE.MathUtils.lerp(0, 0.45, pTorso),
        THREE.MathUtils.lerp(0, -0.75, pTorso),
        THREE.MathUtils.lerp(0, 0.55, pTorso)
      );
      hoodRight.rotation.set(
        THREE.MathUtils.lerp(0, 0.45, pTorso),
        THREE.MathUtils.lerp(0, 0.75, pTorso),
        THREE.MathUtils.lerp(0, -0.55, pTorso)
      );
      const hoodComp = THREE.MathUtils.lerp(1.0, 0.68, pTorso);
      hoodLeft.scale.set(hoodComp, hoodComp, hoodComp);
      hoodRight.scale.set(hoodComp, hoodComp, hoodComp);

      // 4. Center Chrome 3-Bar Toyota Grille + Emblem + Iron Winch Bumper -> Optimus Abs!
      frontGrilleGroup.position.set(
        mechVib,
        THREE.MathUtils.lerp(0.92, 2.98, pTorso) + Math.sin(pTorso * Math.PI) * 0.35,
        THREE.MathUtils.lerp(1.92, 0.38, pTorso)
      );
      frontGrilleGroup.rotation.x = THREE.MathUtils.lerp(0, 0.14, pTorso);
      frontGrilleGroup.scale.set(
        THREE.MathUtils.lerp(1.0, 0.82, pTorso),
        THREE.MathUtils.lerp(1.0, 1.18, pTorso),
        THREE.MathUtils.lerp(1.0, 0.72, pTorso)
      );
      const bumperScale = THREE.MathUtils.lerp(0.75, 1.24, pLaunch);
      bumperGroup.scale.set(bumperScale, bumperScale, bumperScale);

      // 5. Rocket-Truck Backpack + Twin Thruster Pods + Afterburner Plasma Plumes!
      backpackGroup.position.set(
        0,
        THREE.MathUtils.lerp(1.78, 3.96, pTorso),
        THREE.MathUtils.lerp(-0.22, -0.56, pTorso)
      );
      backpackGroup.rotation.x = THREE.MathUtils.lerp(0, -Math.PI / 2.25, pTorso);

      // Rocket pods tilt backward during launch (t < 0.45), then lock upright behind shoulders!
      const podTilt = THREE.MathUtils.lerp(-Math.PI / 2.1, 0.14, pTorso);
      rocketL.pod.rotation.x = podTilt;
      rocketR.pod.rotation.x = podTilt;
      rocketL.pod.rotation.z = THREE.MathUtils.lerp(0, 0.18, pTorso);
      rocketR.pod.rotation.z = THREE.MathUtils.lerp(0, -0.18, pTorso);

      const stackExt = THREE.MathUtils.lerp(0.15, 1.18, pTorso);
      rocketL.stack.scale.set(1, stackExt, 1);
      rocketR.stack.scale.set(1, stackExt, 1);

      // Roaring plasma flames blast huge during the Rocket Launch (0.04..0.46) and pulse in Hero Stance!
      const rocketBlast =
        (jumpArc * 1.85 + pHero * 0.55) * (0.85 + Math.sin(elapsed * 38) * 0.25);
      const safeBlast = Math.max(0.01, rocketBlast);
      [rocketL, rocketR].forEach((r) => {
        r.flameOuter.scale.set(safeBlast * 0.9, safeBlast * 1.35, safeBlast * 0.9);
        r.flameInner.scale.set(safeBlast * 0.85, safeBlast * 1.2, safeBlast * 0.85);
      });

      // 6. Optimus Battle Head erupts + Sliding Battle Mask locks shut!
      headGroup.position.set(
        0,
        THREE.MathUtils.lerp(2.2, 4.52, pHero),
        THREE.MathUtils.lerp(-0.2, 0.18, pHero)
      );
      const headScale = THREE.MathUtils.lerp(0.01, 1.08, pHero);
      headGroup.scale.set(headScale, headScale, headScale);
      headGroup.rotation.y = Math.sin(elapsed * 1.7) * 0.18 * pHero;
      earL.rotation.z = THREE.MathUtils.lerp(1.25, 0.06, pHero);
      earR.rotation.z = THREE.MathUtils.lerp(-1.25, -0.06, pHero);

      // Battle Mask slides shut tightly across the jaw at t = 0.86..0.98!
      const maskSnap = THREE.MathUtils.smoothstep(t, 0.84, 0.97);
      maskLeft.position.x = THREE.MathUtils.lerp(-0.34, -0.115, maskSnap);
      maskRight.position.x = THREE.MathUtils.lerp(0.34, 0.115, maskSnap);

      // 7. Doors -> Heavy Articulated Optimus Arms + Forearm Energon Blade
      const shoulderX = THREE.MathUtils.lerp(0.88, 1.54, pArms);
      const shoulderY = THREE.MathUtils.lerp(1.14, 3.8, pArms);
      leftArmRig.shoulder.position.set(-shoulderX - mechVib, shoulderY, THREE.MathUtils.lerp(0.15, 0.04, pArms));
      rightArmRig.shoulder.position.set(shoulderX + mechVib, shoulderY, THREE.MathUtils.lerp(0.15, 0.04, pArms));

      // During 3-point crouch slam, right fist punches toward ground; then swings up with Energon blade!
      const slamFist = crouchDip * 0.85;
      leftArmRig.shoulder.rotation.set(
        THREE.MathUtils.lerp(0, -0.34, pHero) + slamFist * 0.5,
        0,
        THREE.MathUtils.lerp(0, -0.24, pArms)
      );
      rightArmRig.shoulder.rotation.set(
        THREE.MathUtils.lerp(0, -0.88, pHero) + slamFist * 0.9,
        THREE.MathUtils.lerp(0, -0.22, pHero),
        THREE.MathUtils.lerp(0, 0.28, pArms)
      );
      leftArmRig.forearmGroup.rotation.x = THREE.MathUtils.lerp(Math.PI * 0.88, -0.62, pArms);
      rightArmRig.forearmGroup.rotation.x = THREE.MathUtils.lerp(Math.PI * 0.88, -0.82, pArms);
      if (rightArmRig.bladeMesh) {
        const bladeExtend = THREE.MathUtils.smoothstep(t, 0.82, 0.99);
        rightArmRig.bladeMesh.scale.set(1, Math.max(0.01, bladeExtend), 1);
      }

      // 8. Rear Cargo Bed -> Articulated Optimus Legs (swing 180° mid-air -> knee-drop slam -> stand tall!)
      const hipX = THREE.MathUtils.lerp(0.45, 0.78, pLegs);
      const hipY = THREE.MathUtils.lerp(1.06, 2.4, pLegs);
      const hipZ = THREE.MathUtils.lerp(-1.38, 0.0, pLegs);
      leftLegRig.hip.position.set(-hipX, hipY, hipZ);
      rightLegRig.hip.position.set(hipX, hipY, hipZ);

      leftLegRig.hip.rotation.set(
        THREE.MathUtils.lerp(-Math.PI / 2, -0.18, pLegs) - crouchDip * 0.68,
        0,
        THREE.MathUtils.lerp(0, -0.12, pHero)
      );
      rightLegRig.hip.rotation.set(
        THREE.MathUtils.lerp(-Math.PI / 2, 0.16, pLegs) - crouchDip * 0.42,
        0,
        THREE.MathUtils.lerp(0, 0.12, pHero)
      );
      leftLegRig.shinGroup.rotation.x = THREE.MathUtils.lerp(Math.PI * 0.45, 0.22, pLegs) + crouchDip * 0.85;
      rightLegRig.shinGroup.rotation.x = THREE.MathUtils.lerp(Math.PI * 0.45, 0.14, pLegs) + crouchDip * 0.65;

      // 9. Four 37" M/T Giant Tires: Spin fast during launch -> Front lock on Shoulders, Rear lock on Boots!
      const wheelScale = THREE.MathUtils.lerp(1.0, 1.5, pLaunch);
      [wheelFL, wheelFR, wheelRL, wheelRR].forEach((w) => w.scale.set(wheelScale, wheelScale, wheelScale));

      const tireSpin = (1 - pHero) * elapsed * 12.5;
      wheelFL.rotation.x = tireSpin;
      wheelFR.rotation.x = tireSpin;
      wheelRL.rotation.x = tireSpin;
      wheelRR.rotation.x = tireSpin;

      wheelFL.position.set(
        THREE.MathUtils.lerp(-1.04, -1.94, pArms),
        THREE.MathUtils.lerp(0.48, 3.98, pArms),
        THREE.MathUtils.lerp(1.36, -0.06, pArms)
      );
      wheelFR.position.set(
        THREE.MathUtils.lerp(1.04, 1.94, pArms),
        THREE.MathUtils.lerp(0.48, 3.98, pArms),
        THREE.MathUtils.lerp(1.36, -0.06, pArms)
      );
      wheelFL.rotation.z = THREE.MathUtils.lerp(0, 0.36, pArms);
      wheelFR.rotation.z = THREE.MathUtils.lerp(0, -0.36, pArms);

      wheelRL.position.set(
        THREE.MathUtils.lerp(-1.04, -1.28, pLegs),
        THREE.MathUtils.lerp(0.48, 0.72, pLaunch),
        THREE.MathUtils.lerp(-1.36, 0.08, pLegs)
      );
      wheelRR.position.set(
        THREE.MathUtils.lerp(1.04, 1.28, pLegs),
        THREE.MathUtils.lerp(0.48, 0.72, pLaunch),
        THREE.MathUtils.lerp(-1.36, -0.1, pLegs)
      );

      // Double Ground-Slam Shockwaves at landing (t ~ 0.44..0.72) AND final Battle Mask Lock (t ~ 0.85..1.0)!
      const slamWave1 = t > 0.43 && t < 0.72 ? (t - 0.43) / 0.29 : 0;
      const slamWave2 = t > 0.84 && t < 1.0 ? (t - 0.84) / 0.16 : 0;
      const activeWave = slamWave2 > 0 ? slamWave2 : slamWave1;
      if (activeWave > 0) {
        const sc1 = 0.6 + activeWave * 5.8;
        const sc2 = 0.4 + activeWave * 4.2;
        shockwaveRing1.scale.set(sc1, sc1, 1);
        shockwaveMat1.opacity = (1 - activeWave) * 0.9;
        shockwaveRing2.scale.set(sc2, sc2, 1);
        shockwaveMat2.opacity = (1 - activeWave) * 0.75;
      } else {
        shockwaveMat1.opacity = 0;
        shockwaveMat2.opacity = 0;
      }

      // Emissives & Reactor/Thruster Point Light Surge
      ledGlowMat.emissiveIntensity = 2.6 + pHero * 3.2 + Math.sin(elapsed * 10) * 0.45;
      eyeBlueMat.emissiveIntensity = 2.0 + pHero * 5.0;
      reactorLight.intensity = 2.5 + jumpArc * 9.0 + Math.sin(t * Math.PI) * 5.5 + pHero * 3.0;

      // 140 Instanced 3D Rocket Sparks & Debris
      for (let i = 0; i < sparkCount; i++) {
        const s = sparkSeeds[i];
        const cycle = ((elapsed * s.speed + s.phase) % 2.0) / 2.0;
        const spread = s.radius * (0.35 + cycle * 1.4);
        const y = cycle * (4.6 + jumpArc * 2.0);
        _dummy.position.set(
          Math.cos(s.angle + elapsed * 0.9) * spread,
          y,
          Math.sin(s.angle + elapsed * 0.9) * spread
        );
        const sc = s.scale * (1 - cycle) * (0.4 + jumpArc * 0.9 + t * 0.9);
        _dummy.scale.set(sc, sc, sc);
        _dummy.rotation.set(elapsed * 5, s.angle, 0);
        _dummy.updateMatrix();
        sparksMesh.setMatrixAt(i, _dummy.matrix);
      }
      sparksMesh.instanceMatrix.needsUpdate = true;

      // Cinematic Rocket-Truck / Bayverse Multi-Angle Camera Sweep + Heavy Impact Shakes!
      let orbitAngle: number;
      let camRadius: number;
      let camY: number;

      if (stateRef.current.direction === 'interactive') {
        orbitAngle = elapsed * 0.42;
        camRadius = 8.8;
        camY = 2.6;
      } else {
        // Low wheel-level tracking -> dramatic sweep under mid-air leap -> tight slam -> heroic low-angle tilt up!
        orbitAngle = THREE.MathUtils.lerp(1.12, -0.44, t);
        camRadius =
          THREE.MathUtils.lerp(5.1, 8.9, pTorso) + jumpArc * 1.4 - crouchDip * 0.7;
        camY =
          THREE.MathUtils.lerp(1.15, 2.35, pHero) + jumpArc * 0.65 - crouchDip * 0.45;
      }

      const shakeLaunch = t > 0.06 && t < 0.22 ? Math.sin(elapsed * 72) * 0.08 : 0;
      const shakeSlam = t > 0.44 && t < 0.6 ? Math.sin(elapsed * 86) * 0.22 : 0;
      const shakeLock = t > 0.85 && t < 0.98 ? Math.sin(elapsed * 90) * 0.16 : 0;
      const shake = shakeLaunch + shakeSlam + shakeLock;

      _camPos.set(
        Math.sin(orbitAngle) * camRadius + shake,
        Math.max(0.7, camY + shake * 0.55),
        Math.cos(orbitAngle) * camRadius
      );
      _camTarget.set(
        0,
        THREE.MathUtils.lerp(0.85, 2.68, pTorso) + jumpArc * 1.25 - crouchDip * 0.5,
        0
      );
      camera.position.lerp(_camPos, 0.2);
      camera.lookAt(_camTarget);
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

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

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let progress = direction === 'toHilux' ? 1 : direction === 'toMonster' ? 0 : targetProgress;
    // Heavy, dramatic 4.2-second Rocket-Truck / Optimus full sequence!
    const durationSec = 4.2;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 75);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.08, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      if (stateRef.current.direction === 'toMonster') {
        progress = Math.min(1, progress + dt / durationSec);
        if (progress >= 1 && !stateRef.current.completed) {
          stateRef.current.completed = true;
          window.setTimeout(() => onCompleteRef.current?.(), 480);
        }
      } else if (stateRef.current.direction === 'toHilux') {
        progress = Math.max(0, progress - dt / (durationSec * 0.8));
        if (progress <= 0 && !stateRef.current.completed) {
          stateRef.current.completed = true;
          window.setTimeout(() => onCompleteRef.current?.(), 260);
        }
      } else {
        progress = THREE.MathUtils.damp(progress, stateRef.current.targetProgress, 4.5, dt);
      }

      applyRocketOptimusTransform(progress, elapsed);
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      tireSidewallTex.dispose();
      doorDecalTex.dispose();
      roadTex.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, [direction, hiluxColor, targetProgress]);

  return (
    <div className="relative w-full h-full bg-[#070608] overflow-hidden">
      <div ref={mountRef} className="w-full h-full" />
      <div className="pointer-events-none absolute top-2 left-3 bg-[#0A0A0B]/90 border border-[#EB0A1E] px-2.5 py-1 text-[10px] font-mono-num text-white">
        {direction === 'toMonster'
          ? 'TRANSFORMAÇÃO 3D ROCKET-TRUCK · HILUX SRV 2013 → TITÃ 37"'
          : direction === 'toHilux'
          ? 'REVERSÃO 3D · TITÃ → HILUX SRV 2013'
          : 'MODO 3D INTERATIVO · ROCKET HILUX MONSTER'}
      </div>
    </div>
  );
};
