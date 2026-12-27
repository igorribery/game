// Cena de exemplo: um cristal sobre pedra, com sol e sombra. Serve de ponto de partida.
export default function build(THREE, { width, height }) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-2 * width / height, 2 * width / height, 2, -2, 0.1, 50);
  camera.position.set(5, 5, 5);
  camera.lookAt(0, 0.7, 0);
  const sun = new THREE.DirectionalLight("#fff0d0", 3);
  sun.position.set(-3, 6, 4);
  sun.castShadow = true;
  scene.add(sun, new THREE.HemisphereLight("#a8c0ff", "#5a4530", 1.4));

  const add = (geometry, color, y, extra = {}) => {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, flatShading: true, ...extra }));
    mesh.position.y = y;
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };
  add(new THREE.CylinderGeometry(1.2, 1.4, 0.5, 8), "#8f8d86", 0);
  add(new THREE.OctahedronGeometry(0.7), "#a050ff", 1.35, { emissive: "#5a1fa8", roughness: 0.25 }).scale.y = 1.6;
  return { scene, camera };
}
