import React from 'react'; 
import './Navbar.css';
import { Link } from 'react-scroll';

function Navbar() {
  return (
    <nav className="navbar">
      <div className="navbar-logo">🛡️ ASM Platform</div>
      <ul className="navbar-links">
        <li><Link to="/">Accueil</Link></li>
        <li><Link to="apropos" smooth={true} duration={500} className="nav-link">
            À propos
        </Link></li>
        <li><Link to="fonctionnalites" smooth={true} duration={500} className="nav-link">
            Fonctionnalités
        </Link></li> 
        <li><Link to="contact" smooth={true} duration={500} className="nav-link">
            Contact
         </Link></li>
      </ul>
    </nav>
  );
}


export default Navbar;
