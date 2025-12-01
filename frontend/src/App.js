// src/App.js
import React from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ParticlesBackground from './components/ParticlesBackground';

import Signup from './pages/Signup';
import Login from './pages/Login';
import UsersTable from './pages/UsersTable';
import Dashboard from "./pages/Dashboard";
import ResetPassword from './pages/ResetPassword';
import ForgotPassword from './pages/ForgotPassword';
import AddTarget from './pages/AddTarget';   
import TargetList from './pages/TargetList';
import ScanResults from './pages/ScanResults';
import ScanResultDetails from './pages/ScanResultDetails';
import ScanDetails from './pages/ScanDetails';
import NewScanForm from './pages/NewScanForm';
import ScanList from './pages/ScanList';
import Vulnerability from './pages/Vulnerability';

import './App.css';

function Home() {
  const navigate = useNavigate();

  return (
    <main className="welcome-section">
      <div className="text-box" id="accueil">
        <h1 className="title">Bienvenue sur la plateforme ASM</h1>
        <p className="subtitle">
          Analyse approfondie. Détection intelligente. Protection continue de votre surface d’attaque.
        </p>
        <div className="button-group">
          <button className="btn btn-primary" onClick={() => navigate('/signup')}>S'inscrire</button>
          <button className="btn btn-secondary" onClick={() => navigate('/login')}>Se connecter</button>
        </div>
      </div>
      <br />

      {/* Section À propos */}
      <section id="apropos" className="section">
        <h2>À propos</h2>
        <p>
          Ce projet d’Attack Surface Management a été conçu pour répondre aux besoins des entreprises en matière de surveillance proactive de leur exposition sur Internet.
          Grâce à une approche automatisée, la plateforme permet d’identifier rapidement les actifs vulnérables, d’anticiper les menaces, et de renforcer la sécurité réseau en continu.
          Développée dans le cadre d’un projet académique de fin d’études en cybersécurité, cette solution offre un aperçu professionnel des outils de gestion d’exposition et de réponse aux incidents.
        </p>
      </section>

      {/* Section Fonctionnalités */}
      <section id="fonctionnalites" className="section">
        <h2>Fonctionnalités</h2>
        <p>
          Notre plateforme ASM intègre des fonctionnalités avancées de cybersécurité, notamment :
          <ul>
            <li> Cartographie automatique de la surface d'attaque</li>
            <li> Détection intelligente des vulnérabilités via Nmap et scripts spécialisés</li>
            <li> Surveillance en temps réel des services et ports exposés</li>
            <li> Génération de rapports dynamiques et exportables (PDF/HTML)</li>
            <li> Système d’alertes critiques avec notifications par e-mail</li>
            <li> Tableau de bord interactif avec indicateurs de sécurité clés</li>
          </ul>
        </p>
      </section>

      {/* Section Contact */}
      <section id="contact" className="section">
        <h2>Contact</h2>
        <p>
          Vous souhaitez en savoir plus ou obtenir une démonstration de la plateforme ?<br/>
          📍 Bureau Sousse : App 2, Alliance Building, Route Touristique, Sousse 4051, Tunisie<br/>
          📍 Bureau Hammamet : Avenue Mohamed V, Manaret El Hammamet 8056, Nabeul, Tunisie<br/>
          📞 Téléphone : +216 29 165 091<br/>
          ✉️ Email : info@carthageit.com
        </p>
      </section>
    </main>
  );
}  

function App() {
  return (
    <Router>
      <div className="App" style={{ position: 'relative' }}>
        <ParticlesBackground />

        <div className="content">
          <Navbar />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/login" element={<Login />} />
            <Route path="/users" element={<UsersTable />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/add-target" element={<AddTarget />} />
            <Route path="/target-list" element={<TargetList />} />
            <Route path="/scans" element={<ScanResults />} />
            <Route path="/scan-results/:id" element={<ScanResultDetails />} />
            <Route path="/new-scan" element={<NewScanForm />} />
            <Route path="/scan/:id" element={<ScanDetails />} />
            <Route path="/scan" element={<ScanList />} />
            <Route path="/vulnerabilities" element={<Vulnerability />} />
          </Routes>
          <Footer />
        </div>
      </div>
    </Router>
  );
}

export default App;
