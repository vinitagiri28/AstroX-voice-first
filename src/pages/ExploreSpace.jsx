
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  CSS2DRenderer,
  CSS2DObject
} from "three/examples/jsm/renderers/CSS2DRenderer.js";

import milkyWay from "../assets/milky way.jpeg";
import andromeda from "../assets/Andromeda.jpeg";
import triangulum from "../assets/Triangulum.jpeg";
import whirlpool from "../assets/Whirlpool.jpeg";
import sombrero from "../assets/somabrero.jpeg";

import "./ExploreSpace.css";

function ExploreSpace() {
  const spaceRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const container = spaceRef.current;
    if (!container) return;

    // SCENE
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);

    // CAMERA
    const camera = new THREE.PerspectiveCamera(
      60,
      container.clientWidth / container.clientHeight,
      0.1,
      3000
    );
    camera.position.set(0, 90, 150);

    // WEBGL RENDERER
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    // LABEL RENDERER
    const labelRenderer = new CSS2DRenderer();
    labelRenderer.setSize(
      container.clientWidth,
      container.clientHeight
    );
    labelRenderer.domElement.className = "planet-label-layer";
    container.appendChild(labelRenderer.domElement);

    // ORBIT CONTROLS
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.zoomSpeed = 1.2;
    controls.minDistance = 45;
    controls.maxDistance = 350;

    // LIGHTS
    scene.add(new THREE.AmbientLight(0xffffff, 0.7));

    const sunLight = new THREE.PointLight(0xffffff, 3, 1000);
    scene.add(sunLight);

    // BACKGROUND STARS
    const starGeometry = new THREE.BufferGeometry();
    const starVertices = [];

    for (let i = 0; i < 10000; i++) {
      starVertices.push(
        (Math.random() - 0.5) * 2000,
        (Math.random() - 0.5) * 2000,
        (Math.random() - 0.5) * 2000
      );
    }

    starGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(starVertices, 3)
    );

    const starMaterial = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1.2
    });

    const stars = new THREE.Points(starGeometry, starMaterial);
    scene.add(stars);

    // SOLAR SYSTEM
    const solarSystem = new THREE.Group();
    scene.add(solarSystem);

    // SUN
    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(10, 48, 48),
      new THREE.MeshBasicMaterial({ color: 0xffcc33 })
    );
    solarSystem.add(sun);

    // SUN GLOW
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(12, 32, 32),
      new THREE.MeshBasicMaterial({
        color: 0xff9900,
        transparent: true,
        opacity: 0.18
      })
    );
    solarSystem.add(glow);

    // PLANET LABELS
    function addLabel(object, name, y) {
      const div = document.createElement("div");
      div.className = "planet-label";
      div.textContent = name;

      const label = new CSS2DObject(div);
      label.position.set(0, y, 0);
      object.add(label);
    }

    addLabel(sun, "Sun", 13);

    // PLANET DATA
    const planetData = [
      { name: "Mercury", size: 1.5, distance: 18, color: 0xaaaaaa, speed: 0.012 },
      { name: "Venus", size: 2, distance: 25, color: 0xffcc88, speed: 0.009 },
      { name: "Earth", size: 2.3, distance: 33, color: 0x3399ff, speed: 0.007 },
      { name: "Mars", size: 1.8, distance: 41, color: 0xff5533, speed: 0.006 },
      { name: "Jupiter", size: 5, distance: 53, color: 0xffaa88, speed: 0.004 },
      { name: "Saturn", size: 4.3, distance: 67, color: 0xffddaa, speed: 0.003 },
      { name: "Uranus", size: 3.2, distance: 80, color: 0x66ffff, speed: 0.002 },
      { name: "Neptune", size: 3.1, distance: 94, color: 0x3366ff, speed: 0.0015 }
    ];

    const planets = [];

    // CREATE PLANETS AND ORBITS
    planetData.forEach((data) => {
      const geometry = new THREE.SphereGeometry(data.size, 32, 32);

      const material = new THREE.MeshStandardMaterial({
        color: data.color,
        roughness: 0.8
      });

      const planet = new THREE.Mesh(geometry, material);

      planet.userData = {
        ...data,
        angle: Math.random() * Math.PI * 2,
        paused: false
      };

      solarSystem.add(planet);
      addLabel(planet, data.name, data.size + 2);

      // ORBIT LINE
      const orbitGeometry = new THREE.RingGeometry(
        data.distance - 0.08,
        data.distance + 0.08,
        128
      );

      const orbitMaterial = new THREE.MeshBasicMaterial({
        color: 0x555555,
        side: THREE.DoubleSide
      });

      const orbit = new THREE.Mesh(orbitGeometry, orbitMaterial);
      orbit.rotation.x = Math.PI / 2;
      solarSystem.add(orbit);

      // SATURN RING
      if (data.name === "Saturn") {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(5.5, 8, 64),
          new THREE.MeshBasicMaterial({
            color: 0xc9ad82,
            side: THREE.DoubleSide
          })
        );

        ring.rotation.x = Math.PI / 2.5;
        planet.add(ring);
      }

      planets.push(planet);
    });

    // RAYCASTER
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    // PLANET HOVER
    function onMouseMove(event) {
      const rect = renderer.domElement.getBoundingClientRect();

      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);

      planets.forEach((planet) => {
        planet.userData.paused = false;
      });

      const intersects = raycaster.intersectObjects(planets);

      if (intersects.length > 0) {
        intersects[0].object.userData.paused = true;
        renderer.domElement.style.cursor = "pointer";
      } else {
        renderer.domElement.style.cursor = "grab";
      }
    }

    renderer.domElement.addEventListener("mousemove", onMouseMove);

    // CLICK ON EARTH
    function onPlanetClick(event) {
      const rect = renderer.domElement.getBoundingClientRect();

      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);

      const intersects = raycaster.intersectObjects(planets);

      if (intersects.length > 0) {
        const clickedPlanet = intersects[0].object;

        if (clickedPlanet.userData.name === "Earth") {
          navigate("/earth");
        }
      }
    }

    renderer.domElement.addEventListener("click", onPlanetClick);

    // ANIMATION
    let animationId;

    function animate() {
      animationId = requestAnimationFrame(animate);

      planets.forEach((planet) => {
        const data = planet.userData;

        if (!data.paused) {
          data.angle += data.speed;
        }

        planet.position.x = Math.cos(data.angle) * data.distance;
        planet.position.z = Math.sin(data.angle) * data.distance;
      });

      stars.rotation.y += 0.0001;

      controls.update();
      renderer.render(scene, camera);
      labelRenderer.render(scene, camera);
    }

    animate();

    // RESPONSIVE SIZE
    function handleResize() {
      const width = container.clientWidth;
      const height = container.clientHeight;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      renderer.setSize(width, height);
      labelRenderer.setSize(width, height);
    }

    window.addEventListener("resize", handleResize);

    // CLEANUP
    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", handleResize);

      renderer.domElement.removeEventListener("mousemove", onMouseMove);
      renderer.domElement.removeEventListener("click", onPlanetClick);

      controls.dispose();

      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();

        if (object.material) {
          if (Array.isArray(object.material)) {
            object.material.forEach((material) => material.dispose());
          } else {
            object.material.dispose();
          }
        }
      });

      renderer.dispose();

      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }

      if (container.contains(labelRenderer.domElement)) {
        container.removeChild(labelRenderer.domElement);
      }
    };
  }, [navigate]);

  return (
    <div className="explore-space-page">

      {/* SOLAR SYSTEM */}
      <section id="space" ref={spaceRef}>
        <div className="space-title">
          <h2>Our Galaxy – Milky Way</h2>
          <p>
            The Milky Way galaxy contains our Solar System
            and billions of stars.
          </p>
        </div>
      </section>

      {/* FAMOUS GALAXIES */}
      <section className="galaxy-section">
        <div className="galaxy-box">

          <h2 className="galaxy-heading">
            Famous Galaxies In The Universe
          </h2>

          <div className="galaxy-slider">

            <div className="galaxy-card">
              <div className="card-img">
                <img src={milkyWay} alt="Milky Way" />
                <div className="galaxy-info">
                  <p>
                    Our home galaxy containing billions of stars
                    including our Sun.
                  </p>
                </div>
              </div>
              <h3 className="galaxy-name">Milky Way</h3>
            </div>

            <div className="galaxy-card">
              <div className="card-img">
                <img src={andromeda} alt="Andromeda" />
                <div className="galaxy-info">
                  <p>
                    The nearest large galaxy to the Milky Way
                    about 2.5 million light-years away.
                  </p>
                </div>
              </div>
              <h3 className="galaxy-name">Andromeda</h3>
            </div>

            <div className="galaxy-card">
              <div className="card-img">
                <img src={triangulum} alt="Triangulum" />
                <div className="galaxy-info">
                  <p>
                    A spiral galaxy located around 3 million
                    light-years from Earth.
                  </p>
                </div>
              </div>
              <h3 className="galaxy-name">Triangulum</h3>
            </div>

            <div className="galaxy-card">
              <div className="card-img">
                <img src={whirlpool} alt="Whirlpool" />
                <div className="galaxy-info">
                  <p>
                    A famous spiral galaxy known for its
                    beautiful arms.
                  </p>
                </div>
              </div>
              <h3 className="galaxy-name">Whirlpool</h3>
            </div>

            <div className="galaxy-card">
              <div className="card-img">
                <img src={sombrero} alt="Sombrero" />
                <div className="galaxy-info">
                  <p>
                    A galaxy with a bright core and large
                    dust ring like a hat.
                  </p>
                </div>
              </div>
              <h3 className="galaxy-name">Sombrero</h3>
            </div>

            <div className="galaxy-card">
              <div className="card-img">
                <img src={whirlpool} alt="Cartwheel" />
                <div className="galaxy-info">
                  <p>
                    A rare ring galaxy formed after a
                    massive cosmic collision.
                  </p>
                </div>
              </div>
              <h3 className="galaxy-name">Cartwheel</h3>
            </div>

          </div>
        </div>
      </section>

    </div>
  );
}

export default ExploreSpace;
