//TargetList.js
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { ToastContainer, toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { useNavigate } from 'react-router-dom';
import 'react-toastify/dist/ReactToastify.css';
import './TargetList.css';

const TargetList = () => {
  const [targets, setTargets] = useState([]);
  const [editTargetId, setEditTargetId] = useState(null);
  const [editedTarget, setEditedTarget] = useState({});
  const [interfaceName, setInterfaceName] = useState('');
  const [interfaces, setInterfaces] = useState([]);
  const [discoveredIps, setDiscoveredIps] = useState([]);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return {
      headers: { Authorization: `Bearer ${token}` }
    };
  };

  const fetchTargets = async () => {
    try {
      const res = await axios.get('http://localhost:3001/api/targets', getAuthHeaders());
      setTargets(res.data);
    } catch (err) {
      console.error('Erreur lors du chargement :', err);
      toast.error("Erreur lors du chargement des cibles !");
    }
  };

  const discoverTargets = async () => {
    if (!interfaceName) {
      toast.error("Veuillez sélectionner une interface réseau.");
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post('http://localhost:3001/api/discover', { interfaceName }, getAuthHeaders());
      setDiscoveredIps(res.data.discovered || []);
      toast.success("Scan de découverte terminé !");
    } catch (err) {
      console.error("Erreur de découverte :", err);
      toast.error("Erreur lors de la découverte des cibles !");
    } finally {
      setLoading(false);
    }
  };

  const fetchInterfaces = async () => {
    try {
      const res = await axios.get('http://localhost:3001/api/interfaces', getAuthHeaders());
      setInterfaces(res.data.interfaces);
      if (res.data.interfaces.length > 0) {
        setInterfaceName(res.data.interfaces[0]); // sélection par défaut
      }
    } catch (err) {
      console.error("Erreur récupération interfaces :", err);
      toast.error("Erreur lors de la récupération des interfaces !");
    }
  };

  const addDiscoveredTarget = async (ip) => {
    const alreadyExists = targets.some(t => t.ip_address === ip);
    if (alreadyExists) {
      toast.info(`La cible ${ip} existe déjà.`);
      return;
    }
    try {
      await axios.post('http://localhost:3001/api/targets', {
        name: `Cible ${ip}`,
        ip_address: ip,
        scan_type: 'syn',
        scan_frequency: 'quotidien'
      }, getAuthHeaders());

      toast.success(`Cible ${ip} ajoutée`);
      fetchTargets();
    } catch (err) {
      console.error(err);
      toast.error("Erreur lors de l'ajout !");
    }
  };

  const startEdit = (target) => {
    setEditTargetId(target.id);
    setEditedTarget({ ...target });
  };

  const handleEditChange = (field, value) => {
    setEditedTarget(prev => ({ ...prev, [field]: value }));
  };

  const saveEdit = async () => {
    try {
      await axios.put(`http://localhost:3001/api/targets/${editTargetId}`, editedTarget, getAuthHeaders());
      setEditTargetId(null);
      setEditedTarget({});
      fetchTargets();
      toast.success("Cible modifiée !");
    } catch (err) {
      console.error('Erreur modification :', err);
      toast.error("Erreur lors de la modification !");
    }
  };

  const handleAddTarget = () => {
    navigate('/add-target');
  };

  const handleRunScan = async (id, type) => {
    try {
      await axios.post(`http://localhost:3001/api/scan/${id}`, { type }, getAuthHeaders());
      toast.success("Scan lancé !");

      setTargets(prev =>
        prev.map(target =>
          target.id === id
            ? { ...target, last_scan_status: 'en cours' }
            : target
        )
      );

      // Forcer le rafraîchissement après 30 secondes
      setTimeout(() => {
        fetchTargets();
      }, 30000);

    } catch (err) {
      toast.error("Erreur de scan !");
      console.error(err);
    }
  };

  const handleDeleteTarget = async (id) => {
    try {
      const response = await axios.get(`http://localhost:3001/api/targets/${id}/alerts-count`, getAuthHeaders());
      const count = response.data.count;

      const result = await Swal.fire({
        icon: 'warning',
        title: 'Confirmation',
        html: `Cette cible possède <strong style="color: #ff5757">${count} alerte(s)</strong>.<br>Voulez-vous vraiment la supprimer ?`,
        showCancelButton: true,
        confirmButtonText: 'Oui, supprimer',
        cancelButtonText: 'Annuler',
        background: '#1e1e2f',
        color: '#fff',
        customClass: {
          popup: 'animated fadeIn',
          confirmButton: 'swal-confirm-btn',
          cancelButton: 'swal-cancel-btn'
        },
        buttonsStyling: false,
        allowOutsideClick: true,       // 🔓 Autorise clic en dehors
        allowEscapeKey: true,          // 🔓 Autorise touche ECHAP
      });

      if (result.isConfirmed) {
        await axios.delete(`http://localhost:3001/api/targets/${id}`, getAuthHeaders());
        toast.success('Cible supprimée avec succès !');
        fetchTargets(); // ✅ recharge la liste

        // ✅ Ferme proprement le popup (normalement automatique, mais au cas où)
        Swal.close();
      }

    } catch (err) {
      console.error('Erreur suppression :', err);

      Swal.fire({
        icon: 'error',
        title: 'Erreur',
        text: "Impossible de supprimer la cible.",
        background: '#1e1e2f',
        color: '#fff',
        customClass: {
          popup: 'animated fadeIn'
        }
      });
    }
  };

  const handleViewResults = async (targetId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://localhost:3001/api/scans/last/${targetId}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const scan = response.data;
      if (scan && scan.id) {
        navigate(`/scan-results/${scan.id}`);
      } else {
        toast.error("Aucun scan disponible pour cette cible.");
      }
    } catch (err) {
      toast.error("Erreur lors de la récupération du scan.");
      console.error(err);
    }
  };


  useEffect(() => {
    fetchTargets();
    fetchInterfaces(); // Charger les interfaces au démarrage
  }, []);

  return (
    <div className="target-list-container">
      <ToastContainer />

      <div className="discover-section">
        <h3>Découverte des cibles</h3>
        <select
          value={interfaceName}
          onChange={e => setInterfaceName(e.target.value)}
          className="interface-select"
        >
          {interfaces.map((iface, idx) => (
            <option key={idx} value={iface}>{iface}</option>
          ))}
        </select>
        <br />
        <button
          className="discover-btn"
          onClick={discoverTargets}
          disabled={loading}
        >
          {loading ? (
            <>
              <span className="loader"></span> Scan en cours...
            </>
          ) : (
            "Découvrir les cibles"
          )}
        </button>
      </div>

      {discoveredIps.length > 0 && (
        <div className="discovered-list">
          <h3>Adresses IP découvertes :</h3>
          <ul>
            {discoveredIps.map((ipObj, idx) => (
              <li key={idx}>
                {ipObj.ip} ({ipObj.mac})
                <button className="add-btn" onClick={() => addDiscoveredTarget(ipObj.ip)}>
                  + Ajouter
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="target-list-header">
        <h2>Liste des cibles</h2>
        <button className="add-target-btn" onClick={handleAddTarget}>
          + Ajouter une cible
        </button>
      </div>

      <table className="targets-table">
        <thead>
          <tr>
            <th>Nom</th>
            <th>IP/URL</th>
            <th>Type</th>
            <th>Fréquence</th>
            <th>Statut</th>
            <th>Scan</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {targets.map(target => (
            <tr key={target.id}>
              <td>
                {editTargetId === target.id ? (
                  <input className="table-input" value={editedTarget.name} onChange={e => handleEditChange('name', e.target.value)} />
                ) : target.name}
              </td>
              <td>
                {editTargetId === target.id ? (
                  <input className="table-input" value={editedTarget.ip_address} onChange={e => handleEditChange('ip_address', e.target.value)} />
                ) : target.ip_address}
              </td>
              <td>
                {editTargetId === target.id ? (
                  <select className="table-input" value={editedTarget.scan_type} onChange={e => handleEditChange('scan_type', e.target.value)}>
                    <option value="syn">SYN (rapide)</option>
                    <option value="ping">Ping (ICMP)</option>
                    <option value="tcp">TCP (complet)</option>
                    <option value="udp">UDP</option>
                    <option value="complet">Complet (OS & Services)</option>
                    <option value="rapide">Rapide (-F)</option>
                  </select>
                ) : target.scan_type}
              </td>
              <td>
                {editTargetId === target.id ? (
                  <select className="table-input" value={editedTarget.scan_frequency} onChange={e => handleEditChange('scan_frequency', e.target.value)}>
                    <option value="quotidien">Quotidien</option>
                    <option value="hebdomadaire">Hebdomadaire</option>
                    <option value="mensuel">Mensuel</option>
                    <option value="manuelle">Manuelle</option>
                  </select>
                ) : target.scan_frequency}
              </td>
              <td>
                {target.last_scan_status === 'terminé' ? (
                  <span style={{ color: 'green' }}>🟢 Terminé</span>
                ) : target.last_scan_status === 'en cours' ? (
                  <span style={{ color: 'orange' }}>🟠 En cours</span>
                ) : target.last_scan_status === 'échec' ? (
                  <span style={{ color: 'red' }}>🔴 Échec</span>
                ) : (
                  <span>—</span>
                )}
              </td>
              <td className="scan-actions">
                <button className="scan-btn" onClick={() => handleRunScan(target.id, target.scan_type)}>
                  Lancer
                </button>
                {/* 
                <button className="results-btn" onClick={() => handleViewResults(target.id)}>
                  Résultats
                </button> 
                */}
              </td>
              <td className="action-btns">
                {editTargetId === target.id ? (
                  <>
                    <button className="save-btn" onClick={saveEdit}>Enregistrer</button>
                    <button className="cancel-btn" onClick={() => setEditTargetId(null)}>Annuler</button>
                  </>
                ) : (
                  <>
                    <button className="edit-btn" onClick={() => startEdit(target)}>Modifier</button>
                    <button className="delete-btn" onClick={() => handleDeleteTarget(target.id)}>Supprimer</button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default TargetList;
