import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(7, 6, 11);
const renderer = new THREE.WebGLRenderer({antialias: true});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);

const floor=new THREE.Mesh(
    new THREE.PlaneGeometry(40,40),
    new THREE.MeshStandardMaterial({color:0x453e3e, side:THREE.DoubleSide})
)
floor.receiveShadow=true;
floor.rotation.x=-Math.PI/2;
scene.add(floor);

scene.add(new THREE.AmbientLight(0xffffff, 0.5));
const directionalLight=new THREE.DirectionalLight(0xffffff, 2);
directionalLight.castShadow=true;
directionalLight.position.set(6, 9,5);
scene.add(directionalLight);

const pointLight=new THREE.PointLight(0xff0000, 30);

pointLight.position.set(-4, 4, 4);
scene.add(pointLight);

const pointLightHelper=new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 16, 8),
    new THREE.MeshStandardMaterial({color:0xff0000})
)
scene.add(pointLightHelper);
pointLightHelper.position.copy(pointLight.position);

const sphere=new THREE.Mesh(
    new THREE.SphereGeometry(1.3, 48, 32),
    new THREE.MeshStandardMaterial({color:0x1bd377,roughness:0.4})
)
sphere.castShadow=true;
sphere.position.set(-3,1.3,0);
scene.add(sphere);

const cube=new THREE.Mesh(
    new THREE.BoxGeometry(2, 2, 2),
    new THREE.MeshStandardMaterial({color:0xde61c9,roughness:0.6})
)
cube.castShadow=true;
cube.position.set(0,1.3,1);
scene.add(cube);

const torus=new THREE.Mesh(
    new THREE.TorusKnotGeometry(0.8, 0.3, 120, 16),
    new THREE.MeshStandardMaterial({color:0xd8db1e,roughness:0.7})
)
torus.castShadow=true;
torus.position.set(3,1.5,0);
scene.add(torus);

const geometry=new THREE.SphereGeometry(1, 23, 16);
const flatSphere=new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({color:0x1bd377,flatShading:true, specular:0x101010})
)
flatSphere.castShadow=true;
flatSphere.position.set(-3,1,4);
scene.add(flatSphere);

const lamberSphere=new THREE.Mesh(
    geometry,
    new THREE.MeshLambertMaterial({color:0x1bd377})
)
lamberSphere.castShadow=true;
lamberSphere.position.set(0,1,4);
scene.add(lamberSphere);

const phongSphere=new THREE.Mesh(
    geometry,
    new THREE.MeshPhongMaterial({color:0xd33333, shininess:60, specular:0xffffff})    
)
phongSphere.castShadow=true;
phongSphere.position.set(3,1,4);
scene.add(phongSphere);


const spotLight=new THREE.SpotLight(0x0000ff, 100);
spotLight.position.set(-6, 8, -4);
spotLight.castShadow=true;
scene.add(spotLight);

const spotHelper=new THREE.CameraHelper(spotLight.shadow.camera);
scene.add(spotHelper);



function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
}
animate();

