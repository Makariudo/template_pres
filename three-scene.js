import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

export function setupThreeScene(revealInstance) {
  const container = document.getElementById('canvas-container');
  const ui = document.getElementById('three-ui');
  const btn = document.getElementById('start-exploration');

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x131313);
  scene.fog = new THREE.FogExp2(0x131313, 0.05);

  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.y = 1.6;

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const controls = new PointerLockControls(camera, document.body);

  btn.addEventListener('click', () => {
    container.style.display = 'block';
    ui.classList.remove('hidden');
    controls.lock();
  });

  controls.addEventListener('unlock', () => {
    container.style.display = 'none';
    ui.classList.add('hidden');
  });

  // Ambient light (Very low for realistic harsh space shadows)
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.05);
  scene.add(ambientLight);

  // Natural sunlight (DirectionalLight) casting long shadows
  const sunLight = new THREE.DirectionalLight(0xfff7e6, 2.5); // slightly warm white
  sunLight.position.set(-50, 20, 50); // Low angle
  sunLight.castShadow = true;
  sunLight.shadow.camera.left = -30;
  sunLight.shadow.camera.right = 30;
  sunLight.shadow.camera.top = 30;
  sunLight.shadow.camera.bottom = -30;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  scene.add(sunLight);

  // Procedural Complex Lunar Textures (Color + Bump)
  function createLunarTextures(size) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // 1. Base high frequency noise (dust/regolith)
    for (let x = 0; x < size; x += 2) {
      for (let y = 0; y < size; y += 2) {
        const g = 60 + Math.random() * 40; // baseline grey
        ctx.fillStyle = `rgb(${g},${g},${g})`;
        ctx.fillRect(x, y, 2, 2);
      }
    }
    
    // 2. Add medium craters/spots (darker inside, lighter rim)
    for (let i = 0; i < 200; i++) {
      const cx = Math.random() * size;
      const cy = Math.random() * size;
      const r = Math.random() * 10 + 2; // crater radius
      const g = 30 + Math.random() * 20; // darker inside
      ctx.fillStyle = `rgb(${g},${g},${g})`;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      // highlight rim of crater
      ctx.strokeStyle = `rgb(${g + 80},${g + 80},${g + 80})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    
    // 3. Add large impact streaks (ejecta rays common on moon)
    for (let i = 0; i < 40; i++) {
      const cx = Math.random() * size;
      const cy = Math.random() * size;
      ctx.strokeStyle = `rgba(180, 180, 210, 0.07)`; // slight bluish/white ejecta dust
      ctx.lineWidth = Math.random() * 20 + 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + (Math.random() - 0.5) * 400, cy + (Math.random() - 0.5) * 400);
      ctx.stroke();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(50, 50); // Scale texture tiling
    return texture;
  }

  const lunarTex = createLunarTextures(1024); // High res texture

  // Lunar ground (uneven macro structure)
  const planeGeo = new THREE.PlaneGeometry(200, 200, 128, 128); // Increased subdivision
  const posAttribute = planeGeo.attributes.position;
  // Apply math to create rolling hills and craters
  let maxZ = 0;
  for (let i = 0; i < posAttribute.count; i++) {
    const vx = posAttribute.getX(i);
    const vy = posAttribute.getY(i);
    const z = Math.sin(vx * 0.15) * Math.cos(vy * 0.15) * 1.5 + (Math.random() * 0.2 - 0.1);
    posAttribute.setZ(i, z);
    if(z > maxZ) maxZ = z;
  }
  planeGeo.computeVertexNormals();

  const planeMat = new THREE.MeshStandardMaterial({ 
    color: 0x999999, // Neutral base
    map: lunarTex,     // Adds visual spots, craters, and streaks as color
    bumpMap: lunarTex, // Uses the exact same canvas layer to create geometry depth
    bumpScale: 0.6,    // High bump scale for crater shadows
    roughness: 0.95,
    metalness: 0.0
  });
  const plane = new THREE.Mesh(planeGeo, planeMat);
  plane.rotation.x = -Math.PI / 2;
  plane.receiveShadow = true;
  scene.add(plane);

  // Airborne Dust Particles
  const dustGeo = new THREE.BufferGeometry();
  const dustCount = 3000; // Increased dust count
  const dustPositions = new Float32Array(dustCount * 3);
  for(let i=0; i < dustCount * 3; i += 3) {
    dustPositions[i] = (Math.random() - 0.5) * 80; // x
    dustPositions[i+1] = Math.random() * 8; // y
    dustPositions[i+2] = (Math.random() - 0.5) * 80; // z
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({ 
    color: 0xdddddd, 
    size: 0.04, 
    transparent: true, 
    opacity: 0.4 
  });
  const dustParticles = new THREE.Points(dustGeo, dustMat);
  scene.add(dustParticles);

  // Helper to create Text Labels
  function createTextSprite(message) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 1024;
    canvas.height = 256;
    ctx.fillStyle = 'rgba(0,0,0,0)';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 80px "Inter", "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(message, canvas.width/2, canvas.height/2);
    
    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.MeshBasicMaterial({ 
      map: texture, 
      transparent: true, 
      depthTest: false // Renders over the monolith slightly better
    });
    const labelMesh = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), material);
    return labelMesh;
  }

  // Procedural Concrete/Dark Steel texture for Monoliths
  function createConcreteTexture(size) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const imgData = ctx.createImageData(size, size);
    for (let i = 0; i < imgData.data.length; i += 4) {
      // Very tight micro-noise for concrete asperities
      const val = 120 + Math.random() * 80;
      imgData.data[i] = val;
      imgData.data[i+1] = val;
      imgData.data[i+2] = val;
      imgData.data[i+3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(4, 18); // scale tiling along the tall faces
    return texture;
  }
  
  const concreteTex = createConcreteTexture(256);

  // Monolith Setup
  const monoliths = [];
  const monolithGeo = new THREE.BoxGeometry(2, 12, 1); // Made taller so they can sink into the ground
  const monolithMat = new THREE.MeshStandardMaterial({ 
    color: 0x1f2022, // dark steel
    roughnessMap: concreteTex,
    roughness: 0.9,
    metalness: 0.7,
    bumpMap: concreteTex,
    bumpScale: 0.08
  });

  // 3 Monoliths in a semi-circle with titles
  const positions = [
    { x: -8, z: -12, slideTarget: 1, title: 'L\'ORIGINE' },
    { x: 0,  z: -15, slideTarget: 2, title: 'L\'ÉVOLUTION' },
    { x: 8,  z: -12, slideTarget: 3, title: 'LA TRANSCENDANCE' }
  ];

  positions.forEach(pos => {
    // Creating the Monolith Mesh
    const mesh = new THREE.Mesh(monolithGeo, monolithMat);
    
    // Sinking them into the ground for an ancient look
    const sinkDepth = 1.0 + Math.random() * 2.0;
    mesh.position.set(pos.x, sinkDepth, pos.z);
    
    // Slight random tilt/rotation to make them look eroded/ancient
    mesh.rotation.x = (Math.random() - 0.5) * 0.15;
    mesh.rotation.z = (Math.random() - 0.5) * 0.15;
    mesh.rotation.y = (Math.random() - 0.5) * 0.2;

    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { slideTarget: pos.slideTarget };
    scene.add(mesh);
    monoliths.push(mesh);

    // Creating the Text Label
    const label = createTextSprite(pos.title);
    // Position the label dynamically relative to the monolith's local axes
    label.position.set(0, 2.5, 0.51); 
    // Add the label as a child of the mesh so it rotates and moves with it!
    mesh.add(label);

    // Sunlight naturally illuminates them now.
  });

  // Movement Logic
  const velocity = new THREE.Vector3();
  const direction = new THREE.Vector3();
  let moveForward = false;
  let moveBackward = false;
  let moveLeft = false;
  let moveRight = false;
  const speed = 25.0;

  const onKeyDown = function (event) {
    switch (event.code) {
      case 'ArrowUp':
      case 'KeyW':
      case 'KeyZ':
        moveForward = true;
        break;
      case 'ArrowLeft':
      case 'KeyA':
      case 'KeyQ':
        moveLeft = true;
        break;
      case 'ArrowDown':
      case 'KeyS':
        moveBackward = true;
        break;
      case 'ArrowRight':
      case 'KeyD':
        moveRight = true;
        break;
    }
  };

  const onKeyUp = function (event) {
    switch (event.code) {
      case 'ArrowUp':
      case 'KeyW':
      case 'KeyZ':
        moveForward = false;
        break;
      case 'ArrowLeft':
      case 'KeyA':
      case 'KeyQ':
        moveLeft = false;
        break;
      case 'ArrowDown':
      case 'KeyS':
        moveBackward = false;
        break;
      case 'ArrowRight':
      case 'KeyD':
        moveRight = false;
        break;
    }
  };

  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('keyup', onKeyUp);

  // Raycaster for clicking monoliths
  const raycaster = new THREE.Raycaster();
  const center = new THREE.Vector2(0, 0);

  document.addEventListener('mousedown', () => {
    if (controls.isLocked) {
      raycaster.setFromCamera(center, camera);
      const intersects = raycaster.intersectObjects(monoliths);
      if (intersects.length > 0) {
        const target = intersects[0].object.userData.slideTarget;
        controls.unlock();
        container.style.display = 'none';
        ui.classList.add('hidden');
        revealInstance.slide(target);
      }
    }
  });

  let prevTime = performance.now();

  function animate() {
    requestAnimationFrame(animate);

    const time = performance.now();
    const delta = (time - prevTime) / 1000;

    // Animate Dust
    if(dustParticles) {
      dustParticles.position.y += Math.sin(time * 0.0005) * 0.002;
      dustParticles.rotation.y += 0.05 * delta;
    }
    
    // FPS controls
    if (controls.isLocked) {
      velocity.x -= velocity.x * 10.0 * delta;
      velocity.z -= velocity.z * 10.0 * delta;

      direction.z = Number(moveForward) - Number(moveBackward);
      direction.x = Number(moveRight) - Number(moveLeft);
      direction.normalize();

      if (moveForward || moveBackward) velocity.z -= direction.z * speed * delta;
      if (moveLeft || moveRight) velocity.x -= direction.x * speed * delta;

      controls.moveRight(-velocity.x * delta);
      controls.moveForward(-velocity.z * delta);
    }
    prevTime = time;

    renderer.render(scene, camera);
  }

  animate();

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}
