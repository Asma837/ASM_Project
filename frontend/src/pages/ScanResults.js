//ScanResults.js
import React, { useEffect, useState } from "react";
import axios from "axios";
import "./ScanResults.css";
import { useNavigate } from 'react-router-dom';


const ScanResults = () => {
  const [scanResults, setScanResults] = useState([]);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  useEffect(() => {
    const fetchScanResults = async () => {
      try {
        const response = await axios.get("http://localhost:3001/api/scan-results");
        setScanResults(response.data || []);
      } catch (err) {
        console.error("Erreur lors du chargement des résultats :", err);
        setError("Impossible de récupérer les résultats.");
      }
    };

    fetchScanResults();
  }, []);

  return (
    <div className="scan-results-container">
      <div className="scan-results-header">
        <h2 className="scan-results-title">Résultats des Scans</h2>
      </div>

      {error && <p className="error-message">{error}</p>}

      <table className="scan-results-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Cible</th>
            <th>IP</th>
            <th>Statut</th>
            <th>Heure</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {scanResults.length === 0 ? (
            <tr>
              <td colSpan="6" className="empty-row">
                Aucun résultat disponible.
              </td>
            </tr>
          ) : (
            scanResults.map((result) => (
              <tr key={result.id}>
                <td>{result.id}</td>
                <td>{result.target_name || "—"}</td>
                <td>{result.ip || "—"}</td>
                <td>
                  <span className={`status-badge ${getStatusClass(result.status)}`}>
                    {result.status}
                  </span>
                </td>
                <td>{formatDate(result.timestamp)}</td>
                <td>
                  <div className="action-btns">
                    <button className="action-btn" onClick={() => navigate(`/scan-results/${result.id}`)}>Détails</button>
                    <button className="action-btn">Exporter</button>
                    <button className="cancel-btn">Supprimer</button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

const getStatusClass = (status) => {
  switch ((status || "").toLowerCase()) {
    case "succès":
    case "success":
      return "status-success";
    case "échec":
    case "failed":
      return "status-error";
    case "en attente":
    case "pending":
      return "status-pending";
    default:
      return "";
  }
};

const formatDate = (dateString) => {
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "Date invalide";
  return date.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
};

export default ScanResults;
