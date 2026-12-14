import fs from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";

// Minimal FileReader polyfill for Node.js GLTFExporter binary mode
if (typeof globalThis.FileReader === "undefined") {
  class NodeFileReader {
    result: ArrayBuffer | string | null = null;
    onloadend: (() => void) | null = null;
    onerror: ((err: unknown) => void) | null = null;
    readAsArrayBuffer(blob: Blob) {
      blob
        .arrayBuffer()
        .then((buf) => {
          this.result = buf;
          this.onloadend?.();
        })
        .catch((err) => this.onerror?.(err));
    }
  }
  // @ts-expect-error polyfill for node script
  globalThis.FileReader = NodeFileReader;
}

async function generateBottleGlb() {
  const root = new THREE.Group();
  root.name = "OneManShowPerfumeBottle";

  // 1. Outer architectural sharp-edged royal purple crystal bottle
  const glassMaterial = new THREE.MeshPhysicalMaterial({
    name: "RoyalPurpleGlass",
    color: new THREE.Color("#35134F"),
    metalness: 0.05,
    roughness: 0.08,
    transmission: 0.72,
    ior: 1.54,
    thickness: 1.1,
    attenuationColor: new THREE.Color("#21102F"),
    attenuationDistance: 1.6,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });

  // Main faceted rectangular flacon body
  const bodyGeo = new THREE.BoxGeometry(1.72, 2.32, 0.96, 1, 1, 1);
  const bodyMesh = new THREE.Mesh(bodyGeo, glassMaterial);
  bodyMesh.name = "BottleGlassBody";
  bodyMesh.position.set(0, 0, 0);
  root.add(bodyMesh);

  // Heavy architectural glass base plinth
  const baseGeo = new THREE.BoxGeometry(1.76, 0.24, 1.0);
  const baseMesh = new THREE.Mesh(baseGeo, glassMaterial);
  baseMesh.name = "BottleGlassBase";
  baseMesh.position.set(0, -1.28, 0);
  root.add(baseMesh);

  // 2. Inner perfume elixir core (deep aubergine-amber glow inside glass)
  const elixirMaterial = new THREE.MeshStandardMaterial({
    name: "ExtraitElixir",
    color: new THREE.Color("#4A1B6D"),
    emissive: new THREE.Color("#21102F"),
    emissiveIntensity: 0.25,
    metalness: 0.15,
    roughness: 0.18,
  });
  const elixirGeo = new THREE.BoxGeometry(1.42, 1.88, 0.68);
  const elixirMesh = new THREE.Mesh(elixirGeo, elixirMaterial);
  elixirMesh.name = "BottleElixirCore";
  elixirMesh.position.set(0, -0.06, 0);
  root.add(elixirMesh);

  // 3. Champagne Gold Metallic Collar & Atomizer Neck
  const goldMaterial = new THREE.MeshStandardMaterial({
    name: "ChampagneGold",
    color: new THREE.Color("#C5A46D"),
    metalness: 0.92,
    roughness: 0.2,
  });

  const shoulderGeo = new THREE.BoxGeometry(1.15, 0.12, 0.72);
  const shoulderMesh = new THREE.Mesh(shoulderGeo, goldMaterial);
  shoulderMesh.name = "GoldShoulderPlate";
  shoulderMesh.position.set(0, 1.22, 0);
  root.add(shoulderMesh);

  const neckGeo = new THREE.CylinderGeometry(0.24, 0.26, 0.28, 24);
  const neckMesh = new THREE.Mesh(neckGeo, goldMaterial);
  neckMesh.name = "GoldAtomizerNeck";
  neckMesh.position.set(0, 1.4, 0);
  root.add(neckMesh);

  // 4. Heavy Geometric Champagne Gold Cap (sharp 90-degree edges)
  const capGeo = new THREE.BoxGeometry(0.92, 0.86, 0.68);
  const capMesh = new THREE.Mesh(capGeo, goldMaterial);
  capMesh.name = "ChampagneGoldCap";
  capMesh.position.set(0, 1.92, 0);
  root.add(capMesh);

  // Subtle recessed gold inlay line on cap
  const capBandMat = new THREE.MeshStandardMaterial({
    name: "DarkAubergineInlay",
    color: new THREE.Color("#21102F"),
    metalness: 0.4,
    roughness: 0.4,
  });
  const capBandGeo = new THREE.BoxGeometry(0.935, 0.05, 0.695);
  const capBandMesh = new THREE.Mesh(capBandGeo, capBandMat);
  capBandMesh.name = "CapInlayBand";
  capBandMesh.position.set(0, 1.56, 0);
  root.add(capBandMesh);

  // 5. Front Engraved/Printed Plaque (textured dynamically in client for razor-sharp typography)
  const plaqueGeo = new THREE.PlaneGeometry(1.22, 1.48);
  const plaqueMat = new THREE.MeshStandardMaterial({
    name: "FrontEngravedPlaque",
    color: new THREE.Color("#21102F"),
    metalness: 0.35,
    roughness: 0.28,
  });
  const plaqueMesh = new THREE.Mesh(plaqueGeo, plaqueMat);
  plaqueMesh.name = "FrontBrandPlaque";
  plaqueMesh.position.set(0, -0.02, 0.486);
  root.add(plaqueMesh);

  // Gold hairline frame around front plaque
  const frameOuterGeo = new THREE.BoxGeometry(1.28, 1.54, 0.015);
  const frameMesh = new THREE.Mesh(frameOuterGeo, goldMaterial);
  frameMesh.name = "FrontPlaqueGoldFrame";
  frameMesh.position.set(0, -0.02, 0.478);
  root.add(frameMesh);

  const exporter = new GLTFExporter();
  const glbBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
    exporter.parse(
      root,
      (result) => {
        if (result instanceof ArrayBuffer) {
          resolve(result);
        } else {
          reject(new Error("Expected binary GLB ArrayBuffer"));
        }
      },
      (err) => reject(err),
      { binary: true }
    );
  });

  const outPath = path.join(process.cwd(), "public", "models", "one-man-show-bottle.glb");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, Buffer.from(glbBuffer));
  console.log(`Generated ${outPath} (${glbBuffer.byteLength} bytes)`);
}

generateBottleGlb().catch((err) => {
  console.error(err);
  process.exit(1);
});
