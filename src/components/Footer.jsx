
import "./Footer.css";
import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="astrox-footer">

      <div className="footer-grid">

        <div>
          <h3>AstroX</h3>
          <p>
            Learn space, understand Earth, and explore the universe.
          </p>
        </div>

        <div>
          <h3>Explore</h3>
          <Link to="/explore-space">Solar System</Link>
          <Link to="/explore-space">Planets</Link>
          <Link to="/explore-space">Galaxy</Link>
          <Link to="/explore-space">Black Holes</Link>
        </div>

        <div>
          <h3>Earth</h3>
          <Link to="/climate">Climate Data</Link>
          <Link to="/climate">CO₂ Levels</Link>
          <Link to="/climate">Temperature</Link>
          <Link to="/climate">Future Simulation</Link>
        </div>

        <div>
          <h3>Resources</h3>
          <a href="#blog">Blog</a>
          <a href="#help">Help Center</a>
          <a href="#privacy">Privacy Policy</a>
          <a href="#terms">Terms</a>
        </div>

      </div>

      <p className="copyright">
        © 2026 AstroX Space Education
      </p>

    </footer>
  );
}

export default Footer;
