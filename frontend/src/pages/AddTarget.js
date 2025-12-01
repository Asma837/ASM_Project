import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import './AddTarget.css';

const AddTarget = ({ onTargetAdded }) => {
  const [form, setForm] = useState({
    name: '',
    ip_address: '',
    scan_type: '',
    scan_frequency: ''
  });

  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const validateIpOrUrl = (value) => {
    const ipRegex = /^(25[0-5]|2[0-4]\d|1\d\d|\d\d?)\.(25[0-5]|2[0-4]\d|1\d\d|\d\d?)\.(25[0-5]|2[0-4]\d|1\d\d|\d\d?)\.(25[0-5]|2[0-4]\d|1\d\d|\d\d?)$/;
    const urlRegex = /^(https?:\/\/)?([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})(:[0-9]+)?(\/\S*)?$/;
    return ipRegex.test(value) || urlRegex.test(value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateIpOrUrl(form.ip_address)) {
      setErrorMessage("Adresse IP ou URL invalide.");
      setSuccessMessage('');
      return;
    }

    try {
      const token = localStorage.getItem('token'); // Le JWT doit être stocké ici après connexion

      const response = await axios.post(
        'http://localhost:3001/api/targets',
        form,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setSuccessMessage('✅ Cible ajoutée avec succès !');
      setErrorMessage('');
      setForm({ name: '', ip_address: '', scan_type: '', scan_frequency: '' });

      if (onTargetAdded) onTargetAdded();

      setTimeout(() => {
        setSuccessMessage('');
        navigate('/targets');
      }, 1500);
    } catch (err) {
      console.error(err);
      setErrorMessage("❌ Erreur lors de l’ajout de la cible.");
      setSuccessMessage('');
    }
  };

  return (
    <div className="add-target-container">
      <form className="add-target-form" onSubmit={handleSubmit}>
        <div className="back-link">
          <Link to="/target-list">← Retour</Link>
        </div>

        <h2 className="form-title">Ajouter une cible</h2>

        <input
          type="text"
          name="name"
          value={form.name}
          placeholder="Nom de la cible"
          onChange={handleChange}
          required
        />

        <input
          type="text"
          name="ip_address"
          value={form.ip_address}
          placeholder="Adresse IP ou URL"
          onChange={handleChange}
          required
        />

        <select
          name="scan_type"
          value={form.scan_type}
          onChange={handleChange}
          required
        >
          <option value="">-- Choisir un type --</option>
          <option value="tcp">Scan TCP</option>
          <option value="udp">Scan UDP</option>
          <option value="complet">Scan complet</option>
          <option value="ports">Scan de ports personnalisés</option>
          <option value="rapide">Scan rapide</option>
        </select>

        <select
          name="scan_frequency"
          value={form.scan_frequency}
          onChange={handleChange}
          required
        >
          <option value="">Fréquence</option>
          <option value="once">Une fois</option>
          <option value="daily">Quotidien</option>
          <option value="weekly">Hebdomadaire</option>
          <option value="monthly">Mensuel</option>
        </select>

        <button type="submit" className="bouton">Ajouter</button>

        {successMessage && <div className="success-message">{successMessage}</div>}
        {errorMessage && <div className="error-message">{errorMessage}</div>}
      </form>
    </div>
  );
};

export default AddTarget;
