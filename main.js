import * as THREE from 'three';

// --------------------------------------------------------
// 1. Three.js Galaxy Setup
// --------------------------------------------------------
const container = document.getElementById('webgl-container');
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x000000, 0.001);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 5, 25);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
container.appendChild(renderer.domElement);

const parameters = {
    count: 150000,
    size: 0.03,
    radius: 18,
    branches: 5,
    spin: 1.2,
    randomness: 0.6,
    randomnessPower: 3,
    insideColor: '#ff6030',
    outsideColor: '#1b3984'
};

let geometry = null;
let material = null;
let points = null;

function generateGalaxy() {
    if(points !== null) {
        geometry.dispose();
        material.dispose();
        scene.remove(points);
    }

    geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(parameters.count * 3);
    const colors = new Float32Array(parameters.count * 3);

    const colorInside = new THREE.Color(parameters.insideColor);
    const colorOutside = new THREE.Color(parameters.outsideColor);

    for(let i = 0; i < parameters.count; i++) {
        const i3 = i * 3;
        const radius = Math.random() * parameters.radius;
        const spinAngle = radius * parameters.spin;
        const branchAngle = (i % parameters.branches) / parameters.branches * Math.PI * 2;
        
        const randomX = Math.pow(Math.random(), parameters.randomnessPower) * (Math.random() < 0.5 ? 1 : -1) * parameters.randomness * radius;
        const randomY = Math.pow(Math.random(), parameters.randomnessPower) * (Math.random() < 0.5 ? 1 : -1) * parameters.randomness * radius;
        const randomZ = Math.pow(Math.random(), parameters.randomnessPower) * (Math.random() < 0.5 ? 1 : -1) * parameters.randomness * radius;

        positions[i3    ] = Math.cos(branchAngle + spinAngle) * radius + randomX;
        positions[i3 + 1] = randomY;
        positions[i3 + 2] = Math.sin(branchAngle + spinAngle) * radius + randomZ;

        const mixedColor = colorInside.clone();
        mixedColor.lerp(colorOutside, radius / parameters.radius);
        
        colors[i3    ] = mixedColor.r;
        colors[i3 + 1] = mixedColor.g;
        colors[i3 + 2] = mixedColor.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    material = new THREE.PointsMaterial({
        size: parameters.size,
        sizeAttenuation: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexColors: true
    });

    points = new THREE.Points(geometry, material);
    scene.add(points);
}
generateGalaxy();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// --------------------------------------------------------
// 2. Gesture Control Variables
// --------------------------------------------------------
let targetRotationX = 0;
let targetRotationY = 0;
let targetZoom = 25;

let currentRotationX = 0;
let currentRotationY = 0;

// --------------------------------------------------------
// 3. MediaPipe Hand Tracking Setup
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
    // Draw mirrored video frame
    canvasCtx.scale(-1, 1);
    canvasCtx.translate(-canvasElement.width, 0);
    canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);
    canvasCtx.restore();
    
    // Draw landmarks non-mirrored (since canvas itself is scaled in CSS)
    // Wait, the CSS scaleX(-1) mirrors everything inside the canvas.
    // So we just draw normally.
    canvasCtx.save();
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        for (const landmarks of results.multiHandLandmarks) {
            drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, {color: '#03dac6', lineWidth: 2});
            drawLandmarks(canvasCtx, landmarks, {color: '#bb86fc', lineWidth: 1, radius: 2});
        }

        const hand = results.multiHandLandmarks[0];
        
        // Landmarks: 8 = Index tip, 4 = Thumb tip, 9 = Middle finger base (approx center)
        const indexTip = hand[8];
        const thumbTip = hand[4];
        
        // 3.1 Calculate Orbit (Rotation)
        const handCenterX = hand[9].x; 
        const handCenterY = hand[9].y;

        targetRotationY = (handCenterX - 0.5) * Math.PI * 2; 
        targetRotationX = (handCenterY - 0.5) * Math.PI;     

        // 3.2 Calculate Zoom (Pinch)
        const dx = indexTip.x - thumbTip.x;
        const dy = indexTip.y - thumbTip.y;
        const pinchDistance = Math.sqrt(dx*dx + dy*dy);
        
        const zoomMin = 5;
        const zoomMax = 50;
        
        const dMin = 0.02;
        const dMax = 0.25;
        const clampedD = Math.max(dMin, Math.min(dMax, pinchDistance));
        
        const mappedZoom = zoomMin + ((clampedD - dMin) / (dMax - dMin)) * (zoomMax - zoomMin);
        targetZoom = mappedZoom;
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
// 4. Animation Loop
// --------------------------------------------------------
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    
    const elapsedTime = clock.getElapsedTime();

    if (points) {
        points.rotation.y = elapsedTime * 0.03;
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
