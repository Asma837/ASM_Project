//src/components/Card.js
import React from 'react'; 

const Card = ({ title, value, description, icon, vertical = false }) => (
  <div className={`card ${vertical ? 'vertical' : ''}`}>
    <div className="card-content">
      <div className="card-header">
        {icon && <span className="card-icon">{icon}</span>}
        <h3 className="card-title">{title}</h3>
      </div>
      {value && 
        <div className="card-value">{value}</div>}
          {description && <div className="card-description">
            {description}
        </div>}
    </div>
  </div>
);

export default Card;
