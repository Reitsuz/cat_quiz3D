import * as THREE from 'three';

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function isTouchDevice() {
  if (typeof window === 'undefined') return false;
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.matchMedia?.('(pointer: coarse)').matches
  );
}

/**
 * スマホ・タブレット向けバーチャルコントローラー（左スティック・右ボタン・タッチカメラ操作）
 * @param {Object} options
 * @param {HTMLElement} [options.container=document.body] - UIを追加する親要素
 * @param {'auto'|'always'|'never'} [options.visibility='auto'] - 表示モード
 * @param {Object} [options.catMover] - createCatMover() の戻り値（指定すると移動・ジャンプを自動連携）
 * @param {Object} [options.cameraRig] - createCatCameraRig() の戻り値（指定するとカメラ回転・ズーム・切替を自動連携）
 * @param {() => number} [options.getCameraYaw] - カメラの水平角度を返す関数
 * @param {() => void} [options.onJump] - ジャンプ押下時の追加コールバック
 * @param {() => void} [options.onInteractChest] - 「開ける」ボタン押下時のコールバック
 * @param {() => void} [options.onToggleCamera] - カメラ切替ボタン押下時のコールバック
 * @param {(dx: number, dy: number) => void} [options.onCameraRotate] - 画面ドラッグでのカメラ回転コールバック
 * @param {(deltaDist: number) => void} [options.onCameraZoom] - ピンチ操作でのズームコールバック
 */
export function createMobileControls(options = {}) {
  const {
    container = typeof document !== 'undefined' ? document.body : null,
    visibility = 'auto',
    catMover = null,
    cameraRig = null,
    getCameraYaw = null,
    onJump = null,
    onInteractChest = null,
    onToggleCamera = null,
    onCameraRotate = null,
    onCameraZoom = null
  } = options;

  const shouldShow =
    visibility === 'always' || (visibility === 'auto' && isTouchDevice());

  // スティック入力状態（-1 〜 +1）
  const stickInput = {
    x: 0, // 左:-1, 右:+1
    y: 0, // 上（前進）:-1, 下（後退）:+1
    magnitude: 0,
    active: false
  };

  let styleEl = null;
  let rootEl = null;
  let stickZoneEl = null;
  let knobEl = null;
  let camModeBadgeEl = null;
  let openBtnEl = null;

  let stickTouchId = null;
  let stickCenter = { x: 0, y: 0 };
  const stickMaxRadius = 46;

  // カメラ用タッチ追跡（1本指回転・2本指ピンチ）
  const camTouches = new Map();
  let lastPinchDist = null;

  if (typeof document !== 'undefined' && container) {
    const styleId = 'sougen-mobile-controls-style';
    styleEl = document.getElementById(styleId);
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      styleEl.textContent = `
        .mc-root {
          position: fixed;
          inset: 0;
          pointer-events: none;
          z-index: 950;
          user-select: none;
          -webkit-user-select: none;
          -webkit-touch-callout: none;
          font-family: "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif;
        }
        .mc-root.is-hidden {
          display: none;
        }
        .mc-touch-area {
          position: fixed;
          inset: 0;
          pointer-events: auto;
          touch-action: none;
        }
        .mc-stick-zone {
          position: fixed;
          left: 24px;
          bottom: 28px;
          width: 128px;
          height: 128px;
          border-radius: 50%;
          background: rgba(255, 253, 246, 0.24);
          border: 2px solid rgba(255, 255, 255, 0.55);
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
          backdrop-filter: blur(4px);
          pointer-events: auto;
          touch-action: none;
          z-index: 2;
        }
        .mc-stick-knob {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 52px;
          height: 52px;
          margin-left: -26px;
          margin-top: -26px;
          border-radius: 50%;
          background: radial-gradient(circle at 35% 30%, #fff8dc, #e5a93c);
          border: 2px solid rgba(92, 52, 8, 0.55);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.28);
          transform: translate(0px, 0px);
          transition: transform 0.06s ease-out;
        }
        .mc-stick-knob.is-dragging {
          transition: none;
        }
        .mc-actions {
          position: fixed;
          right: 22px;
          bottom: 28px;
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 12px;
          pointer-events: auto;
          z-index: 2;
        }
        .mc-action-row {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .mc-btn {
          border: 2px solid rgba(255, 255, 255, 0.65);
          border-radius: 999px;
          color: #fffdf8;
          font-weight: 700;
          cursor: pointer;
          touch-action: manipulation;
          box-shadow: 0 6px 18px rgba(0, 0, 0, 0.22);
          backdrop-filter: blur(4px);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.08s ease, background-color 0.15s ease;
        }
        .mc-btn:active {
          transform: scale(0.93);
        }
        .mc-btn-open {
          width: 72px;
          height: 72px;
          font-size: 13px;
          background: rgba(217, 134, 34, 0.86);
        }
        .mc-btn-open.is-near {
          background: rgba(46, 158, 91, 0.92);
          border-color: #d8ffea;
          box-shadow: 0 0 18px rgba(72, 214, 128, 0.65);
        }
        .mc-btn-jump {
          width: 76px;
          height: 76px;
          font-size: 14px;
          background: rgba(66, 133, 214, 0.86);
        }
        .mc-btn-cam {
          height: 40px;
          padding: 0 14px;
          font-size: 12px;
          background: rgba(38, 46, 56, 0.72);
          gap: 6px;
        }
        .mc-cam-tag {
          font-size: 11px;
          padding: 2px 6px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.2);
        }
      `;
      document.head.appendChild(styleEl);
    }

    rootEl = document.createElement('div');
    rootEl.className = `mc-root${shouldShow ? '' : ' is-hidden'}`;
    rootEl.innerHTML = `
      <div class="mc-touch-area" data-mc-touch-area></div>
      <div class="mc-stick-zone" data-mc-stick-zone aria-label="移動スティック">
        <div class="mc-stick-knob" data-mc-stick-knob></div>
      </div>
      <div class="mc-actions">
        <button type="button" class="mc-btn mc-btn-cam" data-mc-cam>
          <span>視点</span>
          <span class="mc-cam-tag" data-mc-cam-tag>追従</span>
        </button>
        <div class="mc-action-row">
          <button type="button" class="mc-btn mc-btn-open" data-mc-open>開ける</button>
          <button type="button" class="mc-btn mc-btn-jump" data-mc-jump>ジャンプ</button>
        </div>
      </div>
    `;
    container.appendChild(rootEl);

    const touchAreaEl = rootEl.querySelector('[data-mc-touch-area]');
    stickZoneEl = rootEl.querySelector('[data-mc-stick-zone]');
    knobEl = rootEl.querySelector('[data-mc-stick-knob]');
    camModeBadgeEl = rootEl.querySelector('[data-mc-cam-tag]');
    openBtnEl = rootEl.querySelector('[data-mc-open]');
    const jumpBtnEl = rootEl.querySelector('[data-mc-jump]');
    const camBtnEl = rootEl.querySelector('[data-mc-cam]');

    function resetStick() {
      stickTouchId = null;
      stickInput.x = 0;
      stickInput.y = 0;
      stickInput.magnitude = 0;
      stickInput.active = false;
      if (knobEl) {
        knobEl.classList.remove('is-dragging');
        knobEl.style.transform = 'translate(0px, 0px)';
      }
    }

    function updateStickFromPoint(clientX, clientY) {
      const dx = clientX - stickCenter.x;
      const dy = clientY - stickCenter.y;
      const dist = Math.hypot(dx, dy);
      const clampedDist = Math.min(dist, stickMaxRadius);
      const angle = dist > 0.001 ? Math.atan2(dy, dx) : 0;

      const knobX = Math.cos(angle) * clampedDist;
      const knobY = Math.sin(angle) * clampedDist;

      stickInput.x = knobX / stickMaxRadius;
      stickInput.y = knobY / stickMaxRadius;
      stickInput.magnitude = clamp(clampedDist / stickMaxRadius, 0, 1);
      stickInput.active = stickInput.magnitude > 0.06;

      if (knobEl) {
        knobEl.style.transform = `translate(${knobX.toFixed(1)}px, ${knobY.toFixed(1)}px)`;
      }
    }

    stickZoneEl.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (stickTouchId !== null) return;
        const t = e.changedTouches[0];
        if (!t) return;
        stickTouchId = t.identifier;
        const rect = stickZoneEl.getBoundingClientRect();
        stickCenter = {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2
        };
        if (knobEl) knobEl.classList.add('is-dragging');
        updateStickFromPoint(t.clientX, t.clientY);
      },
      { passive: false }
    );

    stickZoneEl.addEventListener(
      'touchmove',
      (e) => {
        e.preventDefault();
        e.stopPropagation();
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === stickTouchId) {
            updateStickFromPoint(t.clientX, t.clientY);
            break;
          }
        }
      },
      { passive: false }
    );

    const onStickEnd = (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === stickTouchId) {
          resetStick();
          break;
        }
      }
    };
    stickZoneEl.addEventListener('touchend', onStickEnd, { passive: false });
    stickZoneEl.addEventListener('touchcancel', onStickEnd, { passive: false });

    // 画面タッチでのカメラ回転＆ピンチズーム
    touchAreaEl.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          camTouches.set(t.identifier, { x: t.clientX, y: t.clientY });
        }
        if (camTouches.size === 2) {
          const pts = Array.from(camTouches.values());
          lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        }
      },
      { passive: false }
    );

    touchAreaEl.addEventListener(
      'touchmove',
      (e) => {
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          const prev = camTouches.get(t.identifier);
          if (!prev) continue;

          const dx = t.clientX - prev.x;
          const dy = t.clientY - prev.y;

          if (camTouches.size === 1) {
            if (typeof onCameraRotate === 'function') {
              onCameraRotate(dx, dy);
            } else if (cameraRig && typeof cameraRig.rotateBy === 'function') {
              cameraRig.rotateBy(-dx * 0.0065, dy * 0.006);
            }
          }

          camTouches.set(t.identifier, { x: t.clientX, y: t.clientY });
        }

        if (camTouches.size === 2) {
          const pts = Array.from(camTouches.values());
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (typeof lastPinchDist === 'number' && lastPinchDist > 1) {
            const deltaDist = (lastPinchDist - dist) * 0.025;
            if (typeof onCameraZoom === 'function') {
              onCameraZoom(deltaDist);
            } else if (cameraRig && typeof cameraRig.zoomBy === 'function') {
              cameraRig.zoomBy(deltaDist);
            }
          }
          lastPinchDist = dist;
        }
      },
      { passive: false }
    );

    const onCamTouchEnd = (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        camTouches.delete(e.changedTouches[i].identifier);
      }
      if (camTouches.size < 2) {
        lastPinchDist = null;
      }
    };
    touchAreaEl.addEventListener('touchend', onCamTouchEnd, { passive: false });
    touchAreaEl.addEventListener('touchcancel', onCamTouchEnd, { passive: false });

    jumpBtnEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (catMover && typeof catMover.jump === 'function') {
        catMover.jump();
      }
      if (typeof onJump === 'function') {
        onJump();
      }
    });

    openBtnEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (typeof onInteractChest === 'function') {
        onInteractChest();
      }
    });

    camBtnEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      let nextMode = null;
      if (cameraRig && typeof cameraRig.toggleMode === 'function') {
        nextMode = cameraRig.toggleMode();
      }
      if (typeof onToggleCamera === 'function') {
        const res = onToggleCamera();
        if (typeof res === 'string') nextMode = res;
      }
      if (camModeBadgeEl && nextMode) {
        camModeBadgeEl.textContent = nextMode === 'free' ? '自由' : '追従';
      }
    });
  }

  function setVisible(visible) {
    if (!rootEl) return;
    rootEl.classList.toggle('is-hidden', !visible);
  }

  function setNearChest(isNear) {
    if (!openBtnEl) return;
    openBtnEl.classList.toggle('is-near', Boolean(isNear));
  }

  function setCameraModeLabel(mode) {
    if (!camModeBadgeEl) return;
    camModeBadgeEl.textContent = mode === 'free' ? '自由' : '追従';
  }

  /**
   * 毎フレーム更新：スティック入力を catMover へ適用します
   * @param {number} elapsedTime
   * @param {number} [deltaTime]
   * @param {number} [cameraYaw]
   */
  function update(elapsedTime, deltaTime, cameraYaw) {
    const yaw =
      typeof cameraYaw === 'number'
        ? cameraYaw
        : typeof getCameraYaw === 'function'
          ? getCameraYaw()
          : cameraRig && typeof cameraRig.getYaw === 'function'
            ? cameraRig.getYaw()
            : 0;

    if (stickInput.active && catMover && catMover.group) {
      const dt =
        typeof deltaTime === 'number' ? deltaTime : Math.max(0.001, Math.min(0.1, 0.016));
      const inputVec = new THREE.Vector2(stickInput.x, stickInput.y);
      const len = Math.min(1, inputVec.length());
      if (len > 0.001) {
        inputVec.normalize();
        const cosY = Math.cos(yaw);
        const sinY = Math.sin(yaw);
        const worldDirX = inputVec.x * cosY + inputVec.y * sinY;
        const worldDirZ = -inputVec.x * sinY + inputVec.y * cosY;

        const targetYaw = Math.atan2(worldDirX, worldDirZ);
        let diff = (targetYaw - catMover.group.rotation.y) % (Math.PI * 2);
        if (diff > Math.PI) diff -= Math.PI * 2;
        if (diff < -Math.PI) diff += Math.PI * 2;
        catMover.group.rotation.y += diff * Math.min(1, dt * 10);

        const speed = (stickInput.magnitude > 0.85 ? 4.4 : 2.6) * len;
        const nextX = catMover.group.position.x + Math.sin(catMover.group.rotation.y) * speed * dt;
        const nextZ = catMover.group.position.z + Math.cos(catMover.group.rotation.y) * speed * dt;
        if (typeof catMover.setPosition === 'function') {
          catMover.setPosition(nextX, nextZ, catMover.group.rotation.y);
        }
      }
    }

    if (cameraRig && typeof cameraRig.getMode === 'function') {
      setCameraModeLabel(cameraRig.getMode());
    }
  }

  function dispose() {
    if (rootEl && rootEl.parentNode) {
      rootEl.parentNode.removeChild(rootEl);
    }
    if (styleEl && styleEl.parentNode) {
      styleEl.parentNode.removeChild(styleEl);
    }
  }

  return {
    getInput: () => ({ ...stickInput }),
    setVisible,
    setNearChest,
    setCameraModeLabel,
    update,
    dispose
  };
}