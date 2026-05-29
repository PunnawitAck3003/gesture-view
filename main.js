import * as THREE from 'three';

// --------------------------------------------------------
// 1. Three.js Scene Setup & State
// --------------------------------------------------------
const container = document.getElementById('webgl-container');
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 5, 25);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
container.appendChild(renderer.domElement);

let geometry = null;
let material = null;
let points = null;
let sceneObjects = []; // To keep track of extra meshes (moon, light rays, etc)
let currentMode = 'galaxy';

let handColor1 = '#bb86fc';
let handColor2 = '#03dac6';

// --------------------------------------------------------
// 2. Generation Functions
// --------------------------------------------------------
function clearScene() {
    if(points !== null) {
        geometry.dispose();
        material.dispose();
        if(material.map) material.map.dispose();
        scene.remove(points);
        points = null;
    }
    // Clean up extra objects
    sceneObjects.forEach(obj => {
        if(obj.geometry) obj.geometry.dispose();
        if(obj.material) {
            if(Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
            else obj.material.dispose();
        }
        scene.remove(obj);
    });
    sceneObjects = [];
}

function generateGalaxy() {
    clearScene();
    scene.background = new THREE.Color(0x050510);
    scene.fog = new THREE.FogExp2(0x050510, 0.015);
    
    handColor1 = '#ff6030';
    handColor2 = '#1b3984';

    const params = { count: 100000, size: 0.04, radius: 20, branches: 4, spin: 1, randomness: 0.5, randomnessPower: 3 };
    
    geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(params.count * 3);
    const colors = new Float32Array(params.count * 3);

    const colorInside = new THREE.Color('#ff6030');
    const colorOutside = new THREE.Color('#1b3984');

    for(let i = 0; i < params.count; i++) {
        const i3 = i * 3;
        const radius = Math.random() * params.radius;
        const spinAngle = radius * params.spin;
        const branchAngle = (i % params.branches) / params.branches * Math.PI * 2;
        
        const randomX = Math.pow(Math.random(), params.randomnessPower) * (Math.random() < 0.5 ? 1 : -1) * params.randomness * radius;
        const randomY = Math.pow(Math.random(), params.randomnessPower) * (Math.random() < 0.5 ? 1 : -1) * params.randomness * radius;
        const randomZ = Math.pow(Math.random(), params.randomnessPower) * (Math.random() < 0.5 ? 1 : -1) * params.randomness * radius;

        positions[i3    ] = Math.cos(branchAngle + spinAngle) * radius + randomX;
        positions[i3 + 1] = randomY;
        positions[i3 + 2] = Math.sin(branchAngle + spinAngle) * radius + randomZ;

        const mixedColor = colorInside.clone();
        mixedColor.lerp(colorOutside, radius / params.radius);
        
        colors[i3    ] = mixedColor.r;
        colors[i3 + 1] = mixedColor.g;
        colors[i3 + 2] = mixedColor.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    material = new THREE.PointsMaterial({
        size: params.size,
        sizeAttenuation: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexColors: true,
        transparent: true
    });

    points = new THREE.Points(geometry, material);
    scene.add(points);
}

function generateUnderwater() {
    clearScene();
    scene.background = new THREE.Color(0x001020);
    scene.fog = new THREE.FogExp2(0x001020, 0.035);
    
    handColor1 = '#00f2fe';
    handColor2 = '#4facfe';

    // 1. Bubbles
    const params = { count: 8000, size: 0.3, area: 40 };
    geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(params.count * 3);
    const colors = new Float32Array(params.count * 3);
    const velocities = new Float32Array(params.count);

    const c1 = new THREE.Color('#00f2fe');
    const c2 = new THREE.Color('#4facfe');
    const c3 = new THREE.Color('#ffffff');

    for(let i = 0; i < params.count; i++) {
        const i3 = i * 3;
        positions[i3    ] = (Math.random() - 0.5) * params.area;
        positions[i3 + 1] = (Math.random() - 0.5) * params.area;
        positions[i3 + 2] = (Math.random() - 0.5) * params.area;
        velocities[i] = 0.02 + Math.random() * 0.06;

        const randColor = Math.random();
        let color = c1;
        if(randColor > 0.6) color = c2;
        if(randColor > 0.9) color = c3;

        colors[i3    ] = color.r;
        colors[i3 + 1] = color.g;
        colors[i3 + 2] = color.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 1));

    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const context = canvas.getContext('2d');
    const gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.2, 'rgba(0,242,254,1)');
    gradient.addColorStop(0.4, 'rgba(0,100,200,0.5)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 32, 32);
    const texture = new THREE.CanvasTexture(canvas);

    material = new THREE.PointsMaterial({
        size: params.size,
        sizeAttenuation: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexColors: true,
        map: texture,
        transparent: true
    });
    points = new THREE.Points(geometry, material);
    scene.add(points);

    // 2. Light Shafts (God Rays) from surface
    const rayGeo = new THREE.CylinderGeometry(1, 4, 40, 8, 1, true);
    const rayMat = new THREE.MeshBasicMaterial({ 
        color: 0x00ffff, 
        transparent: true, 
        opacity: 0.05, 
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
    });
    for(let i=0; i<8; i++) {
        const ray = new THREE.Mesh(rayGeo, rayMat);
        ray.position.set((Math.random()-0.5)*30, 10, (Math.random()-0.5)*30);
        ray.rotation.x = (Math.random() - 0.5) * 0.2;
        ray.rotation.z = (Math.random() - 0.5) * 0.2;
        scene.add(ray);
        sceneObjects.push(ray);
    }

    // 3. Simple Ocean Floor (Sand)
    const sandGeo = new THREE.PlaneGeometry(100, 100);
    const sandMat = new THREE.MeshBasicMaterial({ color: 0x001a33 });
    const sand = new THREE.Mesh(sandGeo, sandMat);
    sand.rotation.x = -Math.PI / 2;
    sand.position.y = -20;
    scene.add(sand);
    sceneObjects.push(sand);
}

function generateStarryNight() {
    clearScene();
    scene.background = new THREE.Color(0x01020a);
    scene.fog = new THREE.FogExp2(0x01020a, 0.015);
    
    handColor1 = '#f6d365';
    handColor2 = '#fda085';

    // 1. Stars
    const params = { count: 15000, size: 0.15, area: 60 };
    geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(params.count * 3);
    const colors = new Float32Array(params.count * 3);

    const color1 = new THREE.Color('#ffffff'); // white
    const color2 = new THREE.Color('#f6d365'); // yellow
    const color3 = new THREE.Color('#a1c4fd'); // blue

    for(let i = 0; i < params.count; i++) {
        const i3 = i * 3;
        const radius = params.area * (0.3 + 0.7 * Math.random());
        const theta = Math.random() * 2 * Math.PI;
        const phi = Math.acos(2 * Math.random() - 1);
        
        positions[i3    ] = radius * Math.sin(phi) * Math.cos(theta);
        positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
        positions[i3 + 2] = radius * Math.cos(phi);

        const randColor = Math.random();
        let color = color1;
        if(randColor > 0.7) color = color2;
        if(randColor > 0.9) color = color3;

        colors[i3    ] = color.r;
        colors[i3 + 1] = color.g;
        colors[i3 + 2] = color.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const context = canvas.getContext('2d');
    const gradient = context.createRadialGradient(8, 8, 0, 8, 8, 8);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.2, 'rgba(255,255,255,0.8)');
    gradient.addColorStop(0.5, 'rgba(255,255,255,0.2)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 16, 16);
    const texture = new THREE.CanvasTexture(canvas);

    material = new THREE.PointsMaterial({
        size: params.size,
        sizeAttenuation: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexColors: true,
        map: texture,
        transparent: true
    });

    points = new THREE.Points(geometry, material);
    scene.add(points);

    // 2. Add Moon
    const moonGeo = new THREE.SphereGeometry(3, 32, 32);
    const moonMat = new THREE.MeshBasicMaterial({ color: 0xfffdd0 });
    const moon = new THREE.Mesh(moonGeo, moonMat);
    moon.position.set(15, 12, -25);
    scene.add(moon);
    sceneObjects.push(moon);

    // Add Moon Glow
    const glowGeo = new THREE.SphereGeometry(3.8, 32, 32);
    const glowMat = new THREE.MeshBasicMaterial({ 
        color: 0xfffdd0, 
        transparent: true, 
        opacity: 0.15, 
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    glow.position.copy(moon.position);
    scene.add(glow);
    sceneObjects.push(glow);
}

// Default Mode
generateGalaxy();

// --------------------------------------------------------
// 3. UI and Mode Switching
// --------------------------------------------------------
const modeButtons = document.querySelectorAll('.mode-btn');
const modeTitle = document.getElementById('mode-title');

modeButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
        modeButtons.forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        
        const selectedMode = e.currentTarget.getAttribute('data-mode');
        currentMode = selectedMode;
        
        targetRotationX = 0;
        targetRotationY = 0;
        targetZoom = 25;
        
        if (selectedMode === 'galaxy') {
            generateGalaxy();
            modeTitle.innerText = 'Galaxy View';
            modeTitle.style.background = 'linear-gradient(90deg, #bb86fc, #03dac6)';
            document.body.style.backgroundColor = '#050510';
        } else if (selectedMode === 'underwater') {
            generateUnderwater();
            modeTitle.innerText = 'Underwater View';
            modeTitle.style.background = 'linear-gradient(90deg, #00f2fe, #4facfe)';
            document.body.style.backgroundColor = '#001020';
        } else if (selectedMode === 'starrynight') {
            generateStarryNight();
            modeTitle.innerText = 'Starry Night View';
            modeTitle.style.background = 'linear-gradient(90deg, #f6d365, #fda085)';
            document.body.style.backgroundColor = '#01020a';
        }
        modeTitle.style.webkitBackgroundClip = 'text';
    });
});

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// --------------------------------------------------------
// 4. Input Variables
// --------------------------------------------------------
let targetRotationX = 0;
let targetRotationY = 0;
let targetZoom = 25;

let currentRotationX = 0;
let currentRotationY = 0;

// --------------------------------------------------------
// 5. Mouse / Trackpad Controls
// --------------------------------------------------------
let isDragging = false;
let previousMousePosition = { x: 0, y: 0 };

renderer.domElement.addEventListener('mousedown', (e) => {
    isDragging = true;
});

renderer.domElement.addEventListener('mousemove', (e) => {
    if (isDragging) {
        const deltaMove = {
            x: e.offsetX - previousMousePosition.x,
            y: e.offsetY - previousMousePosition.y
        };
        
        targetRotationY -= (deltaMove.x / window.innerWidth) * Math.PI * 2;
        targetRotationX -= (deltaMove.y / window.innerHeight) * Math.PI * 2;
    }
    previousMousePosition = { x: e.offsetX, y: e.offsetY };
});

renderer.domElement.addEventListener('mouseup', () => { isDragging = false; });
renderer.domElement.addEventListener('mouseleave', () => { isDragging = false; });

renderer.domElement.addEventListener('wheel', (e) => {
    targetZoom += e.deltaY * 0.05;
    const zoomMin = 5;
    const zoomMax = (currentMode === 'starrynight') ? 45 : 35;
    targetZoom = Math.max(zoomMin, Math.min(zoomMax, targetZoom));
});

// --------------------------------------------------------
// 6. MediaPipe Hand Tracking Setup
// --------------------------------------------------------
const videoElement = document.getElementById('input_video');
const canvasElement = document.getElementById('output_canvas');
const canvasCtx = canvasElement.getContext('2d');
const loadingElement = document.getElementById('loading');

function onResults(results) {
    if(loadingElement.style.display !== 'none') {
        loadingElement.style.display = 'none';
    }

    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
    canvasCtx.scale(-1, 1);
    canvasCtx.translate(-canvasElement.width, 0);
    canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);
    canvasCtx.restore();
    
    canvasCtx.save();
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        for (const landmarks of results.multiHandLandmarks) {
            drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, {color: handColor1, lineWidth: 2});
            drawLandmarks(canvasCtx, landmarks, {color: handColor2, lineWidth: 1, radius: 2});
        }

        const hand = results.multiHandLandmarks[0];
        const indexTip = hand[8];
        const thumbTip = hand[4];
        
        const handCenterX = hand[9].x; 
        const handCenterY = hand[9].y;

        const dx = indexTip.x - thumbTip.x;
        const dy = indexTip.y - thumbTip.y;
        const pinchDistance = Math.sqrt(dx*dx + dy*dy);
        
        if (pinchDistance < 0.15) {
            const zoomMin = 5;
            const zoomMax = (currentMode === 'starrynight') ? 45 : 35; 
            const dMin = 0.02;
            const dMax = 0.15;
            const clampedD = Math.max(dMin, Math.min(dMax, pinchDistance));
            const mappedZoom = zoomMin + ((clampedD - dMin) / (dMax - dMin)) * (zoomMax - zoomMin);
            targetZoom = mappedZoom;
        } else {
            // Note: If user uses BOTH hand and mouse, hand has priority since it updates constantly
            targetRotationY = (handCenterX - 0.5) * Math.PI * 1.2; 
            targetRotationX = (handCenterY - 0.5) * Math.PI * 0.8; 
        }
    }
    
    canvasCtx.restore();
}

const hands = new Hands({locateFile: (file) => {
    return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
}});

hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.7
});
hands.onResults(onResults);

const cameraCapture = new Camera(videoElement, {
    onFrame: async () => {
        await hands.send({image: videoElement});
    },
    width: 640,
    height: 480
});
cameraCapture.start();

// --------------------------------------------------------
// 7. Animation Loop
// --------------------------------------------------------
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    const elapsedTime = clock.getElapsedTime();

    if (points) {
        if (currentMode === 'galaxy') {
            points.rotation.y = elapsedTime * 0.03;
        } 
        else if (currentMode === 'underwater') {
            const positions = geometry.attributes.position.array;
            const velocities = geometry.attributes.velocity.array;
            const area = 40;
            for(let i = 0; i < velocities.length; i++) {
                const i3 = i * 3;
                positions[i3 + 1] += velocities[i];
                if(positions[i3 + 1] > area / 2) {
                    positions[i3 + 1] = -area / 2;
                }
            }
            geometry.attributes.position.needsUpdate = true;
        }
        else if (currentMode === 'starrynight') {
            points.rotation.y = elapsedTime * 0.01;
            points.rotation.x = elapsedTime * 0.005;
        }
    }

    currentRotationX += (targetRotationX - currentRotationX) * 0.05;
    currentRotationY += (targetRotationY - currentRotationY) * 0.05;
    
    camera.position.z += (targetZoom - camera.position.z) * 0.1;

    camera.position.x = 0;
    camera.position.y = 0;
    const currentZ = camera.position.z;
    
    camera.position.x = Math.sin(currentRotationY) * currentZ;
    camera.position.z = Math.cos(currentRotationY) * currentZ;
    
    camera.position.y = Math.sin(currentRotationX) * currentZ;
    camera.position.z = camera.position.z * Math.cos(currentRotationX);

    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
}
animate();
