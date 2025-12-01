import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './ScheduleScanForm.css';

function ScheduleScanForm({ onPlanSuccess }) {
  const [targets, setTargets] = useState([]);
  const [selectedTarget, setSelectedTarget] = useState('');
  const [type, setType] = useState('');
  const [scheduledFor, setScheduledFor] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const scanTypes = ['tcp', 'udp', 'complet', 'ports', 'rapide', 'syn', 'ping'];

  useEffect(() => {
    const fetchTargets = async () => {
      try {
        const res = await axios.get('http://localhost:3001/api/targets', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        setTargets(res.data);
      } catch (err) {
        console.error('Erreur lors du chargement des cibles', err);
        setMessage("❌ Impossible de charger les cibles.");
      }
    };

    fetchTargets();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedTarget || !type || !scheduledFor) {
      setMessage('⚠️ Tous les champs sont requis.');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      // ✅ Conversion en UTC pour compatibilité avec la base de données
      const scheduledUTC = new Date(scheduledFor).toISOString();

      await axios.post("http://localhost:3001/api/scans", {
        target_id: selectedTarget,
        type,
        scheduled_for: scheduledUTC,
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });

      setMessage('✅ Scan planifié avec succès.');
      setSelectedTarget('');
      setType('');
      setScheduledFor('');

      if (onPlanSuccess) onPlanSuccess();

    } catch (error) {
      console.error(error);
      if (error.response?.data?.error) {
        setMessage(`❌ ${error.response.data.error}`);
      } else {
        setMessage('❌ Erreur lors de la planification du scan.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-container">
      <h2>Planifier un Scan</h2>
      <form onSubmit={handleSubmit}>
        <div>
          <label>Cible :</label>
          <select value={selectedTarget} onChange={(e) => setSelectedTarget(e.target.value)}>
            <option value="">-- Choisir une cible --</option>
            {targets.map((target) => (
              <option key={target.id} value={target.id}>
                {target.name} ({target.ip_address})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label>Type de scan :</label>
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">-- Choisir un type --</option>
            {scanTypes.map((scanType) => (
              <option key={scanType} value={scanType}>{scanType}</option>
            ))}
          </select>
        </div>

        <div>
          <label>Date et heure :</label>
          <input
            type="datetime-local"
            value={scheduledFor}
            onChange={(e) => setScheduledFor(e.target.value)}
          />
        </div>

        <button type="submit" disabled={loading}>
          {loading ? 'Planification en cours...' : 'Planifier le Scan'}
        </button>
      </form>

      {message && <p>{message}</p>}
    </div>
  );
}

export default ScheduleScanForm;
