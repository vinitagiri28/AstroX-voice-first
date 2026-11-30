
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";
import "./Earth.css";

const facts = [
  {
    title: "Earth's Structure",
    description:
      "Earth has four main layers: crust, mantle, outer core and inner core.",
    icon: "🌋",
  },
  {
    title: "Atmosphere",
    description:
      "Earth's atmosphere protects life and contains mainly nitrogen and oxygen.",
    icon: "☁️",
  },
  {
    title: "Oceans",
    description:
      "Around 71% of Earth's surface is covered by water.",
    icon: "🌊",
  },
  {
    title: "Moon",
    description:
      "The Moon is Earth's natural satellite and takes about 27.3 days to orbit Earth.",
    icon: "🌙",
  },
  {
    title: "Rotation",
    description:
      "Earth rotates once in approximately 24 hours, creating day and night.",
    icon: "🌍",
  },
  {
    title: "Revolution",
    description:
      "Earth takes approximately 365.25 days to complete one orbit around the Sun.",
    icon: "☀️",
  },
];

export default function Earth() {
  const mountRef = useRef(null);
  const [activeFact, setActiveFact] = useState(0);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );
    camera.position.set(0, 0, 3.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enableZoom = true;
    controls.minDistance = 2.2;
    controls.maxDistance = 6;

    const light = new THREE.PointLight(0xffffff, 2.5);
    light.position.set(5, 3, 5);
    scene.add(light);

    scene.add(new THREE.AmbientLight(0xffffff, 0.65));

    const geometry = new THREE.SphereGeometry(1, 64, 64);
    const textureLoader = new THREE.TextureLoader();

    const earthMaterial = new THREE.MeshPhongMaterial({
      map: textureLoader.load(
        "https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg"
      ),
      shininess: 12,
    });

    const earth = new THREE.Mesh(geometry, earthMaterial);
    scene.add(earth);

    // Glowing atmosphere
    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.035, 64, 64),
      new THREE.MeshBasicMaterial({
        color: 0x279cff,
        transparent: true,
        opacity: 0.13,
        side: THREE.BackSide,
      })
    );
    scene.add(atmosphere);

    // Stars
    const starGeometry = new THREE.BufferGeometry();
    const starPositions = [];

    for (let i = 0; i < 1800; i++) {
      starPositions.push(
        (Math.random() - 0.5) * 100,
        (Math.random() - 0.5) * 100,
        (Math.random() - 0.5) * 100
      );
    }

    starGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(starPositions, 3)
    );

    const stars = new THREE.Points(
      starGeometry,
      new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.075,
      })
    );
    scene.add(stars);

    let animationId;

    const animate = () => {
      animationId = requestAnimationFrame(animate);

      earth.rotation.y += 0.0015;
      atmosphere.rotation.y += 0.0015;

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    const resize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    window.addEventListener("resize", resize);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resize);
      controls.dispose();
      geometry.dispose();
      earthMaterial.dispose();
      starGeometry.dispose();
      renderer.dispose();

      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="earth-page">
      <nav className="earth-nav">
        <a href="/explore-space">← Explore Space</a>
        <h2>ASTROX <span>EARTH EXPLORER</span></h2>
        <span className="live-status">● 3D EXPERIENCE</span>
      </nav>

      <section className="earth-hero">
        <div className="earth-heading">
          <span className="earth-tag">OUR HOME PLANET</span>
          <h1>Planet <span>Earth</span></h1>
          <p>
            Explore our beautiful blue planet and discover
            the science behind life on Earth.
          </p>
        </div>

        <div className="earth-layout">
          <div className="earth-globe" ref={mountRef}>
            <div className="globe-hint">DRAG TO ROTATE · SCROLL TO ZOOM</div>
          </div>

          <div className="earth-info">
            <span className="info-label">PLANET OVERVIEW</span>
            <h2>The Blue Planet</h2>
            <p>
              Earth is the third planet from the Sun and the only
              known planet to support life.
            </p>

            <div className="earth-stats">
              <div>
                <strong>149.6M</strong>
                <span>Distance from Sun (km)</span>
              </div>
              <div>
                <strong>12,742</strong>
                <span>Diameter (km)</span>
              </div>
              <div>
                <strong>365.25</strong>
                <span>Orbit period (days)</span>
              </div>
              <div>
                <strong>1</strong>
                <span>Natural satellite</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="earth-discover">
        <div className="section-heading">
          <span>DISCOVER EARTH</span>
          <h2>Explore Its Secrets</h2>
          <p>Discover the most important features of our planet.</p>
        </div>

        <div className="earth-fact-layout">
          <div className="fact-list">
            {facts.map((fact, index) => (
              <button
                key={fact.title}
                className={activeFact === index ? "fact-btn active" : "fact-btn"}
                onClick={() => setActiveFact(index)}
              >
                <span>{fact.icon}</span>
                {fact.title}
                <span className="fact-arrow">→</span>
              </button>
            ))}
          </div>

          <div className="fact-detail">
            <span className="fact-icon">{facts[activeFact].icon}</span>
            <span className="info-label">EARTH KNOWLEDGE</span>
            <h2>{facts[activeFact].title}</h2>
            <p>{facts[activeFact].description}</p>
            <span className="fact-number">
              0{activeFact + 1} / 0{facts.length}
            </span>
          </div>
        </div>
      </section>

      <footer className="earth-footer">
        ASTROX · EXPLORE THE UNIVERSE
      </footer>
    </div>
  );
}
