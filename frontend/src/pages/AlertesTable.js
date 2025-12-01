import React, { useEffect, useState } from 'react';
import './AlertesTable.css';

const AlertesTable = () => {
  const [alertes, setAlertes] = useState([]);

  useEffect(() => {
    const fetchAlertes = async () => {
      const token = localStorage.getItem('token');
      try {
        const response = await fetch('http://localhost:3001/api/alerts/active', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        const data = await response.json();
        setAlertes(data.alerts);
      } catch (error) {
        console.error("Erreur lors du chargement des alertes :", error);
      }
    };

    fetchAlertes();
  }, []);

  return (
    <div className="alertes-container">
      <h2>Liste des alertes détectées</h2>
      <table className="alertes-table">
        <thead>
          <tr>
            <th>Type</th>
            <th>Description</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          {alertes.length === 0 ? (
            <tr>
              <td colSpan="3" className="alertes-empty">Aucune alerte active.</td>
            </tr>
          ) : (
            alertes.map((alerte, index) => (
              <tr key={index}>
                <td>{alerte.type}</td>
                <td>{alerte.message}</td>
                <td>{new Date(alerte.created_at).toLocaleString()}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default AlertesTable;
