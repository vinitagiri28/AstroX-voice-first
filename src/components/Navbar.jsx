
import "./Navbar.css";
import { NavLink, Link } from "react-router-dom";

function Navbar() {
  return (
    <header className="navbar">
      <Link to="/" className="logo-left">
        <div className="logo-circle">
          A<span>X</span>
        </div>

        <span className="website-name">AstroX</span>
      </Link>

      <nav className="nav-links">
        <NavLink to="/" end>
          Home
        </NavLink>

        <NavLink to="/explore-space">
          Explore Space
        </NavLink>

        <NavLink to="/earth-health">
          Earth Health
        </NavLink>

        <NavLink to="/climate">
          Climate
        </NavLink>

        <NavLink to="/ai-chatbot">
          AI chatbot
        </NavLink>

        <NavLink to="/contact">
          Contact
        </NavLink>
      </nav>

      <div className="auth">
        <Link to="/login">
          <button className="login">Login</button>
          <button className="signup">Sign Up</button>
        </Link>
      </div>
    </header>
  );
}

export default Navbar;
