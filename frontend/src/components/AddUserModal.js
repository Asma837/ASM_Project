import React, { useState } from 'react';
import './AddUserModal.css';

function AddUserModal({ onClose, onUserAdded }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('user');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');

    try {
      const response = await fetch('http://localhost:3001/addUser', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name, email, role, password }),
      });

      if (response.ok) {
        const newUser = await response.json();
        onUserAdded(newUser);
        onClose();
      } else {
        const errorData = await response.json();
        console.error('Erreur lors de l\'ajout:', errorData);
        setError('Erreur lors de l\'ajout de l\'utilisateur.');
      }
    } catch (err) {
      console.error('Erreur serveur', err);
      setError('Erreur serveur. Veuillez réessayer plus tard.');
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h3>Ajouter un utilisateur</h3>

        {error && <p className="error-message">{error}</p>}

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Nom"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="user">analyste</option>
            <option value="admin">admin</option>
          </select>
          <div className="modal-buttons">
            <button type="submit">Ajouter</button>
            <button type="button" onClick={onClose} className="cancel-btn">Annuler</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddUserModal;
