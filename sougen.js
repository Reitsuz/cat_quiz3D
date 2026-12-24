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

/**
 * 広大な草原（なだらかな地形・雲アリの明るい空・風にそよぐ草・野花）を生成します。
 * @param {Object} [options]
 * @param {number} [options.terrainSize=180]
 * @param {number} [options.grassCount=14000]
 * @param {number} [options.flowerCount=900]
 * @param {number} [options.seed=77315]
 * @returns {{
 *   group: THREE.Group,
 *   getTerrainHeight: (x: number, z: number) => number,
 *   sunLight: THREE.DirectionalLight,
 *   horizonColor: THREE.Color,
 *   update: (elapsedTime: number, deltaTime?: number) => void,
 *   dispose: () => void
 * }}
 */
export function createSougen(options = {}) {
  const {
    terrainSize = 180,
    grassCount = 14000,
    flowerCount = 900,
    seed = 77315
  } = options;

  const sougenGroup = new THREE.Group();
  const geometries = [];
  const materials = [];
  const textures = [];

  const trackGeo = (g) => {
    geometries.push(g);
    return g;
  };
  const trackMat = (m) => {
    materials.push(m);
    return m;
  };

  // --- ライティング（明るい昼間の太陽＋空と草のバウンス光） ---
  const hemiLight = new THREE.HemisphereLight(0xdff2ff, 0x6c8c3b, 1.25);
  sougenGroup.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff6e5, 2.4);
  sunLight.position.set(38, 52, -28);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 5;
  sunLight.shadow.camera.far = 180;
  const sd = 45;
  sunLight.shadow.camera.left = -sd;
  sunLight.shadow.camera.right = sd;
  sunLight.shadow.camera.top = sd;
  sunLight.shadow.camera.bottom = -sd;
  sunLight.shadow.bias = -0.0004;
  sougenGroup.add(sunLight);

  const horizonColor = new THREE.Color(0xcbe8ff);

  // --- 明るい空（グラデーションスカイドーム） ---
  const skyGeo = trackGeo(new THREE.SphereGeometry(280, 48, 32));
  const skyMat = trackMat(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x4aa3f0) },
        midColor: { value: new THREE.Color(0x8ecaf8) },
        bottomColor: { value: new THREE.Color(0xdaf0ff) },
        sunDir: { value: sunLight.position.clone().normalize() }
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 bottomColor;
        uniform vec3 sunDir;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 col = mix(bottomColor, midColor, smoothstep(0.0, 0.32, h));
          col = mix(col, topColor, smoothstep(0.32, 0.92, h));
          float sunAmt = max(dot(dir, sunDir), 0.0);
          col += vec3(1.0, 0.96, 0.85) * pow(sunAmt, 64.0) * 0.55;
          col += vec3(1.0, 0.94, 0.78) * pow(sunAmt, 8.0) * 0.14;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    })
  );
  sougenGroup.add(new THREE.Mesh(skyGeo, skyMat));

  // --- 雲（立体的な白い雲群） ---
  const cloudGroup = new THREE.Group();
  sougenGroup.add(cloudGroup);

  const cloudMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      metalness: 0.0
    })
  );

  const cloudRand = mulberry32(seed + 11106);
  const clouds = [];

  for (let c = 0; c < 26; c++) {
    const singleCloud = new THREE.Group();
    const puffs = 5 + Math.floor(cloudRand() * 6);
    for (let p = 0; p < puffs; p++) {
      const pr = 3.2 + cloudRand() * 4.5;
      const puffGeo = trackGeo(new THREE.SphereGeometry(pr, 16, 12));
      puffGeo.scale(1.25, 0.68, 1.05);
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      puff.position.set(
        (p - puffs * 0.5) * 4.2 + (cloudRand() - 0.5) * 2.5,
        (cloudRand() - 0.5) * 1.6,
        (cloudRand() - 0.5) * 3.0
      );
      singleCloud.add(puff);
    }

    const angle = (c / 26) * Math.PI * 2 + cloudRand() * 0.3;
    const dist = 28 + cloudRand() * 110;
    singleCloud.position.set(
      Math.cos(angle) * dist,
      18 + cloudRand() * 24,
      Math.sin(angle) * dist - 20
    );
    const sc = 0.85 + cloudRand() * 1.1;
    singleCloud.scale.setScalar(sc);
    cloudGroup.add(singleCloud);
    clouds.push({
      mesh: singleCloud,
      speed: 0.35 + cloudRand() * 0.45,
      baseY: singleCloud.position.y,
      phase: cloudRand() * Math.PI * 2
    });
  }

  // --- 広大な草原の地形 ---
  function getTerrainHeight(x, z) {
    const gentle =
      Math.sin(x * 0.025) * Math.cos(z * 0.022) * 2.4 +
      Math.sin(x * 0.06 + z * 0.045) * 0.85;
    const farHills =
      Math.max(0, Math.hypot(x, z) - 35) *
      0.022 *
      (0.6 + 0.4 * Math.sin(x * 0.015 - z * 0.012));
    return gentle + farHills;
  }

  const terrainSegs = 160;
  const terrainGeo = trackGeo(
    new THREE.PlaneGeometry(terrainSize, terrainSize, terrainSegs, terrainSegs)
  );
  terrainGeo.rotateX(-Math.PI / 2);

  const tPos = terrainGeo.attributes.position;
  const tColors = new Float32Array(tPos.count * 3);
  const cLush = new THREE.Color(0x6da63a);
  const cMeadow = new THREE.Color(0x88b846);
  const cSunlit = new THREE.Color(0xa6c852);

  const terrainRand = mulberry32(seed - 35413);
  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const z = tPos.getZ(i);
    const y = getTerrainHeight(x, z);
    tPos.setY(i, y);

    const mixFactor = Math.min(1, Math.max(0, (y + 2.5) / 7.5));
    const col = cLush.clone().lerp(cMeadow, mixFactor);
    if (terrainRand() > 0.65) col.lerp(cSunlit, 0.28);
    tColors[i * 3] = col.r;
    tColors[i * 3 + 1] = col.g;
    tColors[i * 3 + 2] = col.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(tColors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.0
    })
  );
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  sougenGroup.add(terrain);

  // --- 風にそよぐ草むら ---
  const bladeGeo = trackGeo(new THREE.ConeGeometry(0.055, 0.68, 4, 3));
  bladeGeo.translate(0, 0.34, 0);
  const bPos = bladeGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const by = bPos.getY(i);
    const ratio = by / 0.68;
    bPos.setZ(i, bPos.getZ(i) + ratio * ratio * 0.14);
  }
  bladeGeo.computeVertexNormals();

  const grassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.0
    })
  );
  const grassInst = new THREE.InstancedMesh(bladeGeo, grassMat, grassCount);
  grassInst.receiveShadow = true;

  const grassRand = mulberry32(seed);
  const dummy = new THREE.Object3D();
  const grassData = [];
  const gColor = new THREE.Color();

  for (let i = 0; i < grassCount; i++) {
    const radius = Math.pow(grassRand(), 0.68) * 58;
    const theta = grassRand() * Math.PI * 2;
    const gx = Math.cos(theta) * radius;
    const gz = Math.sin(theta) * radius - 8;
    const gy = getTerrainHeight(gx, gz);

    const scaleY = 0.65 + grassRand() * 0.95;
    const scaleXZ = 0.75 + grassRand() * 0.65;
    const rotY = grassRand() * Math.PI * 2;

    dummy.position.set(gx, gy - 0.03, gz);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(scaleXZ, scaleY, scaleXZ);
    dummy.updateMatrix();
    grassInst.setMatrixAt(i, dummy.matrix);

    gColor.setHSL(
      0.22 + (grassRand() - 0.5) * 0.04,
      0.52 + grassRand() * 0.18,
      0.36 + grassRand() * 0.16
    );
    grassInst.setColorAt(i, gColor);

    grassData.push({
      x: gx,
      y: gy - 0.03,
      z: gz,
      rotY,
      scaleXZ,
      scaleY,
      phase: grassRand() * Math.PI * 2
    });
  }
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  sougenGroup.add(grassInst);

  // --- ところどころに咲く小さな野花 ---
  const flowerGeo = trackGeo(new THREE.DodecahedronGeometry(0.065, 0));
  const flowerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.6
    })
  );
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  const fRand = mulberry32(seed + 13197);
  const fPalette = [0xfff8d6, 0xffe46b, 0xffffff, 0xffd6e0];
  const fCol = new THREE.Color();

  for (let i = 0; i < flowerCount; i++) {
    const radius = Math.pow(fRand(), 0.7) * 52;
    const theta = fRand() * Math.PI * 2;
    const fx = Math.cos(theta) * radius;
    const fz = Math.sin(theta) * radius - 8;
    const fy = getTerrainHeight(fx, fz) + 0.36 + fRand() * 0.18;

    dummy.position.set(fx, fy, fz);
    dummy.rotation.set(fRand() * 0.4, fRand() * Math.PI * 2, fRand() * 0.4);
    dummy.scale.setScalar(0.7 + fRand() * 0.75);
    dummy.updateMatrix();
    flowerInst.setMatrixAt(i, dummy.matrix);

    fCol.setHex(fPalette[i % fPalette.length]);
    flowerInst.setColorAt(i, fCol);
  }
  flowerInst.instanceMatrix.needsUpdate = true;
  if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
  sougenGroup.add(flowerInst);

  let prevTime = 0;

  function update(elapsedTime, deltaTime) {
    const dt =
      typeof deltaTime === 'number'
        ? deltaTime
        : Math.max(0, Math.min(0.1, elapsedTime - prevTime));
    prevTime = elapsedTime;

    for (const cl of clouds) {
      cl.mesh.position.x += cl.speed * dt;
      if (cl.mesh.position.x > 140) cl.mesh.position.x = -140;
      cl.mesh.position.y = cl.baseY + Math.sin(elapsedTime * 0.35 + cl.phase) * 0.45;
    }

    const updateLimit = Math.min(grassCount, 4500);
    for (let i = 0; i < updateLimit; i++) {
      const g = grassData[i];
      const wind =
        Math.sin(elapsedTime * 1.8 + g.x * 0.14 + g.z * 0.11 + g.phase) * 0.16 +
        Math.cos(elapsedTime * 1.1 + g.x * 0.06) * 0.06;
      dummy.position.set(g.x, g.y, g.z);
      dummy.rotation.set(wind, g.rotY, wind * 0.45);
      dummy.scale.set(g.scaleXZ, g.scaleY, g.scaleXZ);
      dummy.updateMatrix();
      grassInst.setMatrixAt(i, dummy.matrix);
    }
    grassInst.instanceMatrix.needsUpdate = true;
  }

  function dispose() {
    textures.forEach((t) => t.dispose());
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  }

  return {
    group: sougenGroup,
    getTerrainHeight,
    sunLight,
    horizonColor,
    update,
    dispose
  };
}