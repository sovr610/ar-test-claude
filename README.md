# A-Frame WebXR AR Library

A lightweight, easy-to-use WebXR AR framework library for A-Frame that enables immersive augmented reality experiences with minimal code changes.

## Features

- **Immersive AR Mode** - Full WebXR immersive-ar support
- **Hit Testing** - Place objects on real-world surfaces with tap/click
- **DOM Overlay** - Keep your UI visible during AR sessions
- **Light Estimation** - Automatically adjust lighting based on environment
- **Minimal Integration** - Add AR to any A-Frame scene with just a few attributes
- **Event-Driven API** - Easy to extend and customize
- **Zero Dependencies** - Only requires A-Frame (1.4.0+)

## Quick Start

### 1. Include the Library

```html
<!-- Include A-Frame -->
<script src="https://aframe.io/releases/1.4.0/aframe.min.js"></script>

<!-- Include WebXR AR Library -->
<script src="path/to/aframe-webxr-ar.js"></script>
```

### 2. Minimal Setup

Add three simple attributes to your existing A-Frame scene:

```html
<a-scene webxr-ar ar-hit-test ar-light-estimation>
  <a-entity camera></a-entity>

  <!-- Your 3D content -->
  <a-box position="0 0.5 -2" color="tomato"></a-box>
</a-scene>
```

### 3. Start AR

```javascript
// Start AR session
document.querySelector('a-scene').startAR();

// Listen for placement events
document.querySelector('a-scene').addEventListener('ar-placed', (e) => {
  console.log('Object placed at:', e.detail.position);
});
```

That's it! You now have a working AR experience.

## Components

### webxr-ar

The main component that enables WebXR AR functionality.

**Usage:**

```html
<a-scene webxr-ar="
  mode: immersive-ar;
  requiredFeatures: hit-test, dom-overlay;
  optionalFeatures: light-estimation, anchors;
  overlayElement: #my-overlay;
  autoStart: false;
  debug: true">
</a-scene>
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `mode` | string | `'immersive-ar'` | WebXR session mode |
| `requiredFeatures` | array | `['hit-test', 'dom-overlay']` | Required WebXR features |
| `optionalFeatures` | array | `['light-estimation', 'anchors']` | Optional WebXR features |
| `overlayElement` | selector | `'#ar-overlay'` | DOM element to use as overlay |
| `autoStart` | boolean | `false` | Auto-start AR on scene load |
| `debug` | boolean | `false` | Enable debug logging |

**Methods:**

- `startAR()` - Start the AR session
- `endAR()` - End the AR session

**Events:**

- `ar-ready` - Fired when AR is initialized (detail: `{ supported: boolean }`)
- `ar-started` - Fired when AR session starts (detail: `{ session, refSpace }`)
- `ar-ended` - Fired when AR session ends
- `ar-error` - Fired on error (detail: `{ error, message }`)

### ar-hit-test

Enables hit testing for placing objects on real-world surfaces.

**Usage:**

```html
<a-scene ar-hit-test="
  target: #my-object;
  showReticle: true;
  placeOnTap: true;
  offsetY: 0.1;
  debug: false">
</a-scene>
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `target` | selector | `null` | Target entity to position on hit test |
| `showReticle` | boolean | `true` | Show reticle indicator |
| `placeOnTap` | boolean | `true` | Place object on tap/click |
| `offsetY` | number | `0` | Vertical offset from hit point |
| `debug` | boolean | `false` | Enable debug logging |

**Events:**

- `hit-test-update` - Fired when surface detected (detail: `{ pose }`)
- `ar-placed` - Fired when object placed (detail: `{ position, quaternion }`)

### ar-light-estimation

Automatically adjusts lighting based on the real-world environment.

**Usage:**

```html
<a-scene ar-light-estimation="
  target: #my-light;
  autoCreate: true;
  debug: false">
</a-scene>
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `target` | selector | `null` | Target light entity to update |
| `autoCreate` | boolean | `true` | Auto-create light if no target |
| `debug` | boolean | `false` | Enable debug logging |

## Examples

### Example 1: Minimal AR (3 lines of code)

```html
<a-scene webxr-ar ar-hit-test ar-light-estimation>
  <a-entity camera></a-entity>
  <a-box position="0 0.5 -2" color="tomato" id="box"></a-box>
</a-scene>

<button onclick="document.querySelector('a-scene').startAR()">Start AR</button>

<script>
  document.querySelector('a-scene').addEventListener('ar-placed', (e) => {
    document.getElementById('box').setAttribute('position', e.detail.position);
  });
</script>
```

### Example 2: Custom DOM Overlay

```html
<!DOCTYPE html>
<html>
<head>
  <script src="https://aframe.io/releases/1.4.0/aframe.min.js"></script>
  <script src="aframe-webxr-ar.js"></script>
  <style>
    #ar-ui {
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 1000;
    }
  </style>
</head>
<body>

  <a-scene webxr-ar="overlayElement: #ar-ui" ar-hit-test>
    <a-entity camera></a-entity>
    <a-sphere position="0 1 -2" color="blue"></a-sphere>
  </a-scene>

  <div id="ar-ui">
    <button onclick="startAR()">Enter AR</button>
    <button onclick="stopAR()">Exit AR</button>
  </div>

  <script>
    const scene = document.querySelector('a-scene');
    function startAR() { scene.startAR(); }
    function stopAR() { scene.endAR(); }
  </script>

</body>
</html>
```

### Example 3: Multiple Objects

```html
<a-scene webxr-ar ar-hit-test>
  <a-entity camera></a-entity>
</a-scene>

<script>
  const scene = document.querySelector('a-scene');
  const shapes = ['box', 'sphere', 'cylinder', 'cone'];
  let currentIndex = 0;

  scene.addEventListener('ar-placed', (event) => {
    // Create new entity
    const entity = document.createElement('a-entity');
    const shape = shapes[currentIndex % shapes.length];

    entity.setAttribute('geometry', { primitive: shape });
    entity.setAttribute('material', { color: 'random' });
    entity.setAttribute('position', event.detail.position);

    scene.appendChild(entity);
    currentIndex++;
  });
</script>
```

## Browser Support

This library requires WebXR support with the immersive-ar session mode:

- **Android**: Chrome 81+ (recommended: Chrome 90+)
- **iOS**: Safari 15+ (with WebXR Viewer or Safari iOS 15.4+)
- **Desktop**: Limited support (Chrome with XR Device Emulation)

### Testing on Desktop

For development, use Chrome with WebXR API Emulation:

1. Open Chrome DevTools
2. Go to "More tools" → "WebXR"
3. Select "AR" mode
4. Choose a device (e.g., "Samsung Galaxy S10")

## API Reference

### Scene Methods

```javascript
const scene = document.querySelector('a-scene');

// Start AR session
scene.startAR();

// End AR session
scene.endAR();
```

### Events

```javascript
const scene = document.querySelector('a-scene');

// AR is ready
scene.addEventListener('ar-ready', (e) => {
  console.log('AR supported:', e.detail.supported);
});

// AR session started
scene.addEventListener('ar-started', (e) => {
  console.log('Session:', e.detail.session);
  console.log('Reference space:', e.detail.refSpace);
});

// AR session ended
scene.addEventListener('ar-ended', () => {
  console.log('AR session ended');
});

// AR error occurred
scene.addEventListener('ar-error', (e) => {
  console.error('AR error:', e.detail.message);
});

// Hit test detected surface
scene.addEventListener('hit-test-update', (e) => {
  console.log('Surface detected at:', e.detail.pose);
});

// Object placed in AR
scene.addEventListener('ar-placed', (e) => {
  console.log('Position:', e.detail.position);
  console.log('Rotation:', e.detail.quaternion);
});
```

## Advanced Usage

### Custom Hit Testing

```javascript
AFRAME.registerComponent('custom-placement', {
  init: function() {
    this.el.sceneEl.addEventListener('ar-placed', (e) => {
      // Custom placement logic
      const pos = e.detail.position;
      const entity = document.createElement('a-entity');

      // Customize your object
      entity.setAttribute('gltf-model', '#my-model');
      entity.setAttribute('position', pos);
      entity.setAttribute('scale', '0.5 0.5 0.5');

      this.el.sceneEl.appendChild(entity);
    });
  }
});
```

### Persistent Anchors

```javascript
AFRAME.registerComponent('ar-anchors', {
  init: function() {
    this.anchors = [];

    this.el.sceneEl.addEventListener('ar-started', (e) => {
      this.session = e.detail.session;
      this.refSpace = e.detail.refSpace;
    });

    this.el.sceneEl.addEventListener('ar-placed', async (e) => {
      if (this.session && this.session.createAnchor) {
        const pose = new XRRigidTransform(e.detail.position);
        const anchor = await this.session.createAnchor(pose, this.refSpace);
        this.anchors.push(anchor);
        console.log('Anchor created:', anchor);
      }
    });
  }
});
```

### Custom Reticle

```javascript
// Disable default reticle and create your own
<a-scene ar-hit-test="showReticle: false">
  <a-ring id="my-reticle" radius-inner="0.03" radius-outer="0.04"
          material="color: cyan; shader: flat" visible="false"></a-ring>
</a-scene>

<script>
  const scene = document.querySelector('a-scene');
  const reticle = document.getElementById('my-reticle');

  scene.addEventListener('hit-test-update', (e) => {
    const pos = e.detail.pose.transform.position;
    reticle.setAttribute('position', pos);
    reticle.setAttribute('visible', true);
  });
</script>
```

## Troubleshooting

### "AR not supported"

**Causes:**
- Device doesn't support WebXR
- Browser doesn't support immersive-ar
- Not using HTTPS (required for WebXR)
- Missing required features

**Solutions:**
- Test on compatible device (Android Chrome 81+, iOS Safari 15+)
- Serve over HTTPS or localhost
- Check browser compatibility
- Use WebXR polyfills for older browsers

### Objects not placing

**Causes:**
- Hit testing not enabled
- No surfaces detected
- Missing camera/permissions

**Solutions:**
- Ensure `ar-hit-test` component is added
- Point device at flat surface with good lighting
- Check camera permissions in browser
- Enable debug mode to see console logs

### DOM Overlay not showing

**Causes:**
- Overlay element doesn't exist
- Overlay element not specified
- DOM overlay not supported

**Solutions:**
- Create element with matching ID (default: `#ar-overlay`)
- Specify correct selector in `overlayElement` property
- Check browser support for dom-overlay feature

### Performance issues

**Solutions:**
- Reduce polygon count of 3D models
- Limit number of objects in scene
- Use efficient materials (avoid complex shaders)
- Optimize textures (use appropriate resolutions)
- Use `shadow="cast: false"` on objects if not needed

## Contributing

Contributions are welcome! Please feel free to submit issues and pull requests.

## License

MIT License - feel free to use in personal and commercial projects.

## Credits

Built with [A-Frame](https://aframe.io) and [WebXR Device API](https://www.w3.org/TR/webxr/).

## Resources

- [A-Frame Documentation](https://aframe.io/docs/)
- [WebXR Device API Specification](https://www.w3.org/TR/webxr/)
- [Immersive Web Developer Home](https://immersiveweb.dev/)
- [WebXR Samples](https://immersive-web.github.io/webxr-samples/)

---

**Need help?** Open an issue on GitHub or check out the examples in the `/examples` directory.
