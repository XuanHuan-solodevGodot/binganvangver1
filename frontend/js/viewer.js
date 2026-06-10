/**
 * viewer.js — Three.js 3D model viewer
 *
 * Responsibilities:
 *  - Initialize renderer, scene, camera, lighting
 *  - Load .glb / .gltf models via GLTFLoader
 *  - Handle OrbitControls (rotate / zoom / pan)
 *  - Manage loading / error / empty states
 *  - Transition animations between models (fade)
 *  - Auto-rotate toggle
 *  - Camera reset
 *
 * Extensibility:
 *  - Phase 2: loadAnimation(animationClip) for whole-word signs
 *  - Phase 4: MediaPipe overlay, skeleton visualization
 */

import * as THREE           from 'three';
import { GLTFLoader }       from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls }    from 'three/addons/controls/OrbitControls.js';
import { DRACOLoader }      from 'three/addons/loaders/DRACOLoader.js';

export class SignViewer {
  /**
   * @param {string} canvasId — id of the <canvas> element
   * @param {object} options  — { onLoadStart, onLoadEnd, onError }
   */
  constructor(canvasId, options = {}) {
    this.canvas      = document.getElementById(canvasId);
    this.options     = options;
    this.currentModel= null;    // currently loaded THREE.Group
    this.autoRotate  = false;
    this.isPlaying   = false;
    this.mixer       = null;    // AnimationMixer (for animated glb files)
    this.clock       = new THREE.Clock();
    this._initRenderer();
    this._initScene();
    this._initCamera();
    this._initLighting();
    this._initControls();
    this._initLoader();
    this._initTransitionOverlay();
    this._startRenderLoop();
    this._handleResize();
  }

  // ── Renderer ──────────────────────────────────────────────────────────────
  _initRenderer() {
    const container = this.canvas.parentElement;
    this.renderer = new THREE.WebGLRenderer({
      canvas:    this.canvas,
      antialias: true,
      alpha:     true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type    = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace   = THREE.SRGBColorSpace;
    this.renderer.toneMapping        = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure= 1.2;
  }

  // ── Scene ─────────────────────────────────────────────────────────────────
  _initScene() {
    this.scene = new THREE.Scene();
    // No background — the container CSS provides the gradient
  }

  // ── Camera ────────────────────────────────────────────────────────────────
  _initCamera() {
    const container = this.canvas.parentElement;
    const aspect = container.clientWidth / container.clientHeight;
    this.camera = new THREE.PerspectiveCamera(45, aspect, 0.01, 100);
    this.camera.position.set(0, 0.5, 2.5);
    this._defaultCameraPos = this.camera.position.clone();
    this._defaultCameraTarget = new THREE.Vector3(0, 0, 0);
  }

  // ── Lighting ─────────────────────────────────────────────────────────────
  _initLighting() {
    // Ambient fill
    const ambient = new THREE.AmbientLight(0xffffff, 0.8);
    this.scene.add(ambient);

    // Key light (warm)
    const key = new THREE.DirectionalLight(0xfff5e6, 2.0);
    key.position.set(2, 4, 3);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far  = 20;
    this.scene.add(key);

    // Fill light (cool blue)
    const fill = new THREE.DirectionalLight(0xc8e0ff, 0.7);
    fill.position.set(-3, 1, -2);
    this.scene.add(fill);

    // Rim light
    const rim = new THREE.DirectionalLight(0xb09fff, 0.5);
    rim.position.set(0, -2, -3);
    this.scene.add(rim);
  }

  // ── Controls ──────────────────────────────────────────────────────────────
  _initControls() {
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping   = true;
    this.controls.dampingFactor   = 0.08;
    this.controls.minDistance     = 0.5;
    this.controls.maxDistance     = 8;
    this.controls.maxPolarAngle   = Math.PI * 0.85;
    this.controls.enablePan       = true;
    this.controls.autoRotate      = false;
    this.controls.autoRotateSpeed = 2.0;
    this.controls.target.set(0, 0.1, 0);
    this.controls.update();
  }

  // ── GLTF Loader with Draco support ────────────────────────────────────────
  _initLoader() {
    const draco = new DRACOLoader();
    draco.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.160.1/examples/jsm/libs/draco/');

    this.loader = new GLTFLoader();
    this.loader.setDRACOLoader(draco);
  }

  // ── Transition overlay element ─────────────────────────────────────────────
  _initTransitionOverlay() {
    this.transitionEl = document.createElement('div');
    this.transitionEl.className = 'viewer-transition';
    this.canvas.parentElement.appendChild(this.transitionEl);
  }

  // ── Resize handling ───────────────────────────────────────────────────────
  _handleResize() {
    const ro = new ResizeObserver(() => {
      const container = this.canvas.parentElement;
      const w = container.clientWidth;
      const h = container.clientHeight;
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    });
    ro.observe(this.canvas.parentElement);
  }

  // ── Render loop ───────────────────────────────────────────────────────────
  _startRenderLoop() {
    const animate = () => {
      requestAnimationFrame(animate);
      const delta = this.clock.getDelta();
      if (this.mixer) this.mixer.update(delta);
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    };
    animate();
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Public API
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Load a .glb / .gltf model by URL.
   * Handles fade transition, previous model disposal, errors.
   * @param {string}  modelUrl  — path to model file, e.g. /models/A.glb
   * @param {boolean} transition — animate fade (default true)
   * @returns {Promise<void>}
   */
  async loadModel(modelUrl, transition = true) {
    this.options.onLoadStart?.();

    if (transition) {
      await this._fadeOut();
    }

    // Remove old model
    if (this.currentModel) {
      this.scene.remove(this.currentModel);
      this._disposeObject(this.currentModel);
      this.currentModel = null;
    }
    if (this.mixer) {
      this.mixer.stopAllAction();
      this.mixer = null;
    }

    try {
      const gltf = await this._loadGLTF(modelUrl);
      const model = gltf.scene;

      // Centre and scale the model to fit nicely
      this._fitModel(model);

      model.traverse((child) => {
        if (child.isMesh) {
          child.castShadow    = true;
          child.receiveShadow = true;
        }
      });

      this.scene.add(model);
      this.currentModel = model;

      // Play embedded animations if any
      if (gltf.animations && gltf.animations.length > 0) {
        this.mixer = new THREE.AnimationMixer(model);
        gltf.animations.forEach((clip) => {
          this.mixer.clipAction(clip).play();
        });
      }

      if (transition) {
        await this._fadeIn();
      }

      this.options.onLoadEnd?.();
    } catch (err) {
      console.error('[Viewer] Failed to load model:', modelUrl, err);
      if (transition) await this._fadeIn();
      this.options.onError?.(err, modelUrl);
    }
  }

  /**
   * Promise wrapper around GLTFLoader.load
   * @param {string} url
   * @returns {Promise<GLTF>}
   */
  _loadGLTF(url) {
    return new Promise((resolve, reject) => {
      this.loader.load(
        url,
        (gltf) => resolve(gltf),
        (progress) => {
          if (progress.total > 0) {
            const pct = Math.round((progress.loaded / progress.total) * 100);
            this.options.onProgress?.(pct);
          }
        },
        (error) => reject(error)
      );
    });
  }

  /**
   * Centre and scale model to fit within a ~1.6 unit bounding sphere.
   */
  _fitModel(model) {
    const box = new THREE.Box3().setFromObject(model);
    const size   = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z);
    const scale  = 1.6 / maxDim;
    model.scale.setScalar(scale);

    // Re-compute after scaling
    box.setFromObject(model);
    box.getCenter(center);
    model.position.sub(center); // centre on origin
    model.position.y += size.y * scale * 0.05; // nudge slightly up
  }

  /**
   * Dispose geometry + materials of an object tree to free GPU memory.
   */
  _disposeObject(obj) {
    obj.traverse((child) => {
      if (child.isMesh) {
        child.geometry?.dispose();
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => {
          if (m) {
            m.map?.dispose();
            m.normalMap?.dispose();
            m.roughnessMap?.dispose();
            m.metalnessMap?.dispose();
            m.dispose();
          }
        });
      }
    });
  }

  // ── Fade helpers ──────────────────────────────────────────────────────────
  _fadeOut() {
    return new Promise((resolve) => {
      this.transitionEl.classList.add('fade-in');
      setTimeout(resolve, 220);
    });
  }

  _fadeIn() {
    return new Promise((resolve) => {
      this.transitionEl.classList.remove('fade-in');
      this.transitionEl.classList.add('fade-out');
      setTimeout(() => {
        this.transitionEl.classList.remove('fade-out');
        resolve();
      }, 220);
    });
  }

  // ── Camera reset ──────────────────────────────────────────────────────────
  resetCamera() {
    this.camera.position.copy(this._defaultCameraPos);
    this.controls.target.copy(this._defaultCameraTarget);
    this.controls.update();
  }

  // ── Auto-rotate toggle ────────────────────────────────────────────────────
  setAutoRotate(enabled) {
    this.autoRotate            = enabled;
    this.controls.autoRotate   = enabled;
  }

  toggleAutoRotate() {
    this.setAutoRotate(!this.autoRotate);
    return this.autoRotate;
  }

  // ── Clear scene ───────────────────────────────────────────────────────────
  clear() {
    if (this.currentModel) {
      this.scene.remove(this.currentModel);
      this._disposeObject(this.currentModel);
      this.currentModel = null;
    }
    if (this.mixer) {
      this.mixer.stopAllAction();
      this.mixer = null;
    }
  }
}
