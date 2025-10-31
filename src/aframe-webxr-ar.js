/**
 * A-Frame WebXR AR Library
 * Enables immersive AR experiences with minimal code changes
 */

/* global AFRAME, THREE */

if (typeof AFRAME === 'undefined') {
  throw new Error('Component attempted to register before AFRAME was available.');
}

/**
 * WebXR AR Component
 * Add to your a-scene: <a-scene webxr-ar>
 */
AFRAME.registerComponent('webxr-ar', {
  schema: {
    // AR session mode (default: immersive-ar)
    mode: { type: 'string', default: 'immersive-ar' },

    // Required features for AR session
    requiredFeatures: { type: 'array', default: ['hit-test', 'dom-overlay'] },

    // Optional features
    optionalFeatures: { type: 'array', default: ['light-estimation', 'anchors'] },

    // DOM overlay element selector
    overlayElement: { type: 'string', default: '#ar-overlay' },

    // Auto-start AR on scene load (set to false for manual button)
    autoStart: { type: 'boolean', default: false },

    // Show debug info
    debug: { type: 'boolean', default: false }
  },

  init: function () {
    this.xrSession = null;
    this.xrRefSpace = null;
    this.isARSupported = false;

    // Bind methods
    this.onSessionStarted = this.onSessionStarted.bind(this);
    this.onSessionEnded = this.onSessionEnded.bind(this);
    this.checkARSupport = this.checkARSupport.bind(this);
    this.startAR = this.startAR.bind(this);
    this.endAR = this.endAR.bind(this);

    // Check AR support
    this.checkARSupport();

    // Set up scene for AR
    this.setupScene();

    // Emit ready event
    this.el.emit('ar-ready', { supported: this.isARSupported });

    if (this.data.debug) {
      console.log('[WebXR AR] Component initialized', this.data);
    }

    // Auto-start if enabled
    if (this.data.autoStart) {
      // Delay to ensure scene is fully loaded
      setTimeout(() => this.startAR(), 1000);
    }

    // Expose methods globally for easy access
    this.el.startAR = this.startAR;
    this.el.endAR = this.endAR;
  },

  setupScene: function () {
    const sceneEl = this.el;

    // Ensure the scene has a renderer with proper settings for AR
    if (sceneEl.renderer) {
      sceneEl.renderer.xr.enabled = true;
      sceneEl.renderer.alpha = true;
    }

    // Add vr-mode-ui attribute if not present (to customize Enter VR button)
    if (!sceneEl.hasAttribute('vr-mode-ui')) {
      sceneEl.setAttribute('vr-mode-ui', 'enabled: false');
    }
  },

  checkARSupport: async function () {
    if ('xr' in navigator) {
      try {
        this.isARSupported = await navigator.xr.isSessionSupported(this.data.mode);

        if (this.data.debug) {
          console.log('[WebXR AR] AR Support:', this.isARSupported);
        }
      } catch (error) {
        console.warn('[WebXR AR] Error checking AR support:', error);
        this.isARSupported = false;
      }
    } else {
      console.warn('[WebXR AR] WebXR not available');
      this.isARSupported = false;
    }
  },

  startAR: async function () {
    if (!this.isARSupported) {
      console.warn('[WebXR AR] AR not supported on this device');
      this.el.emit('ar-error', { message: 'AR not supported' });
      return;
    }

    if (this.xrSession) {
      console.warn('[WebXR AR] AR session already active');
      return;
    }

    try {
      // Build session init options
      const sessionInit = {
        requiredFeatures: [...this.data.requiredFeatures],
        optionalFeatures: [...this.data.optionalFeatures]
      };

      // Add DOM overlay if element exists
      const overlayElement = document.querySelector(this.data.overlayElement);
      if (overlayElement && this.data.requiredFeatures.includes('dom-overlay')) {
        sessionInit.domOverlay = { root: overlayElement };
      }

      if (this.data.debug) {
        console.log('[WebXR AR] Starting AR session with options:', sessionInit);
      }

      // Request AR session
      const session = await navigator.xr.requestSession(this.data.mode, sessionInit);

      this.xrSession = session;
      this.onSessionStarted(session);

    } catch (error) {
      console.error('[WebXR AR] Failed to start AR:', error);
      this.el.emit('ar-error', { error: error, message: error.message });
    }
  },

  onSessionStarted: async function (session) {
    session.addEventListener('end', this.onSessionEnded);

    // Set up reference space
    try {
      this.xrRefSpace = await session.requestReferenceSpace('local-floor');

      if (this.data.debug) {
        console.log('[WebXR AR] Reference space created:', this.xrRefSpace);
      }
    } catch (error) {
      console.error('[WebXR AR] Error creating reference space:', error);
      // Fallback to viewer reference space
      this.xrRefSpace = await session.requestReferenceSpace('viewer');
    }

    // Connect session to Three.js renderer
    const sceneEl = this.el;
    const renderer = sceneEl.renderer;

    if (renderer) {
      await renderer.xr.setSession(session);

      if (this.data.debug) {
        console.log('[WebXR AR] Session connected to renderer');
      }
    }

    // Emit session started event
    this.el.emit('ar-started', {
      session: session,
      refSpace: this.xrRefSpace
    });

    if (this.data.debug) {
      console.log('[WebXR AR] AR session started');
    }
  },

  onSessionEnded: function () {
    this.xrSession = null;
    this.xrRefSpace = null;

    this.el.emit('ar-ended');

    if (this.data.debug) {
      console.log('[WebXR AR] AR session ended');
    }
  },

  endAR: function () {
    if (this.xrSession) {
      this.xrSession.end();
    }
  },

  remove: function () {
    this.endAR();
  }
});

/**
 * AR Hit Test Component
 * Add to an entity to enable hit testing: <a-entity ar-hit-test>
 * Place objects on real-world surfaces
 */
AFRAME.registerComponent('ar-hit-test', {
  schema: {
    // Target element to position based on hit test
    target: { type: 'selector' },

    // Whether to show a reticle/indicator
    showReticle: { type: 'boolean', default: true },

    // Whether to auto-place on tap
    placeOnTap: { type: 'boolean', default: true },

    // Offset from the hit point
    offsetY: { type: 'number', default: 0 },

    // Debug mode
    debug: { type: 'boolean', default: false }
  },

  init: function () {
    this.xrSession = null;
    this.xrRefSpace = null;
    this.xrHitTestSource = null;
    this.reticle = null;
    this.lastHitTest = null;

    // Bind methods
    this.onARStarted = this.onARStarted.bind(this);
    this.onAREnded = this.onAREnded.bind(this);
    this.onSelect = this.onSelect.bind(this);

    // Listen for AR session events
    this.el.sceneEl.addEventListener('ar-started', this.onARStarted);
    this.el.sceneEl.addEventListener('ar-ended', this.onAREnded);

    // Create reticle
    if (this.data.showReticle) {
      this.createReticle();
    }
  },

  createReticle: function () {
    // Create a simple ring reticle
    const reticleEntity = document.createElement('a-entity');
    reticleEntity.setAttribute('geometry', {
      primitive: 'ring',
      radiusInner: 0.04,
      radiusOuter: 0.05
    });
    reticleEntity.setAttribute('material', {
      color: '#fff',
      opacity: 0.7,
      shader: 'flat'
    });
    reticleEntity.setAttribute('rotation', '-90 0 0');
    reticleEntity.setAttribute('visible', false);

    this.el.sceneEl.appendChild(reticleEntity);
    this.reticle = reticleEntity;
  },

  onARStarted: function (event) {
    this.xrSession = event.detail.session;
    this.xrRefSpace = event.detail.refSpace;

    // Request hit test source
    this.xrSession.requestHitTestSource({ space: this.xrSession.viewerSpace })
      .then((hitTestSource) => {
        this.xrHitTestSource = hitTestSource;

        if (this.data.debug) {
          console.log('[AR Hit Test] Hit test source created');
        }
      })
      .catch((error) => {
        console.warn('[AR Hit Test] Could not create hit test source:', error);
      });

    // Listen for select events (tap/click in AR)
    if (this.data.placeOnTap) {
      this.xrSession.addEventListener('select', this.onSelect);
    }

    // Start the update loop
    this.el.sceneEl.renderer.xr.setAnimationLoop((time, frame) => {
      this.onFrame(frame);
    });
  },

  onAREnded: function () {
    if (this.xrHitTestSource) {
      this.xrHitTestSource.cancel();
      this.xrHitTestSource = null;
    }

    if (this.reticle) {
      this.reticle.setAttribute('visible', false);
    }

    this.xrSession = null;
    this.xrRefSpace = null;
  },

  onFrame: function (frame) {
    if (!frame || !this.xrHitTestSource || !this.xrRefSpace) {
      return;
    }

    // Get hit test results
    const hitTestResults = frame.getHitTestResults(this.xrHitTestSource);

    if (hitTestResults.length > 0) {
      const hit = hitTestResults[0];
      const pose = hit.getPose(this.xrRefSpace);

      if (pose) {
        this.lastHitTest = pose;

        // Update reticle position
        if (this.reticle) {
          this.reticle.setAttribute('visible', true);

          const position = pose.transform.position;
          this.reticle.object3D.position.set(
            position.x,
            position.y + this.data.offsetY,
            position.z
          );

          // Match surface orientation
          const orientation = pose.transform.orientation;
          this.reticle.object3D.quaternion.set(
            orientation.x,
            orientation.y,
            orientation.z,
            orientation.w
          );
        }

        // Emit hit test update event
        this.el.emit('hit-test-update', { pose: pose });
      }
    } else {
      // No hit test results
      if (this.reticle) {
        this.reticle.setAttribute('visible', false);
      }
      this.lastHitTest = null;
    }
  },

  onSelect: function () {
    if (!this.lastHitTest) {
      return;
    }

    const position = this.lastHitTest.transform.position;
    const orientation = this.lastHitTest.transform.orientation;

    // Place the target entity if specified
    if (this.data.target) {
      this.data.target.object3D.position.set(
        position.x,
        position.y + this.data.offsetY,
        position.z
      );
      this.data.target.object3D.quaternion.set(
        orientation.x,
        orientation.y,
        orientation.z,
        orientation.w
      );
      this.data.target.setAttribute('visible', true);
    }

    // Emit placement event
    this.el.emit('ar-placed', {
      position: { x: position.x, y: position.y, z: position.z },
      quaternion: { x: orientation.x, y: orientation.y, z: orientation.z, w: orientation.w }
    });

    if (this.data.debug) {
      console.log('[AR Hit Test] Object placed at:', position);
    }
  },

  remove: function () {
    this.el.sceneEl.removeEventListener('ar-started', this.onARStarted);
    this.el.sceneEl.removeEventListener('ar-ended', this.onAREnded);

    if (this.reticle) {
      this.reticle.parentNode.removeChild(this.reticle);
    }
  }
});

/**
 * AR Light Estimation Component
 * Add to a-scene to automatically adjust lighting based on environment
 * <a-scene ar-light-estimation>
 */
AFRAME.registerComponent('ar-light-estimation', {
  schema: {
    // Target light entity to update
    target: { type: 'selector' },

    // Auto-create light if no target specified
    autoCreate: { type: 'boolean', default: true },

    // Debug mode
    debug: { type: 'boolean', default: false }
  },

  init: function () {
    this.xrSession = null;
    this.lightProbe = null;
    this.targetLight = null;

    // Bind methods
    this.onARStarted = this.onARStarted.bind(this);
    this.onAREnded = this.onAREnded.bind(this);

    // Listen for AR session events
    this.el.addEventListener('ar-started', this.onARStarted);
    this.el.addEventListener('ar-ended', this.onAREnded);

    // Set up target light
    if (this.data.target) {
      this.targetLight = this.data.target;
    } else if (this.data.autoCreate) {
      this.createLight();
    }
  },

  createLight: function () {
    const lightEntity = document.createElement('a-entity');
    lightEntity.setAttribute('light', {
      type: 'directional',
      intensity: 1
    });
    this.el.appendChild(lightEntity);
    this.targetLight = lightEntity;
  },

  onARStarted: function (event) {
    this.xrSession = event.detail.session;

    // Start update loop
    this.el.sceneEl.renderer.xr.setAnimationLoop((time, frame) => {
      this.onFrame(frame);
    });
  },

  onAREnded: function () {
    this.xrSession = null;
    this.lightProbe = null;
  },

  onFrame: function (frame) {
    if (!frame || !this.xrSession) {
      return;
    }

    const lightEstimate = frame.lightEstimate;

    if (lightEstimate && this.targetLight) {
      // Update light intensity based on estimate
      if (lightEstimate.primaryLightIntensity) {
        const intensity = Math.max(0.5, lightEstimate.primaryLightIntensity.x);

        this.targetLight.setAttribute('light', 'intensity', intensity);

        if (this.data.debug && Math.random() < 0.01) { // Log occasionally
          console.log('[AR Light Estimation] Intensity:', intensity);
        }
      }

      // Update light direction if available
      if (lightEstimate.primaryLightDirection) {
        const dir = lightEstimate.primaryLightDirection;
        this.targetLight.object3D.position.set(dir.x * 10, dir.y * 10, dir.z * 10);
        this.targetLight.object3D.lookAt(0, 0, 0);
      }
    }
  },

  remove: function () {
    this.el.removeEventListener('ar-started', this.onARStarted);
    this.el.removeEventListener('ar-ended', this.onAREnded);
  }
});

console.log('[WebXR AR Library] Components registered successfully');
