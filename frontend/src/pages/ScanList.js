import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './ScanList.css';
import ScheduleScanForm from './ScheduleScanForm';

const ScanList = () => {
  const [scans, setScans] = useState([]);
  const [plannedScans, setPlannedScans] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const fetchScans = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:3001/api/scans', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setScans(response.data);
    } catch (err) {
      console.error(err);
      setError("Impossible de récupérer les scans");
    }
  };

  const fetchPlannedScans = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get('http://localhost:3001/api/scans/scheduled', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPlannedScans(res.data);
    } catch (err) {
      console.error("Erreur récupération des scans planifiés :", err);
    }
  };

  useEffect(() => {
    fetchScans();
    fetchPlannedScans();

    // ✅ Mise à jour automatique toutes les 30 secondes
    const interval = setInterval(() => {
      fetchScans();
      fetchPlannedScans();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const handleDelete = async (scanId) => {
    if (!window.confirm("Voulez-vous vraiment supprimer ce scan ?")) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`http://localhost:3001/api/scans/${scanId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setScans(scans.filter(scan => scan.id !== scanId));
      setPlannedScans(plannedScans.filter(scan => scan.id !== scanId));
    } catch (err) {
      console.error("Erreur suppression :", err);
      alert("Erreur lors de la suppression.");
    }
  };

  const handleDetails = (scanId) => {
    navigate(`/scan/${scanId}`);
  };

  const goToNewScan = () => {
    navigate('/new-scan');
  };

  return (
    <div className="scan-list">
      <h2>Liste des scans</h2>

      <button className="add-scan-btn" onClick={goToNewScan}>
        Lancer un nouveau scan
      </button>

      <button className="plan-scan-btn" onClick={() => setShowForm(!showForm)}>
        {showForm ? 'Fermer la planification' : 'Planifier un scan'}
      </button>

      {showForm && (
        <div className="schedule-form">
          <ScheduleScanForm
            onPlanSuccess={() => {
              fetchPlannedScans(); // ✅ met à jour les planifiés
              fetchScans();         // ✅ met à jour la liste globale
            }}
          />
        </div>
      )}

      {error && <p className="error">{error}</p>}

      <table className="scan-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Cible</th>
            <th>Statut</th>
            <th>Date</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {scans.map(scan => (
            <tr key={scan.id}>
              <td>{scan.id}</td>
              <td>{scan.target?.name || scan.target || 'Inconnu'}</td>
              <td>{scan.status}</td>
              <td>{scan.start_time ? new Date(scan.start_time).toLocaleString() : 'Date inconnue'}</td>
              <td>
                <button onClick={() => handleDetails(scan.id)} className="details">Détails</button>
                <button onClick={() => handleDelete(scan.id)} className="delete-btn">Supprimer</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ marginTop: '40px' }}></div>
      <h3> Scans planifiés</h3>
      <table className="scan-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Cible</th>
            <th>Type</th>
            <th>Date prévue</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {plannedScans.map(scan => (
            <tr key={scan.id}>
              <td>{scan.id}</td>
              <td>{scan.target_name}</td>
              <td>{scan.type}</td>
              <td>
                {scan.scheduled_for
                  ? new Date(scan.scheduled_for).toLocaleString('fr-FR', {
                      timeZone: 'Africa/Tunis',
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })
                  : 'Non précisée'}
              </td>
              <td>
                <button onClick={() => handleDelete(scan.id)} className="delete-btn">Annuler</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {plannedScans.length === 0 && (
        <p style={{ marginTop: '10px', color: '#bbb', textAlign: 'center' }}>
          Aucun scan planifié pour le moment.
        </p>
      )}
    </div>
  );
};

export default ScanList;
