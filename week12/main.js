import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
const scene = new THREE.Scene();
scene.background=new THREE.Color(0x2A2A32);
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(5,4,5);
camera.lookAt(0,1,0);

const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=0.9;
document.body.appendChild(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);

const pmrem = new THREE.PMREMGenerator(renderer); // this turns the scene into a reflection image

scene.environment=pmrem.fromScene(new RoomEnvironment(), 0.04).texture; // this is the reflection image

const light = new THREE.DirectionalLight(0xffffff, 0.8);
light.position.set(2, 5, 3);
scene.add(light);

const textureLoader = new THREE.TextureLoader();
const woodColor=textureLoader.load('/wood/Color.jpg');
woodColor.colorSpace=THREE.SRGBColorSpace;
woodColor.wrapS=THREE.RepeatWrapping;
woodColor.wrapT=THREE.RepeatWrapping;
woodColor.repeat.set(3,1.5);

const woodRoughness=textureLoader.load('/wood/Roughness.jpg');
woodRoughness.wrapS=THREE.RepeatWrapping;
woodRoughness.wrapT=THREE.RepeatWrapping;
woodRoughness.repeat.set(3,1.5);

const woodNormal=textureLoader.load('/wood/NormalGL.jpg');
woodNormal.wrapS=THREE.RepeatWrapping;
woodNormal.wrapT=THREE.RepeatWrapping;
woodNormal.repeat.set(3,1.5);

const woodAO=textureLoader.load('/wood/AmbientOcclusion.jpg');
woodAO.wrapS=THREE.RepeatWrapping;
woodAO.wrapT=THREE.RepeatWrapping;
woodAO.repeat.set(3,1.5);

const metalColor=textureLoader.load('/metal/Color2.jpg');
metalColor.colorSpace=THREE.SRGBColorSpace;
metalColor.wrapS=THREE.RepeatWrapping;
const metalRoughness=textureLoader.load('/metal/Roughness.jpg');
const metalness=textureLoader.load('/metal/Metalness.jpg');
const metalNormal=textureLoader.load('/metal/NormalGL.jpg');

//pbr materials:
const metalMaterial=new THREE.MeshStandardMaterial({
    map:metalColor,
    roughnessMap:metalRoughness,
    metalnessMap:metalness,
    normalMap:metalNormal,
    roughness:1,
    metalness:1
});

const woodMaterial=new THREE.MeshStandardMaterial({
    map:woodColor,
    roughnessMap:woodRoughness,
    normalMap:woodNormal,
    aoMap:woodAO,
    roughness:1
});

const glassMaterial=new THREE.MeshPhysicalMaterial({

    roughness:0.05,
    metalness:0,
    transmission:1,
    thickness:1.5,
      
})



const desk=new THREE.Group();
scene.add(desk)
const tableTop=new THREE.Mesh(new THREE.BoxGeometry(5,0.2,2.5),woodMaterial);

tableTop.position.y=1.5;
desk.add(tableTop);


const legGeometry=new THREE.BoxGeometry(0.2,1.5,0.2);

const leg1=new THREE.Mesh(legGeometry,metalMaterial);
leg1.position.set(-2.2,0.65,-1);
desk.add(leg1);

const leg2=new THREE.Mesh(legGeometry,metalMaterial);
leg2.position.set(2.2,0.65,-1);
desk.add(leg2);

const leg3=new THREE.Mesh(legGeometry,metalMaterial);   
leg3.position.set(-2.2,0.65,1);
desk.add(leg3);

const leg4=new THREE.Mesh(legGeometry,metalMaterial);
leg4.position.set(2.2,0.65,1);
desk.add(leg4);

window.addEventListener('keydown', (event) => {
if (event.key === '1') {tableTop.material = metalMaterial;}
if (event.key === '2') {tableTop.material = woodMaterial;}
if (event.key === '3') {tableTop.material = glassMaterial;}
});


function animate() {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);
    controls.update();
}   
animate();