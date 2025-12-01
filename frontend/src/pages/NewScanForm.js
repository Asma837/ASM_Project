import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import './NewScanForm.css';

function NewScanForm() {
  const [targets, setTargets] = useState([]);
  const [selectedTarget, setSelectedTarget] = useState('');
  const [scanType, setScanType] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token'); 
    axios.get('http://localhost:3001/api/targets', {
      headers: {
        Authorization: `Bearer ${token}`
      }
    })
    .then(res => setTargets(res.data))
    .catch(err => console.error(err));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:3001/api/scans', {
        target_id: selectedTarget,
        type: scanType,
      }, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      alert('Scan lancé avec succès !');
      navigate('/scan-list');
    } catch (error) {
      console.error("Erreur lors du lancement du scan :", error);
      alert("Erreur lors du lancement du scan.");
    }
  };

  return (
    <div className="scan-container">
      <h2>Lancer un nouveau scan</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="target">Cible :</label>
          <select
            id="target"
            value={selectedTarget}
            onChange={e => setSelectedTarget(e.target.value)}
            required
          >
            <option value="">-- Choisir une cible --</option>
            {targets.map(t => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="scanType">Type de scan :</label>
        <select
          id="scanType"
          value={scanType}
          onChange={e => setScanType(e.target.value)}
          required
        >
          <option value="">-- Choisir un type --</option>
          <option value="syn">SYN (rapide)</option>
          <option value="ping">Ping (ICMP)</option>
          <option value="tcp">Scan TCP</option>
          <option value="udp">Scan UDP</option>
          <option value="complet">Scan complet</option>
          <option value="ports">Scan de ports personnalisés</option>
          <option value="rapide">Scan rapide</option>
        </select>
        </div>

        <button className="scan-button" type="submit">Lancer le scan</button>
      </form>
    </div>
  );
}

export default NewScanForm;
