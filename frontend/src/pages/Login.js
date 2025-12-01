import React, { useState } from 'react';
import './Login.css';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const response = await fetch('http://localhost:3001/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        // Sauvegarde du token dans localStorage
        localStorage.setItem('token', data.token);
        // Rediriger vers le profil ou le dashboard
        window.location.href = '/dashboard';
      } else {
        setError(data.message || 'Erreur lors de la connexion');
      }
    } catch (err) {
      setError('Erreur serveur. Veuillez réessayer plus tard.');
    }
  };

  return (
    <div className="login-container">
      <h2>Se connecter</h2>
      <form onSubmit={handleSubmit}>
        <input
          type="email"
          placeholder="Email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <br />
        <input
          type="password"
          placeholder="Mot de passe"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <div className="options">
          <label className="checkbox">
            <input type="checkbox" />
            Se souvenir de moi
          </label>
          <a href="/forgot-password" className="forgot">Mot de passe oublié ?</a>
        </div>

        {error && <p className="error">{error}</p>}

        <button type="submit" className="login-button">
          Se connecter
        </button>
      </form>
    </div>
  );
}

export default Login;
