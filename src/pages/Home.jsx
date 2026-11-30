
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "./Home.css";

const heroImages = [
  "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?q=80&w=1600",
  "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?q=80&w=1600",
  "https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=1600",
  "https://images.unsplash.com/photo-1464802686167-b939a6910659?q=80&w=1600"
];

const planets = [
  {
    name: "Sun",
    image: "https://images-assets.nasa.gov/image/PIA03149/PIA03149~orig.jpg"
  },
  {
    name: "Mercury",
    image: "https://images-assets.nasa.gov/image/PIA15162/PIA15162~orig.jpg"
  },
  {
    name: "Venus",
    image: "https://images-assets.nasa.gov/image/PIA00271/PIA00271~orig.jpg"
  },
  {
    name: "Earth",
    image: "https://images-assets.nasa.gov/image/PIA18033/PIA18033~orig.jpg",
    link: "/earth"
  },
  {
    name: "Mars",
    image: "https://images-assets.nasa.gov/image/PIA04591/PIA04591~orig.jpg"
  },
  {
    name: "Jupiter",
    image: "https://images-assets.nasa.gov/image/PIA02873/PIA02873~orig.jpg"
  },
  {
    name: "Saturn",
    image: "https://images-assets.nasa.gov/image/PIA01364/PIA01364~orig.jpg"
  },
  {
    name: "Uranus",
    image: "https://images-assets.nasa.gov/image/PIA18182/PIA18182~orig.jpg"
  },
  {
    name: "Neptune",
    image: "https://images-assets.nasa.gov/image/PIA01492/PIA01492~orig.jpg"
  }
];

function Home() {
  const [slideIndex, setSlideIndex] = useState(0);

  const sliderRef = useRef(null);
  const starCanvasRef = useRef(null);
  const galaxyCanvasRef = useRef(null);
  const animationRef = useRef(null);

  // HERO IMAGE SLIDER
  useEffect(() => {
    const interval = setInterval(() => {
      setSlideIndex((previous) => (previous + 1) % heroImages.length);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const changeSlide = (direction) => {
    setSlideIndex((previous) =>
      (previous + direction + heroImages.length) % heroImages.length
    );
  };

  // ANIMATED STARS BACKGROUND
  useEffect(() => {
    const canvas = starCanvasRef.current;
    const galaxyCanvas = galaxyCanvasRef.current;

    if (!canvas || !galaxyCanvas) return;

    const ctx = canvas.getContext("2d");
    const galaxyCtx = galaxyCanvas.getContext("2d");

    if (!ctx || !galaxyCtx) return;

    let width = 0;
    let height = 0;
    let stars = [];
    let particles = [];

    const resizeCanvas = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;

      const ratio = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = width * ratio;
      canvas.height = height * ratio;

      galaxyCanvas.width = width * ratio;
      galaxyCanvas.height = height * ratio;

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      galaxyCtx.setTransform(ratio, 0, 0, ratio, 0, 0);

      stars = Array.from({ length: 100 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 1.5,
        alpha: Math.random(),
        speed: Math.random() * 0.008 + 0.002
      }));

      particles = Array.from({ length: 45 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 1.8,
        speed: Math.random() * 0.3 + 0.1
      }));
    };

    const animate = () => {
      ctx.clearRect(0, 0, width, height);
      galaxyCtx.clearRect(0, 0, width, height);

      stars.forEach((star) => {
        star.alpha += star.speed;

        if (star.alpha > 1 || star.alpha < 0.15) {
          star.speed *= -1;
        }

        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${star.alpha})`;
        ctx.fill();
      });

      particles.forEach((particle) => {
        particle.y -= particle.speed;

        if (particle.y < 0) {
          particle.y = height;
          particle.x = Math.random() * width;
        }

        galaxyCtx.beginPath();
        galaxyCtx.arc(
          particle.x,
          particle.y,
          particle.radius,
          0,
          Math.PI * 2
        );

        galaxyCtx.fillStyle = "rgba(100,190,255,0.65)";
        galaxyCtx.fill();
      });

      animationRef.current = requestAnimationFrame(animate);
    };

    resizeCanvas();
    animate();

    window.addEventListener("resize", resizeCanvas);

    return () => {
      window.removeEventListener("resize", resizeCanvas);

      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  // PLANET SLIDER
  const scrollPlanets = (direction) => {
    if (!sliderRef.current) return;

    sliderRef.current.scrollBy({
      left: direction * 180,
      behavior: "smooth"
    });
  };

  return (
    <>
      {/* HERO SECTION */}

      <section className="hero">

        <img
          className="hero-background"
          src={heroImages[slideIndex]}
          alt="Universe and space"
        />

        <canvas
          id="starCanvas"
          ref={starCanvasRef}
        />

        <canvas
          id="brokenGalaxy"
          ref={galaxyCanvasRef}
        />

        <div className="hero-text">
          <h1>Explore The Universe</h1>

          <p>
            Learn about planets, stars, galaxies and the universe with AstroX!
          </p>

          <Link to="/explore-space" className="explore">
            Start Exploring
          </Link>
        </div>

        {/* HERO SLIDER CONTROLS */}

        <div className="hero-pages">

          <button
            className="hero-arrow"
            onClick={() => changeSlide(-1)}
            aria-label="Previous slide"
          >
            &#10094;
          </button>

          {[1, 2].map((number) => (
            <button
              key={number}
              className={`dot ${
                slideIndex === number ? "active" : ""
              }`}
              onClick={() => setSlideIndex(number)}
              aria-label={`Show slide ${number + 1}`}
            >
              {number + 1}
            </button>
          ))}

          <button
            className="hero-arrow"
            onClick={() => changeSlide(1)}
            aria-label="Next slide"
          >
            &#10095;
          </button>

        </div>

      </section>

      {/* PLANET HIGHLIGHTS */}

      <section className="space-highlights-section">

        <div className="slider-wrapper">

          <button
            className="slider-arrow left-arrow"
            onClick={() => scrollPlanets(-1)}
            aria-label="Previous planets"
          >
            &#10094;
          </button>

          <div className="planet-slider" ref={sliderRef}>

            {planets.map((planet) => (
              <div className="planet-wrapper" key={planet.name}>

                {planet.link ? (
                  <Link to={planet.link}>
                    <div className="planet-circle">
                      <img
                        src={planet.image}
                        alt={planet.name}
                        loading="lazy"
                      />
                    </div>
                  </Link>
                ) : (
                  <div className="planet-circle">
                    <img
                      src={planet.image}
                      alt={planet.name}
                      loading="lazy"
                    />
                  </div>
                )}

                <span className="planet-name">
                  {planet.name}
                </span>

              </div>
            ))}

          </div>

          <button
            className="slider-arrow right-arrow"
            onClick={() => scrollPlanets(1)}
            aria-label="Next planets"
          >
            &#10095;
          </button>

        </div>

      </section>
    </>
  );
}

export default Home;
