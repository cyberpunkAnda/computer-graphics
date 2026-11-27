import * as THREE from 'three';

import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xcccccc);
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(3, 2, 4);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
const ambientLight = new THREE.AmbientLight(0xffffff, 0.35);
const directionalLight = new THREE.DirectionalLight(0xffffff, 2.5);
directionalLight.position.set(5, 8, 4);
scene.add(ambientLight);
scene.add(directionalLight);

const controls = new OrbitControls(camera, renderer.domElement);
const position = new Float32Array([
    0,1.5,0, //v0
    0,-1.5,0, //v1
    1,0,0, //v2
    0,0,1, //v3
    -1,0,0, //v4
    0,0,-1, //v5
])
const index=[
    0,3,2,
    0,4,3,
    0,5,4,
    0,2,5, // 4 upper faces
    1,2,3,
    1,3,4,
    1,4,5,
    1,5,2, // 4 lower faces
]

const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
geometry.setIndex(index);
geometry.computeVertexNormals();

const material = new THREE.MeshStandardMaterial({ color: 0x00ff00, roughness:0.4 });
const mesh = new THREE.Mesh(geometry, material);
scene.add(mesh);

const nonIndexed=geometry.toNonIndexed();
nonIndexed.computeVertexNormals();
console.log('vertices:', geometry.attributes.position.count, 'faces:', geometry.index.count/3);

window.addEventListener('keydown', (event) => {
    if (event.key === 'f') {
        mesh.geometry = geometry;
        mesh.geometry=nonIndexed;
    }else{
        mesh.geometry=geometry;
    }
});

function animate() {
    requestAnimationFrame(animate);
    mesh.rotation.y += 0.007;
    controls.update();
    renderer.render(scene, camera);
}
animate();

