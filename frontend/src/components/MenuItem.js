// MenuItem.js
import React from 'react';
import './MenuItem.css';

const MenuItem = ({ icon, label, active, onClick }) => {
  return (
    <li className={`menu-item ${active ? 'active' : ''}`} onClick={onClick}>
      <span className="icon">{icon}</span>
      <span className="label">{label}</span>
    </li>
  );
};

export default MenuItem;
