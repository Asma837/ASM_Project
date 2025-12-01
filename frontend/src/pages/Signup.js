import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Signup.css';

function Signup() {
  const [step, setStep] = useState(1); // Étape 1 = inscription, Étape 2 = vérification
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const navigate = useNavigate();

  // Étape 1 : inscription
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    const userData = {
      name,
      email,
      password
    };

    try {
      const response = await fetch('http://localhost:3001/addUser', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccessMessage(data.message);
        setError('');
        setStep(2); // passer à l'étape de vérification
      } else {
        setError(data.error || 'Erreur lors de la création de l’utilisateur.');
        setSuccessMessage('');
      }
    } catch (err) {
      setError('Erreur de connexion au serveur.');
      setSuccessMessage('');
    }
  };

  // Étape 2 : vérification du code
  const handleVerifyCode = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch('http://localhost:3001/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code: verificationCode }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccessMessage(data.message);
        setError('');
        setTimeout(() => navigate('/login'), 2000); // Redirige vers login après vérification
      } else {
        setError(data.error || 'Code incorrect.');
        setSuccessMessage('');
      }
    } catch (err) {
      setError('Erreur lors de la vérification du code.');
      setSuccessMessage('');
    }
  };

  return (
    <div className="signup-container">
      <h2>{step === 1 ? 'Créer un compte' : 'Vérification du compte'}</h2>

      {step === 1 && (
        <form onSubmit={handleSubmit}>
          <label>Nom</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} required />

          <label>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

          <label>Mot de passe</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />

          <label>Confirmer le mot de passe</label>
          <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />

          <button type="submit" className="signup-button">Créer le compte</button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleVerifyCode}>
          <p>Un code a été envoyé à <strong>{email}</strong>.</p>
          <label>Code de vérification</label>
          <input type="text" value={verificationCode} onChange={(e) => setVerificationCode(e.target.value)} required />

          <button type="submit" className="signup-button">Vérifier</button>
        </form>
      )}

      {error && <div className="error-message">{error}</div>}
      {successMessage && <div className="success-message">{successMessage}</div>}
    </div>
  );
}

export default Signup;
