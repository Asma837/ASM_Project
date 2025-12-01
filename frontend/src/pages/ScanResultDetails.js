//ScanResultDetails.js
import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import './ScanResultDetails.css';

const ScanResultDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const outputRef = useRef(null);

  useEffect(() => {
    const fetchResult = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get(`http://localhost:3001/api/scan-results/${id}`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        setResult(response.data);
        console.log("Résultat complet :", response.data);
      } catch (err) {
        console.error(err);
        setError("Erreur lors du chargement du résultat.");
      }
    };
    fetchResult();
  }, [id]);

  // Fonction pour extraire la chaîne brute du résultat
  const getOutputText = () => {
    if (!result?.result?.output) return '';
    if (typeof result.result.output === 'string') {
      return result.result.output;
    }
    if (typeof result.result.output === 'object' && typeof result.result.output.output === 'string') {
      return result.result.output.output;
    }
    return '';
  };

  const outputText = getOutputText();
  const isOutputNonEmpty = outputText.trim() !== '';

  const handleExportTxt = () => {
    if (!isOutputNonEmpty) return;
    const blob = new Blob([outputText], { type: "text/plain;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "scan-result.txt";
    link.click();
  };

  const handleExportJson = () => {
    if (!isOutputNonEmpty) return;
    const jsonData = JSON.stringify({ result: outputText }, null, 2);
    const blob = new Blob([jsonData], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "scan-result.json";
    link.click();
  };

  const handleCopyClick = () => {
    if (isOutputNonEmpty) {
      navigator.clipboard.writeText(outputText)
        .then(() => {
          alert('Résultat copié dans le presse-papiers.');
        })
        .catch(err => {
          console.error('Erreur lors de la copie :', err);
          alert("Impossible de copier le texte.");
        });
    } else {
      alert("Aucun résultat à copier.");
    }
  };

  if (error) return <div className="error-message">{error}</div>;
  if (!result) return <div className="loading">Chargement...</div>;

  const formattedDate = result.timestamp ? new Date(result.timestamp).toLocaleString('fr-FR') : 'Date invalide';

  return (
    <div className="scan-details-card">
      <h2>Détails du scan ID {id}</h2>
      <p><strong>Cible :</strong> {result.target_name || 'Non disponible'}</p>
      <p><strong>IP :</strong> {result.ip || 'Non disponible'}</p>
      <p>
        <strong>Statut :</strong>{' '}
        <span className={result.status === 'succès' ? 'status-success' : 'status-failure'}>
          {result.status}
        </span>
      </p>
      <p><strong>Date :</strong> {formattedDate}</p>

      <div className="scan-output">
        <div className="scan-output-header">
          <strong>Résultat brut :</strong>
          <button className="copy-button" onClick={handleCopyClick} disabled={!isOutputNonEmpty}>
            Copier
          </button>
          <button className="export-button" onClick={handleExportTxt} disabled={!isOutputNonEmpty}>
            Exporter TXT
          </button>
          <button className="export-button" onClick={handleExportJson} disabled={!isOutputNonEmpty}>
            Exporter JSON
          </button>
        </div>
        <pre className="raw-result" ref={outputRef}>
          {outputText || 'Aucun résultat.'}
        </pre>
      </div>

      <button className="back-button" onClick={() => navigate(-1)}>← Retour</button>
    </div>
  );
};

export default ScanResultDetails;
