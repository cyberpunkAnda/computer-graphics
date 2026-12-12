
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080817);

const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    100
);
camera.position.set(6, 5, 8);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.style.margin = '0';
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);

const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(15, 15),
    new THREE.MeshStandardMaterial({ color: 0x111522 })
);
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
scene.add(ambientLight);

const cyanLight = new THREE.PointLight(0x00eaff, 120);
cyanLight.position.set(-4, 4, 3);
scene.add(cyanLight);

const pinkLight = new THREE.PointLight(0xff00aa, 120);
pinkLight.position.set(4, 4, -3);
scene.add(pinkLight);

const mainLight = new THREE.PointLight(0xffffff, 60);
mainLight.position.set(0, 5, 0);
scene.add(mainLight);

const neon1 = new THREE.Mesh(
    new THREE.BoxGeometry(8, 0.04, 0.06),
    new THREE.MeshBasicMaterial({ color: 0x00eaff })
);
neon1.position.set(0, 0.03, -4);
scene.add(neon1);

const neon2 = new THREE.Mesh(
    new THREE.BoxGeometry(8, 0.04, 0.06),
    new THREE.MeshBasicMaterial({ color: 0xff00aa })
);
neon2.position.set(0, 0.03, 4);
scene.add(neon2);

const neon3 = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.04, 8),
    new THREE.MeshBasicMaterial({ color: 0xff00aa })
);
neon3.position.set(-4, 0.03, 0);
scene.add(neon3);

const neon4 = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.04, 8),
    new THREE.MeshBasicMaterial({ color: 0x00eaff })
);
neon4.position.set(4, 0.03, 0);
scene.add(neon4);

const loader = new GLTFLoader();

loader.load('./models/sci-fi-table.glb', function(gltf) {

    const table = gltf.scene;

    table.scale.set(1.5, 1.5, 1.5);
    table.position.set(0, 0, 0);

    scene.add(table);

});

loader.load('./models/sci-fi-chair.glb', function(gltf) {

    const chair1 = gltf.scene.clone();
    chair1.scale.set(1, 1, 1);
    chair1.position.set(-1, 0, -2);
    chair1.rotation.y = 0;
    scene.add(chair1);

    const chair2 = gltf.scene.clone();
    chair2.scale.set(1, 1, 1);
    chair2.position.set(1, 0, -2);
    chair2.rotation.y = 0;
    scene.add(chair2);

    const chair3 = gltf.scene.clone();
    chair3.scale.set(1, 1, 1);
    chair3.position.set(-1, 0, 2);
    chair3.rotation.y = Math.PI;
    scene.add(chair3);

    const chair4 = gltf.scene.clone();
    chair4.scale.set(1, 1, 1);
    chair4.position.set(1, 0, 2);
    chair4.rotation.y = Math.PI;
    scene.add(chair4);

});

window.addEventListener('resize', function() {

    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(window.innerWidth, window.innerHeight);

});

function animate() {

    requestAnimationFrame(animate);

    controls.update();

    renderer.render(scene, camera);

}

animate();
