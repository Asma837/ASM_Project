import React from "react";
import './ProfilePage.css';

function ProfilePage({ profileData, onChange, onSubmit }) {
  if (!profileData) {
    return <div>Chargement du profil...</div>;
  }

  const {
    name = '',
    email = '',
    oldPassword = '',
    newPassword = '',
    confirmPassword = ''
  } = profileData;

  return (
    <div className="profile-container">
      <h2>Mon Profil</h2>
      <form onSubmit={onSubmit}>
        <div className="form-group">
          <label>Nom</label>
          <input
            type="text"
            name="name"
            value={name}
            onChange={onChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Email</label>
          <input
            type="email"
            name="email"
            value={email}
            onChange={onChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Ancien mot de passe</label>
          <input
            type="password"
            name="oldPassword"
            value={oldPassword}
            onChange={onChange}
          />
          <span className="password-hint">Requis uniquement pour changer le mot de passe</span>
        </div>

        <div className="form-group">
          <label>Nouveau mot de passe</label>
          <input
            type="password"
            name="newPassword"
            value={newPassword}
            onChange={onChange}
          />
          <span className="password-hint">Laissez vide pour ne pas modifier</span>
        </div>

        <div className="form-group">
          <label>Confirmation du nouveau mot de passe</label>
          <input
            type="password"
            name="confirmPassword"
            value={confirmPassword}
            onChange={onChange}
          />
          <span className="password-hint">Doit correspondre au nouveau mot de passe</span>
        </div>

        <button type="submit" className="save-button">
          Enregistrer les modifications
        </button>
      </form>
    </div>
  );
}

export default ProfilePage;
