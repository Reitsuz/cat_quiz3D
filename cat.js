import * as THREE from 'three';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createSoftBlendedTabbyMaps(seed = 20261224) {
  const w = 1024;
  const h = 1024;
  const rand = mulberry32(seed);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bctx = bumpCanvas.getContext('2d');

  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0.0, '#4a3629');
  baseGrad.addColorStop(0.5, '#5c4637');
  baseGrad.addColorStop(1.0, '#6f6359');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 185; i++) {
    const cx = rand() * w;
    const cy = rand() * h;
    const rx = 28 + rand() * 78;
    const ry = 45 + rand() * 115;
    const rMax = Math.max(rx, ry);

    const g = ctx.createRadialGradient(cx, cy, rMax * 0.05, cx, cy, rMax);
    const kind = i % 5;
    if (kind === 0 || kind === 1) {
      g.addColorStop(0.0, 'rgba(14, 11, 10, 0.36)');
      g.addColorStop(0.55, 'rgba(24, 19, 16, 0.16)');
      g.addColorStop(1.0, 'rgba(24, 19, 16, 0)');
    } else if (kind === 2 || kind === 3) {
      g.addColorStop(0.0, 'rgba(150, 148, 144, 0.34)');
      g.addColorStop(0.6, 'rgba(122, 120, 116, 0.15)');
      g.addColorStop(1.0, 'rgba(122, 120, 116, 0)');
    } else {
      g.addColorStop(0.0, 'rgba(122, 78, 46, 0.20)');
      g.addColorStop(0.65, 'rgba(104, 68, 40, 0.07)');
      g.addColorStop(1.0, 'rgba(104, 68, 40, 0)');
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx / rMax, ry / rMax);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rMax, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (let s = 0; s < 18; s++) {
    const baseX = (s + 0.5) * (w / 18);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.filter = 'blur(7px)';
    ctx.strokeStyle = s % 2 === 0 ? 'rgba(12, 10, 9, 0.34)' : 'rgba(68, 64, 60, 0.28)';
    ctx.lineWidth = 15;
    ctx.beginPath();
    for (let y = 0; y <= h; y += 24) {
      const wave = Math.sin(y * 0.012 + s * 1.1) * 14;
      const x = baseX + wave;
      if (y === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  const hairColors = [
    'rgba(14, 11, 10, 0.34)',
    'rgba(154, 152, 148, 0.34)',
    'rgba(96, 94, 92, 0.30)',
    'rgba(22, 18, 16, 0.30)',
    'rgba(122, 78, 46, 0.22)',
    'rgba(176, 172, 166, 0.24)'
  ];

  for (let i = 0; i < 7000; i++) {
    const px = rand() * w;
    const py = rand() * h;
    const len = 5 + rand() * 8;
    const angle =
      Math.PI * 0.48 +
      Math.sin(px * 0.012 + py * 0.008) * 0.22 +
      (rand() - 0.5) * 0.25;
    const dx = Math.cos(angle) * len;
    const dy = Math.sin(angle) * len;

    ctx.strokeStyle = hairColors[i % hairColors.length];
    ctx.lineWidth = 0.9 + rand() * 1.1;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + dx, py + dy);
    ctx.stroke();

    bctx.strokeStyle = rand() > 0.5 ? 'rgba(210,210,210,0.18)' : 'rgba(60,60,60,0.18)';
    bctx.lineWidth = 1.0;
    bctx.beginPath();
    bctx.moveTo(px, py);
    bctx.lineTo(px + dx, py + dy);
    bctx.stroke();
  }

  const finalCanvas = document.createElement('canvas');
  finalCanvas.width = w;
  finalCanvas.height = h;
  const fctx = finalCanvas.getContext('2d');
  fctx.filter = 'blur(0.7px)';
  fctx.drawImage(colorCanvas, 0, 0);

  const map = new THREE.CanvasTexture(finalCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 8;

  return { map, bumpMap };
}

function buildContinuousTube(
  points,
  tubularSegments,
  radialSegments,
  radiusFn,
  material,
  capEnd = true
) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, tubularSegments, 1, radialSegments, false);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const ringCount = radialSegments + 1;

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const center = curve.getPointAt(t);
    const r = Math.max(0.0004, radiusFn(t));
    for (let j = 0; j < ringCount; j++) {
      const idx = i * ringCount + j;
      const u = j / radialSegments;
      const vx = pos.getX(idx) - center.x;
      const vy = pos.getY(idx) - center.y;
      const vz = pos.getZ(idx) - center.z;
      pos.setXYZ(idx, center.x + vx * r, center.y + vy * r, center.z + vz * r);
      if (uv) uv.setXY(idx, u * 1.5, t * 2.0);
    }
  }

  if (capEnd) {
    const endCenter = curve.getPointAt(1);
    const endRingStart = tubularSegments * ringCount;
    for (let j = 0; j < ringCount; j++) {
      const idx = endRingStart + j;
      pos.setXYZ(
        idx,
        endCenter.x * 0.999 + pos.getX(idx) * 0.001,
        endCenter.y * 0.999 + pos.getY(idx) * 0.001,
        endCenter.z * 0.999 + pos.getZ(idx) * 0.001
      );
    }
  }

  if (uv) uv.needsUpdate = true;
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return { mesh, curve, geo };
}

/**
 * キジトラ猫（ブラウン×黒×灰・ぼかし毛並み・左目開/右目閉・黒鼻・黄金色耳内）を生成します。
 * @param {Object} [options]
 * @param {number} [options.seed=20261224]
 * @returns {{ group: THREE.Group, update: (elapsedTime: number) => void, dispose: () => void }}
 */
export function createTabbyCat(options = {}) {
  const { seed = 20261224 } = options;

  const { map: tabbyMap, bumpMap: tabbyBump } = createSoftBlendedTabbyMaps(seed);

  const furMat = new THREE.MeshStandardMaterial({
    map: tabbyMap,
    bumpMap: tabbyBump,
    bumpScale: 0.009,
    roughness: 0.86,
    metalness: 0.01
  });

  const innerEarMat = new THREE.MeshStandardMaterial({
    color: 0xd8a648,
    bumpMap: tabbyBump,
    bumpScale: 0.004,
    roughness: 0.62,
    metalness: 0.08
  });

  const noseMat = new THREE.MeshStandardMaterial({
    color: 0x141110,
    roughness: 0.34,
    metalness: 0.05
  });

  const pawPadMat = new THREE.MeshStandardMaterial({
    color: 0x1a1615,
    roughness: 0.68
  });

  const mouthMat = new THREE.MeshBasicMaterial({ color: 0x141110 });

  const irisMat = new THREE.MeshStandardMaterial({
    color: 0x98c24a,
    roughness: 0.18,
    metalness: 0.04
  });

  const slitMat = new THREE.MeshBasicMaterial({ color: 0x070605 });

  const linerMat = new THREE.MeshStandardMaterial({
    color: 0x141110,
    roughness: 0.65
  });

  const closedLidMat = new THREE.MeshStandardMaterial({
    map: tabbyMap,
    bumpMap: tabbyBump,
    bumpScale: 0.008,
    roughness: 0.85
  });

  const glossMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.08,
    transparent: true,
    opacity: 0.45
  });

  const whiskerMat = new THREE.MeshStandardMaterial({
    color: 0xf2e6d5,
    roughness: 0.35
  });

  const geometries = [];
  const materials = [
    furMat,
    innerEarMat,
    noseMat,
    pawPadMat,
    mouthMat,
    irisMat,
    slitMat,
    linerMat,
    closedLidMat,
    glossMat,
    whiskerMat
  ];

  const trackGeo = (g) => {
    geometries.push(g);
    return g;
  };

  const cat = new THREE.Group();

  // --- 胴体：複数パーツの組み合わせ ---
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.275, 0.02);
  cat.add(torsoGroup);

  const mainTorso = buildContinuousTube(
    [
      new THREE.Vector3(0, 0.008, -0.175),
      new THREE.Vector3(0, 0.022, -0.065),
      new THREE.Vector3(0, 0.024, 0.045),
      new THREE.Vector3(0, 0.012, 0.145)
    ],
    36,
    28,
    (t) => {
      const chest = Math.exp(-Math.pow((t - 0.68) * 3.4, 2)) * 0.022;
      const waist = -Math.exp(-Math.pow((t - 0.36) * 3.8, 2)) * 0.016;
      const rear = Math.exp(-Math.pow((t - 0.08) * 3.6, 2)) * 0.015;
      return 0.106 + chest + waist + rear;
    },
    furMat
  );
  trackGeo(mainTorso.geo);
  mainTorso.mesh.scale.set(0.84, 0.96, 1.0);
  torsoGroup.add(mainTorso.mesh);

  const chestGeo = trackGeo(new THREE.SphereGeometry(0.118, 36, 28));
  {
    const pos = chestGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(i, pos.getX(i) * 0.86, pos.getY(i) * 0.94, pos.getZ(i) * 1.18);
    }
    chestGeo.computeVertexNormals();
  }
  const chestMesh = new THREE.Mesh(chestGeo, furMat);
  chestMesh.position.set(0, 0.012, 0.085);
  chestMesh.castShadow = true;
  chestMesh.receiveShadow = true;
  torsoGroup.add(chestMesh);

  const pelvisGeo = trackGeo(new THREE.SphereGeometry(0.115, 36, 28));
  {
    const pos = pelvisGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(i, pos.getX(i) * 0.9, pos.getY(i) * 0.92, pos.getZ(i) * 1.12);
    }
    pelvisGeo.computeVertexNormals();
  }
  const pelvisMesh = new THREE.Mesh(pelvisGeo, furMat);
  pelvisMesh.position.set(0, 0.01, -0.115);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  torsoGroup.add(pelvisMesh);

  const spineRidge = buildContinuousTube(
    [
      new THREE.Vector3(0, 0.088, -0.17),
      new THREE.Vector3(0, 0.105, -0.055),
      new THREE.Vector3(0, 0.106, 0.055),
      new THREE.Vector3(0, 0.088, 0.14)
    ],
    24,
    16,
    (t) => 0.048 * Math.sin(t * Math.PI) + 0.018,
    furMat
  );
  trackGeo(spineRidge.geo);
  spineRidge.mesh.scale.set(0.95, 0.62, 1.0);
  torsoGroup.add(spineRidge.mesh);

  const torsoParts = [mainTorso.mesh, chestMesh, pelvisMesh, spineRidge.mesh].map((m) => {
    const arr = m.geometry.attributes.position.array;
    const copy = new Float32Array(arr.length);
    copy.set(arr);
    return {
      mesh: m,
      posAttr: m.geometry.attributes.position,
      basePos: copy
    };
  });

  // --- 首 ---
  const neckTube = buildContinuousTube(
    [
      new THREE.Vector3(0, 0.055, 0.14),
      new THREE.Vector3(0, 0.115, 0.188),
      new THREE.Vector3(0, 0.182, 0.228)
    ],
    20,
    22,
    (t) => 0.09 * (1 - t * 0.2) + Math.sin(t * Math.PI) * 0.005,
    furMat
  );
  trackGeo(neckTube.geo);
  neckTube.mesh.scale.set(0.84, 1.0, 0.94);
  torsoGroup.add(neckTube.mesh);

  // --- 顔 ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.448, 0.236);
  cat.add(headGroup);

  const headGeo = trackGeo(new THREE.SphereGeometry(0.105, 72, 56));
  {
    const pos = headGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      const nx = x / 0.105;
      const ny = y / 0.105;
      const nz = z / 0.105;

      x *= 0.87;
      y *= 0.92;
      z *= 1.045;

      if (nz > 0.2 && ny > -0.22 && ny < 0.5) {
        const eyeDist = Math.hypot((Math.abs(nx) - 0.42) * 1.48, (ny - 0.14) * 1.7);
        if (eyeDist < 0.78) {
          z -= (1 - eyeDist / 0.78) * 0.0085;
        }
        const browDist = Math.hypot((Math.abs(nx) - 0.42) * 1.5, (ny - 0.34) * 2.4);
        if (browDist < 0.75) {
          z += (1 - browDist / 0.75) * 0.003;
        }
      }

      if (nz > 0.18 && ny < 0.24 && ny > -0.75) {
        const f = Math.pow((nz - 0.18) / 0.82, 1.38);
        const ridge = Math.exp(-Math.pow(nx * 4.6, 2));
        x *= 1 - f * (0.46 - ridge * 0.05);
        z += f * 0.03 * (0.62 + ridge * 0.38);
        if (ny < 0) {
          y = y * (1 - f * 0.18) - f * 0.0035;
        }
      }

      if (ny < 0.06) {
        x *= 1 - Math.min(0.3, Math.max(0, -ny) * 0.3);
      }

      pos.setXYZ(i, x, y, z);
    }
    headGeo.computeVertexNormals();
  }
  const headMesh = new THREE.Mesh(headGeo, furMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  const noseGeo = trackGeo(new THREE.SphereGeometry(0.0118, 22, 18));
  {
    const pos = noseGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i) * 1.16;
      let y = pos.getY(i) * 0.76;
      let z = pos.getZ(i) * 0.82;
      if (z > 0 && Math.abs(x) > 0.004) {
        y -= 0.0012;
      }
      pos.setXYZ(i, x, y, z);
    }
    noseGeo.computeVertexNormals();
  }
  const nose = new THREE.Mesh(noseGeo, noseMat);
  nose.position.set(0, -0.013, 0.133);
  headGroup.add(nose);

  const mouthCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.02, -0.032, 0.123),
    new THREE.Vector3(-0.007, -0.026, 0.131),
    new THREE.Vector3(0, -0.024, 0.133),
    new THREE.Vector3(0.007, -0.026, 0.131),
    new THREE.Vector3(0.02, -0.032, 0.123)
  ]);
  const mouthGeo = trackGeo(new THREE.TubeGeometry(mouthCurve, 16, 0.0013, 6, false));
  const mouthLine = new THREE.Mesh(mouthGeo, mouthMat);
  headGroup.add(mouthLine);

  // 目：右目（side = +1）は閉じ、左目（side = -1）は開く
  const openPupils = [];
  [-1, 1].forEach((side) => {
    const isRightEye = side === 1;
    const singleEye = new THREE.Group();
    singleEye.position.set(side * 0.039, 0.015, 0.08);
    singleEye.rotation.y = side * 0.34;
    singleEye.rotation.x = -0.05;

    if (!isRightEye) {
      const eyeballGeo = trackGeo(new THREE.SphereGeometry(0.0195, 24, 22));
      const eyeball = new THREE.Mesh(eyeballGeo, irisMat);
      eyeball.scale.set(1.06, 0.96, 0.66);
      singleEye.add(eyeball);

      const pupilGeo = trackGeo(new THREE.SphereGeometry(0.0115, 16, 16));
      const pupil = new THREE.Mesh(pupilGeo, slitMat);
      pupil.scale.set(0.26, 1.18, 0.45);
      pupil.position.set(0, 0, 0.0125);
      singleEye.add(pupil);
      openPupils.push(pupil);

      const glossGeo = trackGeo(new THREE.SphereGeometry(0.02, 16, 14));
      const gloss = new THREE.Mesh(glossGeo, glossMat);
      gloss.scale.set(1.06, 0.96, 0.66);
      singleEye.add(gloss);

      const topLinerGeo = trackGeo(new THREE.TorusGeometry(0.02, 0.0021, 8, 22, Math.PI));
      const topLiner = new THREE.Mesh(topLinerGeo, linerMat);
      topLiner.scale.set(1.06, 0.96, 0.66);
      topLiner.rotation.z = Math.PI;
      topLiner.position.set(0, 0.001, 0.002);
      singleEye.add(topLiner);

      const botLinerGeo = trackGeo(new THREE.TorusGeometry(0.02, 0.0014, 8, 22, Math.PI));
      const botLiner = new THREE.Mesh(botLinerGeo, linerMat);
      botLiner.scale.set(1.06, 0.96, 0.66);
      botLiner.position.set(0, -0.001, 0.002);
      singleEye.add(botLiner);
    } else {
      const lidDomeGeo = trackGeo(new THREE.SphereGeometry(0.02, 22, 18));
      lidDomeGeo.scale(1.08, 0.52, 0.62);
      const lidDome = new THREE.Mesh(lidDomeGeo, closedLidMat);
      lidDome.position.set(0, 0.001, 0.003);
      singleEye.add(lidDome);

      const closedCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.02, -0.001, 0.012),
        new THREE.Vector3(-0.0095, -0.003, 0.0145),
        new THREE.Vector3(0, -0.0035, 0.015),
        new THREE.Vector3(0.0095, -0.003, 0.0145),
        new THREE.Vector3(0.02, -0.001, 0.012)
      ]);
      const closedLineGeo = trackGeo(new THREE.TubeGeometry(closedCurve, 14, 0.0016, 6, false));
      const closedLine = new THREE.Mesh(closedLineGeo, linerMat);
      singleEye.add(closedLine);
    }

    headGroup.add(singleEye);
  });

  // 耳（大きめ・広め・内側は黄金色）
  function createSlimEar(side) {
    const earPivot = new THREE.Group();
    earPivot.position.set(side * 0.068, 0.08, -0.006);
    earPivot.rotation.z = -side * 0.36;
    earPivot.rotation.x = 0.12;
    earPivot.rotation.y = -side * 0.16;

    const outerGeo = trackGeo(new THREE.ConeGeometry(0.047, 0.112, 22, 8));
    outerGeo.scale(1.02, 1.0, 0.36);
    const pos = outerGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const normY = (y + 0.056) / 0.112;
      pos.setZ(i, pos.getZ(i) - Math.pow(normY, 1.5) * 0.01);
    }
    outerGeo.computeVertexNormals();
    const outerEar = new THREE.Mesh(outerGeo, furMat);
    outerEar.position.y = 0.044;
    outerEar.castShadow = true;
    earPivot.add(outerEar);

    const innerGeo = trackGeo(new THREE.ConeGeometry(0.029, 0.08, 16));
    innerGeo.scale(0.92, 1.0, 0.22);
    const innerEar = new THREE.Mesh(innerGeo, innerEarMat);
    innerEar.position.set(0, 0.038, 0.008);
    earPivot.add(innerEar);

    return earPivot;
  }

  const leftEar = createSlimEar(-1);
  const rightEar = createSlimEar(1);
  headGroup.add(leftEar, rightEar);

  // ヒゲ（垂れ下がり）
  const whiskers = [];
  [-1, 1].forEach((side) => {
    for (let w = 0; w < 4; w++) {
      const yOff = -0.021 - w * 0.0055;
      const zOff = 0.112 - w * 0.003;
      const pts = [
        new THREE.Vector3(side * 0.021, yOff, zOff),
        new THREE.Vector3(side * 0.072, yOff - 0.014 - w * 0.002, zOff - 0.009),
        new THREE.Vector3(side * 0.136, yOff - 0.036 - w * 0.005, zOff - 0.03)
      ];
      const { mesh, geo } = buildContinuousTube(
        pts,
        12,
        6,
        (t) => 0.0013 * (1 - t * 0.8),
        whiskerMat
      );
      trackGeo(geo);
      headGroup.add(mesh);
      whiskers.push({ mesh, side, idx: w });
    }
  });

  // --- 4本脚 ---
  function createContinuousLeg({ isFront, side }) {
    const legGroup = new THREE.Group();
    const xPos = side * (isFront ? 0.07 : 0.062);
    const zPos = isFront ? 0.135 : -0.095;
    legGroup.position.set(xPos, 0, zPos);

    const pts = isFront
      ? [
          new THREE.Vector3(0, 0.265, 0.005),
          new THREE.Vector3(0, 0.165, -0.006),
          new THREE.Vector3(0, 0.082, 0.004),
          new THREE.Vector3(0, 0.021, 0.016),
          new THREE.Vector3(0, 0.012, 0.048)
        ]
      : [
          new THREE.Vector3(0, 0.285, 0.045),
          new THREE.Vector3(0, 0.25, 0.008),
          new THREE.Vector3(0, 0.172, -0.022),
          new THREE.Vector3(0, 0.085, -0.002),
          new THREE.Vector3(0, 0.021, 0.018),
          new THREE.Vector3(0, 0.012, 0.05)
        ];

    const radiusFn = (t) => {
      if (isFront) {
        if (t < 0.35) return 0.046 - t * 0.028;
        if (t < 0.78) return 0.035 - (t - 0.35) * 0.024;
        return 0.0285 + Math.sin(((t - 0.78) / 0.22) * Math.PI) * 0.0055;
      } else {
        if (t < 0.45) return 0.078 - t * 0.042;
        if (t < 0.82) return 0.054 - (t - 0.45) * 0.042;
        return 0.0305 + Math.sin(((t - 0.82) / 0.18) * Math.PI) * 0.0055;
      }
    };

    const { mesh: limbMesh, geo: limbGeo } = buildContinuousTube(pts, 32, 20, radiusFn, furMat);
    trackGeo(limbGeo);
    limbMesh.scale.set(0.94, 1.0, 1.06);
    legGroup.add(limbMesh);

    const toeZBase = isFront ? 0.05 : 0.052;
    const padZBase = isFront ? 0.03 : 0.032;

    for (let idx = 0; idx < 4; idx++) {
      const norm = (idx - 1.5) / 1.5;
      const toeGeo = trackGeo(new THREE.SphereGeometry(0.0112, 10, 10));
      toeGeo.scale(0.92, 0.78, 1.24);
      const toe = new THREE.Mesh(toeGeo, furMat);
      toe.position.set(norm * 0.0175, 0.011, toeZBase - Math.abs(norm) * 0.0045);
      toe.castShadow = true;
      toe.receiveShadow = true;
      legGroup.add(toe);
    }

    const padGeo = trackGeo(new THREE.SphereGeometry(0.02, 10, 8));
    padGeo.scale(1.05, 0.3, 1.15);
    const pad = new THREE.Mesh(padGeo, pawPadMat);
    pad.position.set(0, 0.0045, padZBase);
    legGroup.add(pad);

    return legGroup;
  }

  const legs = [
    createContinuousLeg({ isFront: true, side: -1 }),
    createContinuousLeg({ isFront: true, side: 1 }),
    createContinuousLeg({ isFront: false, side: -1 }),
    createContinuousLeg({ isFront: false, side: 1 })
  ];
  legs.forEach((l) => cat.add(l));

  // --- しっぽ ---
  const tailBasePoints = [
    new THREE.Vector3(0, 0.285, -0.145),
    new THREE.Vector3(0, 0.305, -0.215),
    new THREE.Vector3(0, 0.335, -0.275),
    new THREE.Vector3(0, 0.375, -0.325),
    new THREE.Vector3(0, 0.415, -0.36)
  ];

  const tailRadiusFn = (t) => 0.038 * (1 - t * 0.42) + Math.sin(t * Math.PI) * 0.003;
  const { mesh: tailMesh, geo: tailGeo } = buildContinuousTube(
    tailBasePoints,
    40,
    20,
    tailRadiusFn,
    furMat
  );
  trackGeo(tailGeo);
  cat.add(tailMesh);

  const tailPosAttr = tailMesh.geometry.attributes.position;
  const tailBasePositions = new Float32Array(tailPosAttr.array.length);
  tailBasePositions.set(tailPosAttr.array);

  function update(t) {
    const breath = Math.sin(t * 1.8);
    for (const part of torsoParts) {
      const { posAttr, basePos } = part;
      for (let i = 0; i < posAttr.count; i++) {
        const bx = basePos[i * 3];
        const by = basePos[i * 3 + 1];
        const bz = basePos[i * 3 + 2];

        const frontRatio = Math.max(0, Math.min(1, (bz + 0.22) / 0.44));
        const breathExpand = 1 + breath * 0.015 * (0.4 + 0.6 * frontRatio);
        const lateralSway = Math.sin(t * 1.15 - frontRatio * 1.4) * 0.005 * frontRatio;

        posAttr.setXYZ(i, bx * breathExpand + lateralSway, by * breathExpand, bz);
      }
      posAttr.needsUpdate = true;
      part.mesh.geometry.computeVertexNormals();
    }
    torsoGroup.position.y = 0.275 + breath * 0.002;

    const neckSwayY = Math.sin(t * 0.65) * 0.14 + Math.sin(t * 1.35) * 0.025;
    const neckPitchX = Math.sin(t * 0.85) * 0.045 + 0.025;
    neckTube.mesh.rotation.y = neckSwayY * 0.45;
    neckTube.mesh.rotation.x = neckPitchX * 0.45;

    headGroup.rotation.y = neckSwayY;
    headGroup.rotation.x = neckPitchX;
    headGroup.rotation.z = Math.cos(t * 0.55) * 0.04;
    headGroup.position.y = 0.448 + breath * 0.0022;

    leftEar.rotation.x = 0.12 + Math.max(0, Math.sin(t * 2.6)) * 0.05;
    rightEar.rotation.x = 0.12 + Math.max(0, Math.sin(t * 2.6 + 2.0)) * 0.06;

    const pupilScaleX = 0.26 + Math.sin(t * 0.7) * 0.045;
    openPupils.forEach((p) => {
      p.scale.x = pupilScaleX;
    });

    whiskers.forEach(({ mesh, side, idx }) => {
      mesh.rotation.y = Math.sin(t * 2.1 + idx * 0.6) * 0.022 * side;
    });

    for (let i = 0; i < tailPosAttr.count; i++) {
      const bx = tailBasePositions[i * 3];
      const by = tailBasePositions[i * 3 + 1];
      const bz = tailBasePositions[i * 3 + 2];

      const along = Math.min(1, Math.max(0, (-0.145 - bz) / 0.215));
      const sway = Math.sin(t * 2.1 - along * 2.4) * 0.032 * Math.pow(along, 1.3);
      const lift = Math.cos(t * 1.6 - along * 1.9) * 0.016 * Math.pow(along, 1.2);

      tailPosAttr.setXYZ(i, bx + sway, by + lift, bz);
    }
    tailPosAttr.needsUpdate = true;
    tailMesh.geometry.computeVertexNormals();
  }

  function dispose() {
    tabbyMap.dispose();
    tabbyBump.dispose();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  }

  return { group: cat, update, dispose };
}