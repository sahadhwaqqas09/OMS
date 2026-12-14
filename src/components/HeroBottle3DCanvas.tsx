"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

function createBrandPlaqueTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 960;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Deep aubergine satin plate
    ctx.fillStyle = "#21102F";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Fine champagne gold inner border
    ctx.strokeStyle = "#C5A46D";
    ctx.lineWidth = 6;
    ctx.strokeRect(38, 38, canvas.width - 76, canvas.height - 76);

    ctx.strokeStyle = "rgba(197, 164, 109, 0.45)";
    ctx.lineWidth = 2;
    ctx.strokeRect(56, 56, canvas.width - 112, canvas.height - 112);

    // Monogram mark
    ctx.strokeStyle = "#C5A46D";
    ctx.lineWidth = 3;
    ctx.strokeRect(canvas.width / 2 - 48, 128, 96, 96);
    ctx.fillStyle = "#C5A46D";
    ctx.font = '600 32px Georgia, "Times New Roman", serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("OMS", canvas.width / 2, 178);

    // Brand Title
    ctx.fillStyle = "#F5EBDD";
    ctx.font = '600 56px Georgia, "Times New Roman", serif';
    ctx.fillText("ONE MAN", canvas.width / 2, 390);
    ctx.fillText("SHOW", canvas.width / 2, 462);

    // Divider line
    ctx.fillStyle = "#C5A46D";
    ctx.fillRect(canvas.width / 2 - 110, 520, 220, 2);

    // Subtitle
    ctx.fillStyle = "#C5A46D";
    ctx.font = "500 28px Arial, sans-serif";
    ctx.fillText("P E R F U M E S", canvas.width / 2, 576);

    // Concentration
    ctx.fillStyle = "rgba(245, 235, 221, 0.78)";
    ctx.font = "400 22px Arial, sans-serif";
    ctx.fillText("EXTRAIT DE PARFUM", canvas.width / 2, 740);

    ctx.fillStyle = "rgba(197, 164, 109, 0.75)";
    ctx.font = "400 18px Arial, sans-serif";
    ctx.fillText("SIGNATURE RESERVE", canvas.width / 2, 782);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export default function HeroBottle3DCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Detect WebGL capability safely
    const testCanvas = document.createElement("canvas");
    const gl =
      testCanvas.getContext("webgl2") ||
      testCanvas.getContext("webgl") ||
      testCanvas.getContext("experimental-webgl");

    if (!gl) {
      setWebglFailed(true);
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || 500;
    const height = container.clientHeight || 560;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Studio environment reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 50);
    camera.position.set(1.4, 0.55, 7.8);

    // Architectural studio lighting
    const ambient = new THREE.AmbientLight("#F5EBDD", 0.75);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight("#FFFDF8", 2.4);
    keyLight.position.set(4, 6, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const rimPurpleLight = new THREE.DirectionalLight("#8C52B5", 1.8);
    rimPurpleLight.position.set(-4.5, 2.5, -3);
    scene.add(rimPurpleLight);

    const goldFill = new THREE.PointLight("#C5A46D", 2.2, 12);
    goldFill.position.set(-2.5, -1.2, 3.5);
    scene.add(goldFill);

    // Minimalist cream stone plinth under the bottle
    const plinthGroup = new THREE.Group();
    const plinthGeo = new THREE.BoxGeometry(2.7, 0.16, 2.1);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: "#E8DAC6",
      roughness: 0.75,
      metalness: 0.05,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.set(0, -1.75, 0);
    plinth.receiveShadow = true;
    plinthGroup.add(plinth);

    const plinthGoldTrim = new THREE.Mesh(
      new THREE.BoxGeometry(2.74, 0.025, 2.14),
      new THREE.MeshStandardMaterial({ color: "#C5A46D", metalness: 0.88, roughness: 0.25 })
    );
    plinthGoldTrim.position.set(0, -1.66, 0);
    plinthGroup.add(plinthGoldTrim);
    scene.add(plinthGroup);

    // Subtle soft shadow plane
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 8),
      new THREE.ShadowMaterial({ opacity: 0.16 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.65;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    const bottlePivot = new THREE.Group();
    scene.add(bottlePivot);

    const plaqueTexture = createBrandPlaqueTexture();

    const loader = new GLTFLoader();
    let disposed = false;

    loader.load(
      "/models/one-man-show-bottle.glb",
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        model.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;

            if (obj.name === "BottleGlassBody" || obj.name === "BottleGlassBase") {
              obj.material = new THREE.MeshPhysicalMaterial({
                color: new THREE.Color("#35134F"),
                metalness: 0.04,
                roughness: 0.07,
                transmission: 0.76,
                ior: 1.54,
                thickness: 1.25,
                attenuationColor: new THREE.Color("#21102F"),
                attenuationDistance: 1.4,
                clearcoat: 1.0,
                clearcoatRoughness: 0.05,
                envMapIntensity: 1.5,
              });
            } else if (
              obj.name === "ChampagneGoldCap" ||
              obj.name === "GoldShoulderPlate" ||
              obj.name === "GoldAtomizerNeck" ||
              obj.name === "FrontPlaqueGoldFrame"
            ) {
              obj.material = new THREE.MeshStandardMaterial({
                color: new THREE.Color("#C5A46D"),
                metalness: 0.92,
                roughness: 0.18,
                envMapIntensity: 1.4,
              });
            } else if (obj.name === "FrontBrandPlaque") {
              obj.material = new THREE.MeshStandardMaterial({
                map: plaqueTexture,
                metalness: 0.25,
                roughness: 0.3,
              });
            }
          }
        });

        model.scale.setScalar(1.06);
        bottlePivot.add(model);
        setLoaded(true);
      },
      undefined,
      () => {
        if (!disposed) setWebglFailed(true);
      }
    );

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.15, 0);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minPolarAngle = Math.PI / 3;
    controls.maxPolarAngle = (Math.PI * 2) / 3;
    controls.autoRotate = !reducedMotion;
    controls.autoRotateSpeed = 0.75;

    let isInteracting = false;
    controls.addEventListener("start", () => {
      isInteracting = true;
      controls.autoRotate = false;
    });
    controls.addEventListener("end", () => {
      isInteracting = false;
      if (!reducedMotion) {
        setTimeout(() => {
          if (!disposed && !isInteracting) {
            controls.autoRotate = true;
          }
        }, 2500);
      }
    });

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 500;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      if (!reducedMotion) {
        bottlePivot.position.y = Math.sin(elapsed * 1.15) * 0.06;
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      controls.dispose();
      plaqueTexture.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="relative flex h-full w-full items-center justify-center bg-[#F5EBDD]">
        <img
          src="/images/royal-oud-signature.jpg"
          alt="ONE MAN SHOW PERFUMES Signature Bottle"
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className="relative h-full w-full select-none">
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#F5EBDD]">
          <img
            src="/images/royal-oud-signature.jpg"
            alt="Loading 3D Signature Bottle"
            className="h-full w-full object-cover opacity-50"
          />
        </div>
      )}
      <div
        ref={containerRef}
        className="h-full w-full cursor-grab active:cursor-grabbing touch-pan-y"
        aria-label="Interactive 3D ONE MAN SHOW PERFUMES bottle"
      />
    </div>
  );
}
