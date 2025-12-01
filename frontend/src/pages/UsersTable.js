import React, { useEffect, useState } from 'react';
import axios from 'axios';
import AddUserModal from '../components/AddUserModal'; // Assurez-vous que ce composant existe
import './UsersTable.css';

function UsersTable() {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const [editingUserId, setEditingUserId] = useState(null);
  const [editFormData, setEditFormData] = useState({ name: '', email: '', role: '' });
  const [showAddModal, setShowAddModal] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:3001/users', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      setUsers(response.data);
    } catch (err) {
      console.error('Erreur de récupération des utilisateurs', err);
      setError('Impossible de récupérer les utilisateurs. Vérifiez les droits.');
    }
  };

  const toggleDropdown = (userId) => {
    setOpenDropdownId(openDropdownId === userId ? null : userId);
  };

  const handleEdit = (userId) => {
    const user = users.find(u => u.id === userId);
    setEditFormData({ name: user.name, email: user.email, role: user.role });
    setEditingUserId(userId);
    setOpenDropdownId(null); // Ferme le menu
  };

  const handleDelete = async (userId) => {
    const confirmed = window.confirm("Êtes-vous sûr de vouloir supprimer cet utilisateur ?");
    if (!confirmed) return; 

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:3001/users/${userId}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      setUsers(users.filter(user => user.id !== userId));
      alert('Utilisateur supprimé avec succès');
    } catch (err) {
      console.error('Erreur suppression utilisateur', err);
      alert('Échec de suppression');
    }
  };


  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:3001/users/${editingUserId}`, editFormData, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      await fetchUsers();
      setEditingUserId(null);
      alert('Utilisateur modifié');
    } catch (err) {
      console.error('Erreur modification utilisateur', err);
      alert('Échec de la modification');
    }
  };

  const handleCancelEdit = () => {
    setEditingUserId(null);
  };

  const handleUserAdded = (newUser) => {
    setUsers(prevUsers => [...prevUsers, newUser]);
    setShowAddModal(false);
  };

  return (
    <div className="table-container">
      <div className="header-container">
        <h2>Gestion des utilisateurs</h2>
        <div className="header-buttons">
          <button className="btn-add" onClick={() => setShowAddModal(true)}>Ajouter un utilisateur</button>
        </div>
      </div>

      {error && <p className="error-message">{error}</p>}

      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Nom</th>
            <th>Email</th>
            <th>Rôle</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.map(user => (
            editingUserId === user.id ? (
              <tr key={user.id}>
                <td>{user.id}</td>
                <td><input name="name" value={editFormData.name} onChange={handleEditChange} /></td>
                <td><input name="email" value={editFormData.email} onChange={handleEditChange} /></td>
                <td>
                  <select name="role" value={editFormData.role} onChange={handleEditChange}>
                    <option value="admin">admin</option>
                    <option value="analyst">analyst</option>
                  </select>
                </td>
                <td>
                  <button onClick={handleEditSubmit}>💾</button>
                  <button onClick={handleCancelEdit}>❌</button>
                </td>
              </tr>
            ) : (
              <tr key={user.id}>
                <td>{user.id}</td>
                <td>{user.name}</td>
                <td>{user.email}</td>
                <td>{user.role}</td>
                <td className="actions-cell">
                  <button className="btn-edit" onClick={() => handleEdit(user.id)}>Modifier</button>
                  <button className="btn-delete" onClick={() => handleDelete(user.id)}>Supprimer</button>
                </td>
              </tr>
            )
          ))}
        </tbody>
      </table>

      {showAddModal && (
        <AddUserModal
          onClose={() => setShowAddModal(false)}
          onUserAdded={handleUserAdded}
        />
      )}
    </div>
  );
}

export default UsersTable;
