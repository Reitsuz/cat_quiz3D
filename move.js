import * as THREE from 'three';

function normalizeAngleDiff(target, current) {
  let diff = (target - current) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

/**
 * キジトラ猫を草原上で移動・ジャンプ・散策させるコントローラー
 * @param {Object} options
 * @param {THREE.Object3D} options.catGroup - createTabbyCat().group
 * @param {(t: number) => void} [options.catUpdate] - createTabbyCat().update
 * @param {(x: number, z: number) => number} options.getTerrainHeight - sougen.getTerrainHeight
 * @param {Object} [options.startPos] - { x?: number, z?: number, yaw?: number }
 * @param {number} [options.maxRadius=65] - 草原内の移動可能半径
 * @param {boolean} [options.autoRoam=true] - 無操作時に自動で散策するかどうか
 * @param {boolean} [options.enableKeyboard=true] - WASD / 矢印キー / Space 入力を有効にするか
 * @param {() => void} [options.onInteractNearChest] - Eキー等で近くの宝箱を開きたいときのコールバック
 */
export function createCatMover(options = {}) {
  const {
    catGroup,
    catUpdate = null,
    getTerrainHeight,
    startPos = { x: 0, z: 4, yaw: Math.PI },
    maxRadius = 65,
    autoRoam = true,
    enableKeyboard = true,
    onInteractNearChest = null
  } = options;

  if (!catGroup) {
    throw new Error('createCatMover には catGroup が必要です。');
  }
  if (typeof getTerrainHeight !== 'function') {
    throw new Error('createCatMover には getTerrainHeight 関数が必要です。');
  }

  const initX = startPos.x ?? 0;
  const initZ = startPos.z ?? 4;
  const initY = getTerrainHeight(initX, initZ);

  catGroup.position.set(initX, initY, initZ);
  catGroup.rotation.order = 'YXZ';
  catGroup.rotation.y = startPos.yaw ?? Math.PI;

  const keys = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false
  };

  let jumpVelY = 0;
  let jumpOffsetY = 0;
  let isGrounded = true;
  let walkCycle = 0;
  let currentSpeed = 0;
  let idleTimer = 0;

  // 自動散策用の状態
  let roamState = 'idle'; // 'idle' | 'walk'
  let roamTimer = 1.5;
  let roamTargetYaw = catGroup.rotation.y;

  function triggerJump() {
    if (isGrounded) {
      jumpVelY = 4.6;
      isGrounded = false;
    }
  }

  function handleKeyDown(e) {
    if (!enableKeyboard) return;
    const tag = document.activeElement?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;

    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        keys.forward = true;
        idleTimer = 0;
        break;
      case 'KeyS':
      case 'ArrowDown':
        keys.backward = true;
        idleTimer = 0;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        keys.left = true;
        idleTimer = 0;
        break;
      case 'KeyD':
      case 'ArrowRight':
        keys.right = true;
        idleTimer = 0;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        keys.sprint = true;
        break;
      case 'Space':
        e.preventDefault();
        idleTimer = 0;
        triggerJump();
        break;
      case 'KeyE':
        if (typeof onInteractNearChest === 'function') {
          onInteractNearChest();
        }
        break;
      default:
        break;
    }
  }

  function handleKeyUp(e) {
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        keys.forward = false;
        break;
      case 'KeyS':
      case 'ArrowDown':
        keys.backward = false;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        keys.left = false;
        break;
      case 'KeyD':
      case 'ArrowRight':
        keys.right = false;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        keys.sprint = false;
        break;
      default:
        break;
    }
  }

  if (enableKeyboard && typeof window !== 'undefined') {
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
  }

  let prevElapsed = 0;

  /**
   * 毎フレーム更新
   * @param {number} elapsedTime - 経過時間（秒）
   * @param {number} [deltaTime] - 前フレームからの経過秒数
   * @param {number} [cameraYaw=0] - カメラの水平角度（入力方向をカメラ基準にする場合に指定）
   */
  function update(elapsedTime, deltaTime, cameraYaw = 0) {
    const dt =
      typeof deltaTime === 'number'
        ? deltaTime
        : Math.max(0.001, Math.min(0.1, elapsedTime - prevElapsed));
    prevElapsed = elapsedTime;

    // 1. 入力ベクトルの算出（カメラ基準）
    let moveX = 0;
    let moveZ = 0;
    if (keys.forward) moveZ -= 1;
    if (keys.backward) moveZ += 1;
    if (keys.left) moveX -= 1;
    if (keys.right) moveX += 1;

    const hasManualInput = moveX !== 0 || moveZ !== 0;
    let desiredSpeed = 0;
    let desiredYaw = catGroup.rotation.y;

    if (hasManualInput) {
      const inputVec = new THREE.Vector2(moveX, moveZ).normalize();
      // カメラの前方方向に合わせてワールドXZへ変換
      const cosY = Math.cos(cameraYaw);
      const sinY = Math.sin(cameraYaw);
      const worldDirX = inputVec.x * cosY + inputVec.y * sinY;
      const worldDirZ = -inputVec.x * sinY + inputVec.y * cosY;

      // 猫の正面はローカル +Z なので、atan2(worldDirX, worldDirZ) が向くべき yaw
      desiredYaw = Math.atan2(worldDirX, worldDirZ);
      desiredSpeed = keys.sprint ? 4.8 : 2.5;
    } else {
      idleTimer += dt;
      if (autoRoam && idleTimer > 1.8) {
        roamTimer -= dt;
        if (roamTimer <= 0) {
          if (roamState === 'idle') {
            roamState = 'walk';
            roamTimer = 1.6 + Math.random() * 2.4;
            const distFromOrigin = Math.hypot(catGroup.position.x, catGroup.position.z);
            if (distFromOrigin > maxRadius * 0.78) {
              // 草原の外周付近なら中心方向へ戻す
              roamTargetYaw = Math.atan2(-catGroup.position.x, -catGroup.position.z);
            } else {
              roamTargetYaw = catGroup.rotation.y + (Math.random() - 0.5) * 2.1;
            }
          } else {
            roamState = 'idle';
            roamTimer = 1.4 + Math.random() * 2.6;
          }
        }

        if (roamState === 'walk') {
          desiredYaw = roamTargetYaw;
          desiredSpeed = 1.45;
        }
      }
    }

    // 2. 回転・速度の補間
    const yawDiff = normalizeAngleDiff(desiredYaw, catGroup.rotation.y);
    catGroup.rotation.y += yawDiff * Math.min(1, dt * 8.5);

    currentSpeed += (desiredSpeed - currentSpeed) * Math.min(1, dt * 8.0);

    // 3. 水平移動＆草原境界クランプ
    if (currentSpeed > 0.02) {
      const fwdX = Math.sin(catGroup.rotation.y);
      const fwdZ = Math.cos(catGroup.rotation.y);
      let nextX = catGroup.position.x + fwdX * currentSpeed * dt;
      let nextZ = catGroup.position.z + fwdZ * currentSpeed * dt;

      const r = Math.hypot(nextX, nextZ);
      if (r > maxRadius) {
        const scale = maxRadius / r;
        nextX *= scale;
        nextZ *= scale;
      }
      catGroup.position.x = nextX;
      catGroup.position.z = nextZ;
    }

    // 4. ジャンプ物理
    if (!isGrounded) {
      jumpVelY -= 13.5 * dt;
      jumpOffsetY += jumpVelY * dt;
      if (jumpOffsetY <= 0) {
        jumpOffsetY = 0;
        jumpVelY = 0;
        isGrounded = true;
      }
    }

    // 5. 地形高さ追従＆傾き（ピッチ）
    const groundY = getTerrainHeight(catGroup.position.x, catGroup.position.z);
    const stepEps = 0.25;
    const aheadX = catGroup.position.x + Math.sin(catGroup.rotation.y) * stepEps;
    const aheadZ = catGroup.position.z + Math.cos(catGroup.rotation.y) * stepEps;
    const aheadY = getTerrainHeight(aheadX, aheadZ);
    const slopePitch = clamp(-Math.atan2(aheadY - groundY, stepEps) * 0.45, -0.25, 0.25);

    // 6. 猫自身の呼吸・耳・瞳孔・尻尾アニメーション更新
    if (typeof catUpdate === 'function') {
      catUpdate(elapsedTime);
    }

    // 7. 歩行時のバウンド＆ピッチ揺れ
    const speedRatio = clamp(currentSpeed / 4.8, 0, 1);
    if (speedRatio > 0.03 && isGrounded) {
      walkCycle += dt * (5.5 + speedRatio * 7.5);
    }
    const strideBob = isGrounded ? Math.abs(Math.sin(walkCycle)) * 0.022 * speedRatio : 0;
    const strideRoll = isGrounded ? Math.sin(walkCycle) * 0.035 * speedRatio : 0;

    catGroup.position.y = groundY + jumpOffsetY + strideBob;
    catGroup.rotation.x = slopePitch + (isGrounded ? Math.cos(walkCycle * 2) * 0.02 * speedRatio : -jumpVelY * 0.03);
    catGroup.rotation.z = strideRoll;
  }

  function setPosition(x, z, yaw = null) {
    const clampedR = Math.hypot(x, z);
    let tx = x;
    let tz = z;
    if (clampedR > maxRadius) {
      tx = (x / clampedR) * maxRadius;
      tz = (z / clampedR) * maxRadius;
    }
    catGroup.position.set(tx, getTerrainHeight(tx, tz), tz);
    jumpOffsetY = 0;
    jumpVelY = 0;
    isGrounded = true;
    currentSpeed = 0;
    if (typeof yaw === 'number') {
      catGroup.rotation.y = yaw;
    }
  }

  function dispose() {
    if (enableKeyboard && typeof window !== 'undefined') {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    }
  }

  return {
    group: catGroup,
    update,
    jump: triggerJump,
    setPosition,
    getState: () => ({
      position: catGroup.position.clone(),
      yaw: catGroup.rotation.y,
      speed: currentSpeed,
      isGrounded
    }),
    dispose
  };
}

/**
 * 猫を追従しつつ、ドラッグ回転・ホイールズーム・パン・視点切替ができるカメラコントローラー
 * @param {Object} options
 * @param {THREE.PerspectiveCamera} options.camera
 * @param {HTMLElement} options.domElement - renderer.domElement
 * @param {THREE.Object3D} options.targetObject - 追従する対象（猫の group など）
 * @param {(x: number, z: number) => number} [options.getTerrainHeight] - 地面めり込み防止用
 * @param {number} [options.distance=4.2]
 * @param {number} [options.minDistance=1.4]
 * @param {number} [options.maxDistance=24.0]
 * @param {number} [options.yaw=0.4]
 * @param {number} [options.pitch=0.34]
 * @param {number} [options.targetHeight=0.45]
 */
export function createCatCameraRig(options = {}) {
  const {
    camera,
    domElement,
    targetObject,
    getTerrainHeight = null,
    distance: initDistance = 4.2,
    minDistance = 1.4,
    maxDistance = 24.0,
    yaw: initYaw = 0.4,
    pitch: initPitch = 0.34,
    targetHeight = 0.45
  } = options;

  if (!camera || !domElement || !targetObject) {
    throw new Error('createCatCameraRig には camera, domElement, targetObject が必要です。');
  }

  let yaw = initYaw;
  let pitch = initPitch;
  let distance = initDistance;
  let mode = 'follow'; // 'follow' | 'free'

  const lookTarget = new THREE.Vector3();
  const panOffset = new THREE.Vector3();
  let initialized = false;

  let isDragging = false;
  let dragButton = 0;
  let lastX = 0;
  let lastY = 0;

  function toggleMode() {
    mode = mode === 'follow' ? 'free' : 'follow';
    if (mode === 'follow') {
      panOffset.set(0, 0, 0);
    }
    return mode;
  }

  function onPointerDown(e) {
    isDragging = true;
    dragButton = e.button;
    lastX = e.clientX;
    lastY = e.clientY;
  }

  function onPointerMove(e) {
    if (!isDragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;

    if (dragButton === 2 || e.shiftKey) {
      // 右クリックまたは Shift+ドラッグでパン移動
      const panSpeed = distance * 0.0022;
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);
      panOffset.x -= rightX * dx * panSpeed;
      panOffset.z -= rightZ * dx * panSpeed;
      panOffset.y += dy * panSpeed;
    } else {
      // 左ドラッグで回転
      yaw -= dx * 0.0065;
      pitch = clamp(pitch + dy * 0.006, 0.06, Math.PI * 0.46);
    }
  }

  function onPointerUp() {
    isDragging = false;
  }

  function onWheel(e) {
    e.preventDefault();
    distance = clamp(distance + e.deltaY * 0.004, minDistance, maxDistance);
  }

  function onContextMenu(e) {
    e.preventDefault();
  }

  function onKeyDown(e) {
    if (e.code === 'KeyC') {
      toggleMode();
    } else if (e.code === 'KeyR') {
      panOffset.set(0, 0, 0);
      distance = initDistance;
      pitch = initPitch;
    }
  }

  domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  domElement.addEventListener('wheel', onWheel, { passive: false });
  domElement.addEventListener('contextmenu', onContextMenu);
  window.addEventListener('keydown', onKeyDown);

  const desiredTarget = new THREE.Vector3();
  const desiredCamPos = new THREE.Vector3();

  function update(elapsedTime, deltaTime = 0.016) {
    const dt = Math.max(0.001, Math.min(0.1, deltaTime));

    desiredTarget.set(
      targetObject.position.x + panOffset.x,
      targetObject.position.y + targetHeight + panOffset.y,
      targetObject.position.z + panOffset.z
    );

    if (!initialized) {
      lookTarget.copy(desiredTarget);
      initialized = true;
    } else {
      const followLerp = mode === 'follow' ? Math.min(1, dt * 7.5) : Math.min(1, dt * 4.5);
      lookTarget.lerp(desiredTarget, followLerp);
    }

    const cosPitch = Math.cos(pitch);
    const sinPitch = Math.sin(pitch);
    desiredCamPos.set(
      lookTarget.x + Math.sin(yaw) * cosPitch * distance,
      lookTarget.y + sinPitch * distance,
      lookTarget.z + Math.cos(yaw) * cosPitch * distance
    );

    if (typeof getTerrainHeight === 'function') {
      const minGroundY = getTerrainHeight(desiredCamPos.x, desiredCamPos.z) + 0.55;
      if (desiredCamPos.y < minGroundY) {
        desiredCamPos.y = minGroundY;
      }
    }

    const camLerp = Math.min(1, dt * 10.0);
    camera.position.lerp(desiredCamPos, camLerp);
    camera.lookAt(lookTarget);
  }

  function getYaw() {
    return yaw;
  }

  function setYaw(nextYaw) {
    yaw = nextYaw;
  }

  function dispose() {
    domElement.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    domElement.removeEventListener('wheel', onWheel);
    domElement.removeEventListener('contextmenu', onContextMenu);
    window.removeEventListener('keydown', onKeyDown);
  }

  return {
    update,
    toggleMode,
    getMode: () => mode,
    getYaw,
    setYaw,
    dispose
  };
}