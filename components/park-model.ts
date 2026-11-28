import * as THREE from "three";

const ink = "#363852";
const pink = "#FFD1DC";
const blue = "#ADD8E6";
const cream = "#fff5e9";
const rose = "#e689a5";
const lilac = "#b6a1e0";
const turf = "#a9d8c2";

const box = new THREE.BoxGeometry(1, 1, 1);
const cylinder = new THREE.CylinderGeometry(1, 1, 1, 24);
const ball = new THREE.IcosahedronGeometry(1, 1);
const cone = new THREE.ConeGeometry(1, 1, 12);
const materials = new Map<string, THREE.MeshStandardMaterial>();

function material(color: string) {
  let result = materials.get(color);
  if (!result) {
    result = new THREE.MeshStandardMaterial({ color, roughness: 0.76 });
    materials.set(color, result);
  }
  return result;
}

function shape(parent: THREE.Object3D, geo: THREE.BufferGeometry, color: string, x: number, y: number, z: number, sx: number, sy: number, sz: number) {
  const mesh = new THREE.Mesh(geo, material(color));
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function group(parent: THREE.Object3D, x: number, y: number, z: number) {
  const result = new THREE.Group();
  result.position.set(x, y, z);
  parent.add(result);
  return result;
}

function beam(parent: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, color: string, width: number) {
  const center = a.clone().lerp(b, 0.5);
  const mesh = shape(parent, cylinder, color, center.x, center.y, center.z, width, a.distanceTo(b), width);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
}

function ring(parent: THREE.Object3D, radius: number, tube: number, color: string, x: number, y: number, z: number) {
  return shape(parent, new THREE.TorusGeometry(radius, tube, 8, 64), color, x, y, z, 1, 1, 1);
}

function islandLayer(parent: THREE.Object3D, color: string, width: number, length: number, top: number, depth: number) {
  const points = Array.from({ length: 72 }, (_, index) => {
    const angle = index * Math.PI / 36;
    const wobble = 1 + 0.045 * Math.sin(angle * 5 + 1) + 0.03 * Math.cos(angle * 3);
    return new THREE.Vector2(Math.cos(angle) * width * wobble, Math.sin(angle) * length * wobble);
  });
  const outline = new THREE.Shape(points);
  outline.closePath();
  const geometry = new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled: true, bevelSize: 0.32, bevelThickness: 0.24, bevelSegments: 2, steps: 1 });
  const mesh = shape(parent, geometry, color, 0, top - depth, 0, 1, 1, 1);
  mesh.rotation.x = -Math.PI / 2;
}

function pathway(parent: THREE.Object3D, points: number[][], color: string, radius: number, y: number, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, y, z)), closed);
  const path = shape(parent, new THREE.TubeGeometry(curve, 96, radius, 10, closed), color, 0, 0, 0, 1, 0.10, 1);
  path.position.y = y * 0.9;
  path.castShadow = false;
}

function cherry(parent: THREE.Object3D, x: number, z: number, scale: number, color: string) {
  const tree = group(parent, x, 0.21, z);
  tree.scale.setScalar(scale);
  shape(tree, cylinder, "#836478", 0, 0.63, 0, 0.105, 1.2, 0.105);
  shape(tree, ball, color, 0, 1.55, 0, 0.71, 0.83, 0.71);
  shape(tree, ball, color, -0.43, 1.32, 0.1, 0.48, 0.51, 0.48);
  shape(tree, ball, pink, 0.37, 1.48, -0.12, 0.49, 0.52, 0.46);
}

function cypress(parent: THREE.Object3D, x: number, z: number, scale: number) {
  shape(parent, cylinder, "#795f72", x, 0.46, z, 0.09, 0.55, 0.09);
  shape(parent, cone, "#5ea9a3", x, 0.9 * scale + 0.2, z, 0.44 * scale, 1.5 * scale, 0.44 * scale);
  shape(parent, cone, "#82c4b0", x, 1.25 * scale + 0.2, z, 0.31 * scale, 1.07 * scale, 0.31 * scale);
}

function booth(parent: THREE.Object3D, x: number, z: number, color: string) {
  const root = group(parent, x, 0.21, z);
  shape(root, box, cream, 0, 0.49, 0, 1.08, 0.98, 0.86);
  shape(root, box, ink, 0, 0.58, 0.44, 0.7, 0.38, 0.06);
  shape(root, box, color, 0, 1.04, 0.06, 1.32, 0.16, 1.2);
  for (let i = -2; i <= 2; i++) {
    shape(root, box, i % 2 === 0 ? color : cream, i * 0.244, 0.95, 0.67, 0.244, 0.25, 0.13);
  }
}

function backend(parent: THREE.Object3D) {
  const root = group(parent, -7.2, 0.18, -3.6);
  shape(root, box, cream, 0.2, 0.12, 0.16, 5.7, 0.23, 4.6);
  shape(root, box, "#db8fa9", 0.05, 1.25, -0.14, 4.2, 2.2, 3.3);
  shape(root, box, "#ffe4ea", 0.05, 2.42, -0.14, 4.45, 0.23, 3.55);
  for (let i = 0; i < 3; i++) {
    const roof = shape(root, box, i % 2 ? "#f9b5c9" : "#ef9ab5", -1.32 + i * 1.37, 2.79, -0.14, 0.99, 0.76, 3.55);
    roof.rotation.z = Math.PI / 4;
    shape(root, box, "#674e79", -1.33 + i * 1.38, 1.65, 1.526, 0.83, 0.71, 0.05);
    shape(root, box, blue, -1.33 + i * 1.38, 1.65, 1.565, 0.64, 0.49, 0.06);
  }
  for (const x of [-1.45, -0.9, 1.02, 1.56]) {
    shape(root, box, pink, x, 0.88, 1.56, 0.33, 0.38, 0.1);
  }
  shape(root, box, ink, 0.08, 0.74, 1.58, 0.87, 0.99, 0.16);
  shape(root, box, "#ffeddc", 0.08, 1.27, 1.72, 1.15, 0.13, 0.48);
  for (const x of [1.4, 2.12]) {
    shape(root, cylinder, "#9a7ebd", x, 2.86, -1, 0.21, 1.8, 0.21);
    shape(root, cylinder, pink, x, 3.78, -1, 0.28, 0.16, 0.28);
  }
  const gear = group(root, 0.16, 2.97, 1.66);
  ring(gear, 0.48, 0.1, cream, 0, 0, 0);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    const tooth = shape(gear, box, cream, Math.cos(angle) * 0.55, Math.sin(angle) * 0.55, 0, 0.21, 0.19, 0.2);
    tooth.rotation.z = angle;
  }
  shape(root, box, "#816890", 2.36, 0.73, 0.88, 0.65, 1.18, 0.72);
  for (let i = 0; i < 4; i++) shape(root, box, blue, 2.36, 0.42 + i * 0.2, 1.26, 0.42, 0.075, 0.07);
  return gear;
}

function cloud(parent: THREE.Object3D) {
  const root = group(parent, 6.2, 0.22, -4.4);
  shape(root, cylinder, "#e9f6f4", 0, 0.1, 0, 2.65, 0.23, 2.23);
  shape(root, cylinder, "#83bacc", 0, 0.3, 0, 2.28, 0.24, 1.67);
  const center = new THREE.Vector3(0, 3.46, 0);
  for (const x of [-1.16, 1.16]) {
    for (const z of [-0.63, 0.68]) {
      beam(root, new THREE.Vector3(x, 0.38, z), center, "#6f8bb9", 0.105);
    }
  }
  const wheel = group(root, 0, 3.45, 0.13);
  ring(wheel, 2.3, 0.105, "#8587bf", 0, 0, 0);
  ring(wheel, 2.12, 0.052, cream, 0, 0, 0.05);
  shape(wheel, ball, pink, 0, 0, 0.07, 0.32, 0.32, 0.24);
  const pods: THREE.Group[] = [];
  for (let i = 0; i < 9; i++) {
    const angle = i * Math.PI * 2 / 9;
    const endpoint = new THREE.Vector3(Math.cos(angle) * 2.3, Math.sin(angle) * 2.3, 0);
    beam(wheel, new THREE.Vector3(), endpoint, "#a4a3d1", 0.042);
    const pod = group(wheel, endpoint.x, endpoint.y, 0);
    const color = [pink, blue, "#ffe2ac"][i % 3];
    shape(pod, cylinder, color, 0, -0.11, 0.1, 0.35, 0.3, 0.34);
    shape(pod, box, "#526c9a", 0, -0.063, 0.416, 0.41, 0.14, 0.045);
    shape(pod, ball, color, 0, 0.115, 0.1, 0.39, 0.11, 0.36);
    pods.push(pod);
  }
  return { wheel, pods };
}

function observatory(parent: THREE.Object3D) {
  const root = group(parent, 6.5, 0.19, 4.8);
  shape(root, cylinder, cream, 0, 0.11, 0, 2.6, 0.24, 2.37);
  shape(root, cylinder, "#957cb9", 0, 0.8, 0, 1.94, 1.52, 1.83);
  shape(root, cylinder, cream, 0, 1.54, 0, 2.04, 0.16, 1.94);
  const domeGeometry = new THREE.SphereGeometry(1, 20, 12, 0, 2 * Math.PI, 0, Math.PI / 2);
  shape(root, domeGeometry, "#c2abec", 0, 1.61, 0, 1.94, 1.75, 1.83);
  const rib = ring(root, 1.57, 0.059, "#e9dcff", 0, 2.57, 0);
  rib.rotation.x = Math.PI / 2;
  for (let i = -2; i <= 2; i++) {
    const angle = i * 0.56;
    const window = shape(root, box, blue, Math.sin(angle) * 1.89, 1.0, Math.cos(angle) * 1.82, 0.46, 0.47, 0.095);
    window.rotation.y = angle;
  }
  shape(root, box, ink, 0, 0.64, 1.86, 0.78, 0.95, 0.1);
  shape(root, box, lilac, 0, 0.24, 2.13, 1.35, 0.22, 0.46);
  const scope = group(root, -0.18, 2.81, 0);
  scope.rotation.z = -0.83;
  shape(scope, cylinder, "#735d9b", 0, 0.44, 0, 0.35, 1.9, 0.35);
  shape(scope, cylinder, "#dcd1fc", 0, 1.3, 0, 0.46, 0.28, 0.46);
  shape(scope, cylinder, blue, 0, 1.46, 0, 0.35, 0.07, 0.35);
}

function fountain(parent: THREE.Object3D) {
  const root = group(parent, -0.6, 0.23, 0.25);
  shape(root, cylinder, cream, 0, 0.1, 0, 1.48, 0.28, 1.48);
  shape(root, cylinder, "#7ec5dd", 0, 0.258, 0, 1.29, 0.05, 1.29);
  shape(root, cylinder, "#f4d6e4", 0, 0.52, 0, 0.26, 0.75, 0.26);
  shape(root, cylinder, cream, 0, 0.89, 0, 0.58, 0.14, 0.58);
  shape(root, ball, blue, 0, 1.14, 0, 0.21, 0.31, 0.21);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    const points = [new THREE.Vector3(0, 1.13, 0), new THREE.Vector3(Math.cos(angle) * 0.55, 1.39, Math.sin(angle) * 0.55), new THREE.Vector3(Math.cos(angle) * 1.06, 0.33, Math.sin(angle) * 1.06)];
    shape(root, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 10, 0.031, 5), "#b4e1f5", 0, 0, 0, 1, 1, 1);
  }
}

function entrance(parent: THREE.Object3D) {
  const root = group(parent, -5.0, 0.19, 5.2);
  root.rotation.y = -0.16;
  for (const x of [-1.22, 1.22]) {
    shape(root, cylinder, cream, x, 0.94, 0, 0.36, 1.86, 0.36);
    shape(root, cylinder, "#e19bb6", x, 1.68, 0, 0.46, 0.16, 0.46);
    shape(root, cone, rose, x, 2.14, 0, 0.52, 0.89, 0.52);
    shape(root, ball, "#f7d291", x, 2.63, 0, 0.09, 0.11, 0.09);
  }
  const arch = new THREE.TorusGeometry(1.22, 0.14, 8, 28, Math.PI);
  shape(root, arch, pink, 0, 0.97, 0, 1, 0.85, 1);
  shape(root, box, "#ae709a", 0, 1.89, 0.08, 1.03, 0.36, 0.18);
  for (const x of [-0.26, 0, 0.26]) shape(root, ball, cream, x, 1.9, 0.19, 0.058, 0.058, 0.038);
}

export const spawn = { x: -4.7, z: 3.65 };

export function buildPark(scene: THREE.Scene) {
  const world = group(scene, 0, 0, 0);
  for (let i = 0; i < 3; i++) {
    const ripple = ring(world, 13.3 + i * 1.03, 0.028, ["#e9f9fb", "#cde8f2", "#e9f9fb"][i], 0, -1.3, 0);
    ripple.rotation.x = Math.PI / 2;
    ripple.scale.y = 0.73;
    ripple.castShadow = false;
  }
  islandLayer(world, "#75a9b3", 12.6, 8.55, -0.66, 0.57);
  islandLayer(world, "#f2dbc0", 12.85, 8.78, -0.27, 0.49);
  islandLayer(world, turf, 12.45, 8.43, 0, 0.32);
  const loop = [[-8.8, -0.5], [-5.4, -4.0], [-1, -5.8], [4.9, -3.5], [8.8, -0.1], [6.1, 3.3], [1.3, 5.7], [-4.8, 4.5], [-9, 2.7]];
  pathway(world, loop, "#fff1dd", 0.97, 0.28, true);
  pathway(world, loop, "#efbfd2", 0.78, 0.31, true);
  pathway(world, [[-7, 2.2], [-3.4, 0.1], [-0.6, 0.25], [3, 0.5], [7.7, 0.6]], "#fff0df", 0.72, 0.32);
  pathway(world, [[-7, 2.2], [-3.4, 0.1], [-0.6, 0.25], [3, 0.5], [7.7, 0.6]], "#f0c2d3", 0.57, 0.37);
  fountain(world);
  entrance(world);
  const gear = backend(world);
  const cloudRide = cloud(world);
  observatory(world);
  booth(world, -2.1, -3.65, rose);
  booth(world, 2.85, 4.0, lilac);
  booth(world, -8.05, 3.5, "#7cb6cc");

  const trees = [
    [-11, -1.5], [-10.4, -3.5], [-8.7, -6], [-4.1, -6.4], [-2.6, -7], [0.6, -7.2], [3.2, -6.8],
    [8.85, -4.45], [10, -2.5], [11, 0.3], [10.1, 2], [9.4, 4.2], [7.8, 6.2], [4.6, 6.8],
    [2.7, 6.7], [0, 7.2], [-2.3, 6.8], [-6.6, 5.6], [-9.8, 4], [-11, 1.15], [-4.2, -2],
    [0.65, -3.7], [2.42, -2.65], [0.7, 3.0], [-2.6, 3.05], [4.9, 1.64],
  ];
  trees.forEach(([x, z], i) => {
    const scale = 0.64 + (i % 5) * 0.10;
    if (i % 4 === 2) cypress(world, x, z, scale);
    else cherry(world, x, z, scale, [pink, "#efa7bf", "#efb9db"][i % 3]);
  });

  const lamps = [[-9.5, 0.8], [-5.6, -1.55], [-3.2, 1.65], [1.45, 1.22], [3.3, -0.35], [7.1, 1.83], [-1.4, 5.0], [5.8, 2.6], [-3.57, 4.8]];
  lamps.forEach(([x, z]) => {
    shape(world, cylinder, "#796c95", x, 0.67, z, 0.049, 1.12, 0.049);
    shape(world, ball, "#fff0c9", x, 1.28, z, 0.16, 0.2, 0.16);
  });

  for (let i = 0; i < 56; i++) {
    const angle = i * 2.39996;
    const radius = 0.81 + (i % 5) * 0.024;
    const x = Math.cos(angle) * 12.4 * radius;
    const z = Math.sin(angle) * 8.4 * radius;
    shape(world, ball, i % 2 ? "#72b5a3" : "#d1ead1", x, 0.28, z, 0.17 + i % 3 * 0.06, 0.14, 0.18);
  }

  for (const [x, z, scale] of [[-12.7, -5.2, 0.83], [10.8, -7.8, 1.05], [12.9, 5.7, 0.77], [-13.3, 6.6, 0.65]]) {
    const puff = group(world, x, 0.55, z);
    puff.scale.setScalar(scale);
    for (const [dx, dy, size] of [[-0.66, 0, 0.46], [-0.23, 0.16, 0.66], [0.26, 0.28, 0.74], [0.84, 0.01, 0.42]]) {
      shape(puff, ball, "#f5fcff", dx, dy, 0, size * 1.3, size, size);
    }
  }

  const tram = group(world, spawn.x, 0.51, spawn.z);
  tram.rotation.y = -0.58;
  shape(tram, box, "#c77da0", 0, 0.24, 0, 1.25, 0.43, 0.81);
  shape(tram, box, "#4e507a", -0.05, 0.57, 0, 0.71, 0.45, 0.71);
  shape(tram, box, pink, -0.05, 0.83, 0, 0.92, 0.16, 0.88);
  shape(tram, box, "#d8eef9", 0.32, 0.6, 0, 0.06, 0.22, 0.55);
  for (const z of [-0.42, 0.42]) {
    shape(tram, box, blue, -0.07, 0.59, z * 0.88, 0.49, 0.23, 0.08);
    for (const x of [-0.39, 0.4]) {
      shape(tram, cylinder, ink, x, 0.13, z, 0.17, 0.11, 0.17).rotation.x = Math.PI / 2;
      shape(tram, ball, "#ffdbb0", x, 0.13, z * 1.16, 0.074, 0.074, 0.041);
    }
  }
  return { world, gear, ...cloudRide, tram };
}
