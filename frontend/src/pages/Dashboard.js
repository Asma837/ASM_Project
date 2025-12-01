import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import './Dashboard.css';
import {
  FaTachometerAlt, FaCubes, FaBug, FaChartBar, FaFileAlt,
  FaCog, FaUserCircle, FaUserShield, FaUserTie, FaShieldAlt,
  FaBell, FaHistory, FaChartLine
} from 'react-icons/fa';
import Card from '../components/Card';
import MenuItem from '../components/MenuItem';
import ProfilePage from '../components/ProfilePage';
import UsersTable from './UsersTable';
import TargetList from './TargetList';
import ScanList from './ScanList';
import Vulnerability from './Vulnerability';
import AlertesTable from './AlertesTable';
import ReportsPage from './ReportsPage'; 

const Dashboard = () => {
  const navigate = useNavigate();
  const [activePage, setActivePage] = useState('dashboard');
  const [userType, setUserType] = useState('');
  const [profileData, setProfileData] = useState(null);

  const [dashboardData, setDashboardData] = useState({
    targets: 0,
    vulnerabilities: 0,
    criticalVulns: 0,
    scanEvolution: '0%',
    alerts: 0,
    recentReports: []
  });

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) throw new Error('Session expirée, veuillez vous reconnecter');

        const response = await fetch("http://localhost:3001/users/me", {
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        });

        if (response.status === 401) {
          localStorage.removeItem("token");
          window.location.href = '/login';
          return;
        }

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Erreur de récupération des données');
        }

        const userData = await response.json();
        if (userData && typeof userData === 'object') {
          setProfileData({
            name: userData.name || '',
            email: userData.email || '',
            role: userData.role || '',
            oldPassword: '',
            newPassword: '',
            confirmPassword: ''
          });
          setUserType(userData.role || '');
        }

      } catch (error) {
        console.error('Erreur :', error.message);
        alert(error.message);
        localStorage.removeItem("token");
        window.location.href = '/login';
      }
    };

    fetchUserData();
  }, []);

  useEffect(() => {
    const fetchDashboardData = async () => {
      const token = localStorage.getItem("token");

      try {
        const [
          targetsRes,
          vulnsRes,
          scansRes,
          alertsRes,
          reportsRes
        ] = await Promise.all([
          fetch('http://localhost:3001/api/targets/count', { headers: { Authorization: `Bearer ${token}` } }),
          fetch('http://localhost:3001/api/vulnerabilities/count', { headers: { Authorization: `Bearer ${token}` } }),
          fetch('http://localhost:3001/api/scans/stats', { headers: { Authorization: `Bearer ${token}` } }),
          fetch('http://localhost:3001/api/alerts/active', { headers: { Authorization: `Bearer ${token}` } }),
          fetch('http://localhost:3001/api/reports/latest', { headers: { Authorization: `Bearer ${token}` } }),
        ]);

        const targets = await targetsRes.json();
        const vulns = await vulnsRes.json();
        const scans = await scansRes.json();
        const alerts = await alertsRes.json();
        const reports = await reportsRes.json();

        setDashboardData({
          targets: targets.total || 0,
          vulnerabilities: vulns.total || 0,
          criticalVulns: vulns.critical || 0,
          scanEvolution: scans.evolution || '0%',
          alerts: alerts.count || 0,
          recentReports: reports || []
        });
      } catch (err) {
        console.error("Erreur dashboard :", err);
      }
    };

    fetchDashboardData(); 

    const intervalId = setInterval(() => {
      fetchDashboardData(); //mise à jour toutes les 30 sec
    }, 30000);

    return () => clearInterval(intervalId); //nettoyage
  }, []);


  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setProfileData(prev => ({ ...prev, [name]: value }));
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");

    if (profileData.newPassword !== profileData.confirmPassword) {
      alert("Les mots de passe ne correspondent pas.");
      return;
    }

    if (!profileData.oldPassword || !profileData.newPassword) {
      alert("Veuillez remplir les champs de mot de passe.");
      return;
    }

    try {
      const response = await fetch("http://localhost:3001/users/me/secure", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(profileData)
      });

      if (!response.ok) throw new Error('Échec de la mise à jour du profil');

      const data = await response.json();

      setProfileData(prev => ({
        ...prev,
        name: data.user.name,
        email: data.user.email,
        role: data.user.role,
        oldPassword: '',
        newPassword: '',
        confirmPassword: ''
      }));
      setUserType(data.user.role || 'analyst');
      alert("Profil mis à jour avec succès.");

    } catch (error) {
      console.error("Erreur lors de la mise à jour :", error);
      alert(error.message || "Échec de la mise à jour.");
    }
  };

  const menuItems = useMemo(() => {
    const items = [
      { id: 'dashboard', icon: <FaTachometerAlt />, label: 'Tableau de bord' },
      { id: 'assets', icon: <FaCubes />, label: 'Actifs' },
      { id: 'vulnerabilities', icon: <FaBug />, label: 'Vulnérabilités' },
      { id: 'analytics', icon: <FaChartBar />, label: 'Scans' },
      { id: 'reports', icon: <FaFileAlt />, label: 'Rapports' },
      { id: 'alerts', icon: <FaBell />, label: 'Alertes' },
      { id: 'profile', icon: <FaUserCircle />, label: 'Profil' },
    ];

    if (userType === 'admin') {
      items.splice(1, 0, {
        id: 'users',
        icon: <FaUserShield />,
        label: 'Utilisateurs'
      });
    }

    return items;
  }, [userType]);

  if (!profileData) {
    return <div className="loading-screen">Chargement du profil...</div>;
  }

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div className="logo-container">
          {userType === 'admin' ? (
            <>
              <FaUserShield className="user-type-icon" />
              <h1 className="logo">Admin</h1>
            </>
          ) : (
            <>
              <FaUserTie className="user-type-icon" />
              <h1 className="logo">Analyst</h1>
            </>
          )}
        </div>

        <nav className="menu">
          <ul>
            {menuItems.map(item => (
              <MenuItem
                key={item.id}
                icon={item.icon}
                label={item.label}
                active={activePage === item.id}
                onClick={() => setActivePage(item.id)}
              />
            ))}
          </ul>
        </nav>
      </aside>

      <main className="main-content">
        {activePage === 'dashboard' && (
          <div className="card-grid">

            {/* Surface d'attaque */}
            <Card
              className="card surface attack-card"
              title={<div className="attack-title">Surface d'attaque</div>}
              description={
                <>
                  <div>Actifs surveillés</div>
                  <div className="view-all-container">
                    <button className="btn-view-all" onClick={() => setActivePage('assets')}>
                      Accéder aux actifs →
                    </button>
                  </div>
                </>
              }
              icon={
                <div className="network-pulse-container">
                  <div className="network-pulse-circle"></div>
                  <FaShieldAlt className="network-pulse-icon" />
                </div>
              }
              value={<div className="attack-value">{dashboardData.targets}</div>}
            />

            {/* Vulnérabilités */}
            <Card
              className="card vuln"
              title="Vulnérabilités"
              value={dashboardData.vulnerabilities}
              description={
                <>
                  <div className="vuln-desc">Dont {dashboardData.criticalVulns} critiques</div>
                  <div className="view-all-container">
                    <button className="btn-view-all" onClick={() => setActivePage('vulnerabilities')}>
                      En savoir plus →
                    </button>
                  </div>
                </>
              }
              icon={
                <div className="network-pulse-container">
                  <div className="network-pulse-circle"></div>
                  <FaBug className="network-pulse-icon" />
                </div>
              }
            />

            {/* Évolution des scans */}
            <Card
              className="card evolution"
              title="Évolution des scans"
              description={
                <>
                  <div className="evolution-value">
                    {dashboardData.scanEvolution > 0 ? `+${dashboardData.scanEvolution}` : `${dashboardData.scanEvolution}`}
                  </div>
                  <svg className="sparkline" viewBox="0 0 100 30" preserveAspectRatio="none">
                    <polyline fill="none" stroke="#00ffc8" strokeWidth="2" strokeLinecap="round"
                      points="0,25 20,15 40,18 60,9 80,13 100,5" />
                    <circle cx="20" cy="15" r="1.8" fill="#00ffc8" />
                    <circle cx="40" cy="18" r="1.8" fill="#00ffc8" />
                    <circle cx="60" cy="9" r="1.8" fill="#00ffc8" />
                    <circle cx="80" cy="13" r="1.8" fill="#00ffc8" />
                    <circle cx="100" cy="5" r="2.3" fill="#00ffc8" />
                  </svg>
                  <p className="evolution-subtext">Depuis le mois dernier</p>
                  <div className="view-all-container">
                    <button className="btn-view-all" onClick={() => setActivePage('analytics')}>
                      Voir les scans →
                    </button>
                  </div>
                </>
              }
              icon={
                <div className="network-pulse-container">
                  <div className="network-pulse-circle"></div>
                  <FaChartLine className="network-pulse-icon" />
                </div>
              }
            />

            {/* Rapports récents */}
            <Card
              className="card card-reports"
              title="Rapports récents"
              icon={
                <div className="network-pulse-container">
                  <div className="network-pulse-circle"></div>
                  <FaHistory className="network-pulse-icon" />
                </div>
              }
              vertical
              description={
                <>
                  <div className="report-items">
                    {dashboardData.recentReports.slice(0, 5).map((r, i) => (
                      <div key={i} className="report-entry clickable" onClick={() => navigate(`/scan/${r.id}`)}>
                        <span className="report-type">{r.type}</span>
                        <span className="report-date">{new Date(r.date).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                  <div className="view-all-container">
                    <button className="btn-view-all" onClick={() => setActivePage('reports')}>
                      Voir tous les rapports →
                    </button>
                  </div>
                </>
              }
            />

            {/* Alertes actives */}
            <Card
              className="card alertes"
              title="Alertes"
              value={dashboardData.alerts}
              description={
                <>
                  <div>Nécessitent attention</div>
                  <div className="view-all-container">
                    <button className="btn-view-all" onClick={() => setActivePage('alerts')}>
                      Voir les alertes →
                    </button>
                  </div>
                </>
              }
              icon={
                <div className="network-pulse-container">
                  <div className="network-pulse-circle"></div>
                  <FaBell className="network-pulse-icon" />
                </div>
              }
            />
          </div>

        )}

        {activePage === 'profile' && (
          <ProfilePage
            profileData={profileData}
            onChange={handleProfileChange}
            onSubmit={handleProfileSubmit}
          />
        )}

        {activePage === 'users' && userType === 'admin' && (
          <UsersTable />
        )}

        {activePage === 'assets' && (
          <div style={{ padding: '2rem' }}>
            <h2>{menuItems.find(item => item.id === 'assets')?.label}</h2>
            <TargetList />
          </div>
        )}

        {activePage === 'analytics' && (
          <div style={{ padding: '2rem' }}>
            <ScanList />
          </div>
        )}

        {activePage === 'vulnerabilities' && (
          <div style={{ padding: '2rem' }}>
            <Vulnerability />
          </div>
        )}

        {activePage === 'alerts' && (
          <div style={{ padding: '2rem' }}>
            <h2>Alertes</h2>
            <AlertesTable /> {/* ou autre composant que tu as pour afficher les alertes */}
          </div>
        )}

        {activePage === 'reports' && (
          <div style={{ padding: '2rem' }}>
            <h2>Rapports</h2>
            <ReportsPage /> {/* ou autre composant selon ta logique */}
          </div>
        )}

      </main>
    </div>
  );
};

export default Dashboard;
