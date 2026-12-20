import * as THREE from 'three';

export interface PlayerRig {
  root: THREE.Group;
  body: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
}

export interface VehicleRig {
  root: THREE.Group;
  tiltGroup: THREE.Group;
  wheels: THREE.Object3D[];
  headlight?: THREE.Mesh;
  taillight?: THREE.Mesh;
  cargoGroup?: THREE.Group;
  legs?: THREE.Object3D[];
  tail?: THREE.Object3D;
  seatOffset: THREE.Vector3;
}

export function createPlayerMesh(): PlayerRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4c7a1, roughness: 0.8 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x2aa876, roughness: 0.7 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2b3e50, roughness: 0.85 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: 0xffc83d, roughness: 0.35, metalness: 0.1 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.32), shirtMat);
  torso.position.y = 1.05;
  torso.castShadow = true;
  body.add(torso);

  // Backpack
  const pack = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.48, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xe67e22, roughness: 0.65 }),
  );
  pack.position.set(0, 1.08, -0.22);
  pack.castShadow = true;
  body.add(pack);

  // Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), skinMat);
  head.position.y = 1.62;
  head.castShadow = true;
  body.add(head);

  // Mango-yellow safety helmet (Guangxi e-bike soul!)
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.275, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
    helmetMat,
  );
  helmet.position.set(0, 1.67, 0);
  helmet.castShadow = true;
  body.add(helmet);

  // Visor
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.08, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x1e2a35, roughness: 0.2, metalness: 0.4 }),
  );
  visor.position.set(0, 1.66, 0.22);
  body.add(visor);

  // Legs
  const legGeo = new THREE.BoxGeometry(0.2, 0.66, 0.22);
  legGeo.translate(0, -0.33, 0);

  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.15, 0.72, 0);
  leftLeg.castShadow = true;
  body.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.15, 0.72, 0);
  rightLeg.castShadow = true;
  body.add(rightLeg);

  const shoeGeo = new THREE.BoxGeometry(0.22, 0.12, 0.3);
  const lShoe = new THREE.Mesh(shoeGeo, shoeMat);
  lShoe.position.set(0, -0.66, 0.04);
  leftLeg.add(lShoe);
  const rShoe = new THREE.Mesh(shoeGeo, shoeMat);
  rShoe.position.set(0, -0.66, 0.04);
  rightLeg.add(rShoe);

  // Arms
  const armGeo = new THREE.BoxGeometry(0.16, 0.56, 0.18);
  armGeo.translate(0, -0.24, 0);

  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.set(-0.37, 1.32, 0);
  leftArm.castShadow = true;
  body.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, shirtMat);
  rightArm.position.set(0.37, 1.32, 0);
  rightArm.castShadow = true;
  body.add(rightArm);

  return { root, body, leftLeg, rightLeg, leftArm, rightArm };
}

export function createEbikeMesh(): VehicleRig {
  const root = new THREE.Group();
  const tiltGroup = new THREE.Group();
  // Pivot wheelie around rear axle
  tiltGroup.position.set(0, 0.32, -0.58);
  root.add(tiltGroup);

  const frame = new THREE.Group();
  frame.position.set(0, -0.32, 0.58);
  tiltGroup.add(frame);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2ec4b6, roughness: 0.35, metalness: 0.15 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.4 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.8 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xbec8d1, roughness: 0.3, metalness: 0.65 });

  // Deck / footboard
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 1.25), darkMat);
  deck.position.set(0, 0.36, 0.02);
  deck.castShadow = true;
  frame.add(deck);

  // Rear body cowling
  const rear = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.68), bodyMat);
  rear.position.set(0, 0.64, -0.38);
  rear.castShadow = true;
  frame.add(rear);

  // Seat
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.66), darkMat);
  seat.position.set(0, 0.9, -0.32);
  seat.castShadow = true;
  frame.add(seat);

  // Front shield & steering column
  const shield = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.72, 0.24), bodyMat);
  shield.position.set(0, 0.74, 0.54);
  shield.rotation.x = -0.18;
  shield.castShadow = true;
  frame.add(shield);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.26), accentMat);
  stripe.position.set(0, 0.86, 0.53);
  stripe.rotation.x = -0.18;
  frame.add(stripe);

  // Front basket (very Guangxi!)
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.24), metalMat);
  basket.position.set(0, 0.86, 0.76);
  basket.castShadow = true;
  frame.add(basket);

  // Handlebars
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.84, 8), metalMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.15, 0.42);
  frame.add(bar);

  const gripGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.18, 8);
  gripGeo.rotateZ(Math.PI / 2);
  const lg = new THREE.Mesh(gripGeo, darkMat);
  lg.position.set(-0.36, 1.15, 0.42);
  const rg = new THREE.Mesh(gripGeo, darkMat);
  rg.position.set(0.36, 1.15, 0.42);
  frame.add(lg, rg);

  // Headlight
  const headlight = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.14, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xfff4c2, emissive: 0xffe484, emissiveIntensity: 0.7 }),
  );
  headlight.position.set(0, 0.96, 0.67);
  frame.add(headlight);

  // Taillight
  const taillight = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.1, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff2a1f, emissiveIntensity: 0.55 }),
  );
  taillight.position.set(0, 0.74, -0.74);
  frame.add(taillight);

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.16, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.18, 8);
  hubGeo.rotateZ(Math.PI / 2);

  const wheels: THREE.Object3D[] = [];
  for (const wz of [0.62, -0.58]) {
    const w = new THREE.Mesh(wheelGeo, darkMat);
    w.position.set(0, 0.3, wz);
    w.castShadow = true;
    const hub = new THREE.Mesh(hubGeo, metalMat);
    w.add(hub);
    frame.add(w);
    wheels.push(w);
  }

  return {
    root,
    tiltGroup,
    wheels,
    headlight,
    taillight,
    seatOffset: new THREE.Vector3(0, 0.25, -0.26),
  };
}

export function createTrikeMesh(): VehicleRig {
  const root = new THREE.Group();
  const tiltGroup = new THREE.Group();
  root.add(tiltGroup);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2b6cb0, roughness: 0.45, metalness: 0.2 });
  const bedMat = new THREE.MeshStandardMaterial({ color: 0x3b4d63, roughness: 0.7 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1f2429, roughness: 0.85 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xbec8d1, roughness: 0.35, metalness: 0.6 });

  // Front cab section
  const cabFront = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.72, 0.68), bodyMat);
  cabFront.position.set(0, 0.74, 0.72);
  cabFront.castShadow = true;
  tiltGroup.add(cabFront);

  // Seat
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.56), darkMat);
  seat.position.set(0, 0.92, 0.38);
  seat.castShadow = true;
  tiltGroup.add(seat);

  // Handlebars
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 8), metalMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.24, 0.82);
  tiltGroup.add(bar);

  // Rear cargo flatbed
  const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.16, 1.65), bedMat);
  bedFloor.position.set(0, 0.56, -0.76);
  bedFloor.castShadow = true;
  bedFloor.receiveShadow = true;
  tiltGroup.add(bedFloor);

  // Side walls
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 1.65), bodyMat);
  leftWall.position.set(-0.66, 0.86, -0.76);
  leftWall.castShadow = true;
  const rightWall = leftWall.clone();
  rightWall.position.x = 0.66;
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.48, 0.1), bodyMat);
  backWall.position.set(0, 0.86, -1.54);
  const frontWall = backWall.clone();
  frontWall.position.z = 0.02;
  tiltGroup.add(leftWall, rightWall, backWall, frontWall);

  // Mango cargo crates (visible when carrying delivery or just always a couple for flair)
  const cargoGroup = new THREE.Group();
  const crateMat = new THREE.MeshStandardMaterial({ color: 0xc47e36, roughness: 0.85 });
  const mangoMat = new THREE.MeshStandardMaterial({ color: 0xffc824, roughness: 0.38 });
  for (let i = 0; i < 4; i++) {
    const cx = i % 2 === 0 ? -0.3 : 0.3;
    const cz = i < 2 ? -0.45 : -1.08;
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.5), crateMat);
    crate.position.set(cx, 0.8, cz);
    crate.castShadow = true;
    cargoGroup.add(crate);

    for (let m = 0; m < 3; m++) {
      const mango = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mangoMat);
      mango.scale.set(0.95, 0.78, 1.35);
      mango.position.set(cx + (m - 1) * 0.13, 1.0, cz + (m % 2 === 0 ? -0.06 : 0.08));
      cargoGroup.add(mango);
    }
  }
  cargoGroup.visible = false;
  tiltGroup.add(cargoGroup);

  const headlight = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.18, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xfff4c2, emissive: 0xffe484, emissiveIntensity: 0.75 }),
  );
  headlight.position.set(0, 0.9, 1.08);
  tiltGroup.add(headlight);

  const taillight = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.1, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff2a1f, emissiveIntensity: 0.5 }),
  );
  taillight.position.set(0, 0.62, -1.6);
  tiltGroup.add(taillight);

  // 3 Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.22, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheels: THREE.Object3D[] = [];
  const positions: Array<[number, number, number]> = [
    [0, 0.34, 1.02],
    [-0.76, 0.34, -0.82],
    [0.76, 0.34, -0.82],
  ];
  for (const [wx, wy, wz] of positions) {
    const w = new THREE.Mesh(wheelGeo, darkMat);
    w.position.set(wx, wy, wz);
    w.castShadow = true;
    tiltGroup.add(w);
    wheels.push(w);
  }

  return {
    root,
    tiltGroup,
    wheels,
    headlight,
    taillight,
    cargoGroup,
    seatOffset: new THREE.Vector3(0, 0.28, 0.38),
  };
}

export function createBuffaloMesh(): VehicleRig {
  const root = new THREE.Group();
  const tiltGroup = new THREE.Group();
  root.add(tiltGroup);

  const hideMat = new THREE.MeshStandardMaterial({ color: 0x4b4e54, roughness: 0.9 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x2e3036, roughness: 0.92 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0xd9cbb1, roughness: 0.65 });
  const saddleMat = new THREE.MeshStandardMaterial({ color: 0xb83b32, roughness: 0.8 });

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.86, 1.78), hideMat);
  torso.position.set(0, 1.04, 0);
  torso.castShadow = true;
  tiltGroup.add(torso);

  // Red saddle blanket
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.16, 0.72), saddleMat);
  saddle.position.set(0, 1.48, 0.05);
  saddle.castShadow = true;
  tiltGroup.add(saddle);

  // Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 0.68), hideMat);
  head.position.set(0, 1.24, 1.12);
  head.rotation.x = 0.22;
  head.castShadow = true;
  tiltGroup.add(head);

  // Snout
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.24), darkMat);
  snout.position.set(0, 1.08, 1.48);
  tiltGroup.add(snout);

  // Iconic curved water buffalo horns
  const hornGeo = new THREE.ConeGeometry(0.09, 0.62, 6);
  const lHorn = new THREE.Mesh(hornGeo, hornMat);
  lHorn.position.set(-0.46, 1.56, 1.0);
  lHorn.rotation.z = 1.15;
  lHorn.rotation.x = -0.35;
  const rHorn = new THREE.Mesh(hornGeo, hornMat);
  rHorn.position.set(0.46, 1.56, 1.0);
  rHorn.rotation.z = -1.15;
  rHorn.rotation.x = -0.35;
  tiltGroup.add(lHorn, rHorn);

  // Legs
  const legGeo = new THREE.BoxGeometry(0.24, 0.72, 0.24);
  legGeo.translate(0, -0.36, 0);
  const legs: THREE.Object3D[] = [];
  for (const [lx, lz] of [
    [-0.32, 0.62],
    [0.32, 0.62],
    [-0.32, -0.62],
    [0.32, -0.62],
  ] as const) {
    const leg = new THREE.Mesh(legGeo, darkMat);
    leg.position.set(lx, 0.72, lz);
    leg.castShadow = true;
    tiltGroup.add(leg);
    legs.push(leg);
  }

  // Tail
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.58, 0.1), darkMat);
  tail.position.set(0, 1.08, -0.96);
  tail.rotation.x = 0.25;
  tiltGroup.add(tail);

  return {
    root,
    tiltGroup,
    wheels: [],
    legs,
    tail,
    seatOffset: new THREE.Vector3(0, 0.85, 0.05),
  };
}

export function createTrafficCarMesh(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.4, metalness: 0.25 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x263849, roughness: 0.15, metalness: 0.5 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1b1f23, roughness: 0.9 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.68, 3.6), bodyMat);
  chassis.position.y = 0.62;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  g.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.58, 1.85), bodyMat);
  cabin.position.set(0, 1.2, -0.18);
  cabin.castShadow = true;
  g.add(cabin);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.4, 1.55), glassMat);
  windshield.position.set(0, 1.18, -0.18);
  g.add(windshield);

  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [
    [-0.9, 1.08],
    [0.9, 1.08],
    [-0.9, -1.08],
    [0.9, -1.08],
  ] as const) {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(wx, 0.32, wz);
    w.castShadow = true;
    g.add(w);
  }

  // Headlights
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffe082, emissiveIntensity: 0.6 });
  for (const hx of [-0.58, 0.58]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.08), headMat);
    hl.position.set(hx, 0.68, 1.82);
    g.add(hl);
  }

  // Taillights
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xd9251b, emissiveIntensity: 0.5 });
  for (const tx of [-0.58, 0.58]) {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), tailMat);
    tl.position.set(tx, 0.68, -1.82);
    g.add(tl);
  }

  return g;
}

export function createNpcMesh(shirtColor: number): {
  root: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
} {
  const root = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.8 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.75 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x34495e, roughness: 0.85 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.64, 0.28), shirtMat);
  torso.position.y = 1.02;
  torso.castShadow = true;
  root.add(torso);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), skinMat);
  head.position.y = 1.54;
  head.castShadow = true;
  root.add(head);

  const hat = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.16, 8),
    new THREE.MeshStandardMaterial({ color: 0xdcc48e, roughness: 0.85 }),
  );
  hat.position.y = 1.76;
  root.add(hat);

  const legGeo = new THREE.BoxGeometry(0.18, 0.64, 0.18);
  legGeo.translate(0, -0.32, 0);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.14, 0.68, 0);
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.14, 0.68, 0);
  root.add(leftLeg, rightLeg);

  return { root, leftLeg, rightLeg };
}
