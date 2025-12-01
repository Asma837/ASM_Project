import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './ReportsPage.css';

const ReportsPage = () => {
  const [reports, setReports] = useState([]);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchReports = async () => {
      const token = localStorage.getItem('token');
      try {
        const response = await fetch('http://localhost:3001/api/reports', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        if (!response.ok) throw new Error('Erreur de récupération des rapports');
        const data = await response.json();
        setReports(data);
      } catch (err) {
        console.error('Erreur de chargement des rapports:', err);
        setError('Impossible de charger les rapports.');
      }
    };

    fetchReports();
  }, []);

  const handleView = (id) => {
    navigate(`/scan/${id}`);
  };

  const handleDownloadDailyReport = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3001/api/reports/daily/pdf', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!response.ok) {
        alert('Erreur lors du téléchargement du rapport journalier.');
        return;
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'rapport_journalier.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Erreur réseau :', error);
      alert('Erreur réseau lors du téléchargement.');
    }
  };

  return (
    <div className="vuln-container">
      <div className="reports-header">
        <h2>Liste complète des rapports</h2>
        <button className="daily-report-btn" onClick={handleDownloadDailyReport}>
          📄 Rapport journalier
        </button>
      </div>

      {error && <p className="error">{error}</p>}
      
      <table className="vuln-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Type</th>
            <th>Cible</th>
            <th>Date</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {reports.length === 0 ? (
            <tr>
              <td colSpan="5" style={{ textAlign: 'center', padding: '1rem' }}>
                Aucun rapport disponible.
              </td>
            </tr>
          ) : (
            reports.map((report, index) => (
              <tr key={index}>
                <td>{report.id}</td>
                <td>{report.type}</td>
                <td>{report.ip_address}</td>
                <td>{new Date(report.date).toLocaleString()}</td>
                <td>
                  <button
                    className="view-btn"
                    onClick={() => handleView(report.id)}
                  >
                    Voir
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default ReportsPage;
