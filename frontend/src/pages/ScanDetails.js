//ScanDetails.js
import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "./ScanDetails.css";

const ScanDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [scan, setScan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [parsedData, setParsedData] = useState({
    nmapVersion: "",
    scanStart: "",
    targetHost: "",
    targetIP: "",
    otherAddresses: [],
    hostStatus: "",
    latency: "",
    portsSummary: "",
    openPorts: [],
    closedPorts: [],
    filteredPorts: "",
    hostsScanned: "",
    hostsUp: "",
    duration: "",
  });

  useEffect(() => {
    const fetchScanDetails = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("token");
        const response = await axios.get(`http://localhost:3001/api/scans/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setScan(response.data);

        if (response.data.result?.output) {
          parseNmapOutput(response.data.result.output);
        }
      } catch (err) {
        console.error("Erreur lors de la récupération des détails du scan :", err);
        setError("Impossible de charger les détails du scan.");
      } finally {
        setLoading(false);
      }
    };

    fetchScanDetails();
  }, [id]);

  const parseNmapOutput = (output) => {
    const lines = output.split("\n");
    const data = {
      nmapVersion: "",
      scanStart: "",
      targetHost: "",
      targetIP: "",
      otherAddresses: [],
      hostStatus: "",
      latency: "",
      portsSummary: "",
      openPorts: [],
      closedPorts: [],
      filteredPorts: "",
      hostsScanned: "",
      hostsUp: "",
      duration: "",
    };

    lines.forEach(line => {
      if (!data.nmapVersion && line.startsWith("Starting Nmap")) {
        const versionMatch = line.match(/Starting Nmap ([\d\.]+)/);
        if (versionMatch) data.nmapVersion = versionMatch[1];
        
        const dateMatch = line.match(/at (.+)$/);
        if (dateMatch) data.scanStart = dateMatch[1];
      }

      const reportMatch = line.match(/Nmap scan report for (.+) \(([\d\.]+)\)/);
      if (reportMatch) {
        data.targetHost = reportMatch[1];
        data.targetIP = reportMatch[2];
      }

      if (line.startsWith("Other addresses for")) {
        const addresses = line.split(":")[1]?.trim();
        if (addresses) data.otherAddresses = addresses.split(",").map(a => a.trim());
      }

      const statusMatch = line.match(/Host is (up|down).*\(([\d\.]+)s latency\)/);
      if (statusMatch) {
        data.hostStatus = statusMatch[1];
        data.latency = `${statusMatch[2]} s`;
      }

      const filteredMatch = line.match(/Not shown: (\d+) filtered/);
      if (filteredMatch) data.filteredPorts = filteredMatch[1];

      const portMatch = line.match(/^(\d+)\/tcp\s+(open|closed|filtered)\s+(\S+)(?:\s+(\S+))?/);
      if (portMatch) {
        const portInfo = {
          port: portMatch[1],
          state: portMatch[2],
          service: portMatch[3],
          reason: portMatch[4] || "N/A"
        };
        
        if (portMatch[2] === "open") data.openPorts.push(portInfo);
        else if (portMatch[2] === "closed") data.closedPorts.push(portInfo);
      }

      const hostsScannedMatch = line.match(/Nmap done: (\d+) IP/);
      if (hostsScannedMatch) data.hostsScanned = hostsScannedMatch[1];

      const hostsUpMatch = line.match(/\((\d+) host up\)/);
      if (hostsUpMatch) data.hostsUp = hostsUpMatch[1];

      const durationMatch = line.match(/scanned in ([\d\.]+) seconds/);
      if (durationMatch) data.duration = `${durationMatch[1]} s`;
    });

    setParsedData(data);
  };

  const handleDownloadFull = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3001/api/scans/${id}/export-full`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!response.ok) {
        toast.error("Erreur lors du téléchargement du rapport complet.");
        return;
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `rapport_scan_${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast.success("Rapport complet téléchargé !");
    } catch (err) {
      console.error(err);
      toast.error("Erreur réseau");
    }
  };


  const handleCopy = () => {
    if (!scan?.result?.output) {
      toast.warning("Aucun résultat à copier");
      return;
    }

    navigator.clipboard.writeText(scan.result.output)
      .then(() => toast.success("Résultat copié !"))
      .catch(() => toast.error("Échec de la copie"));
  };

  if (loading) {
    return (
      <div className="loading-dark">
        <div className="spinner-dark"></div>
        <p>Chargement en cours...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-dark">
        <p>{error}</p>
        <button className="back-button-dark" onClick={() => navigate("/scan")}>
          Retour
        </button>
      </div>
    );
  }

  if (!scan) {
    return <div className="loading-dark">Aucune donnée disponible</div>;
  }

  const handleExport = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3001/api/scans/${id}/export`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        toast.error("Erreur lors de l’export.");
        return;
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `rapport_scan_${id}.txt`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("Rapport exporté !");
    } catch (err) {
      console.error(err);
      toast.error("Erreur d’export.");
    }
  };

  const renderPortSection = (ports, title) => (
    <div className="section-dark">
      <h3>{title} ({ports.length})</h3>
      {ports.length > 0 ? (
        ports.map((port, i) => (
          <div key={`${port.port}-${i}`} className="port-entry-dark">
            <p><span className="port-number-dark">{port.port}/tcp</span></p>
            <p><strong>État:</strong> <span className={`state-${port.state}`}>{port.state}</span></p>
            <p><strong>Service:</strong> {port.service}</p>
            {port.reason !== "N/A" && <p><strong>Raison:</strong> {port.reason}</p>}
          </div>
        ))
      ) : (
        <p className="no-ports-dark">Aucun port trouvé</p>
      )}
    </div>
  );

  return (
    <div className="scan-details-dark">
      <button className="back-button-dark" onClick={() => navigate("/scan")}>
        &larr; Retour
      </button>

      <h2>Scan #{scan.id}</h2>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Scan #{scan.id}</h2>
        <button className="back-button-dark" onClick={handleDownloadFull}>
          Télécharger le rapport complet
        </button>
      </div>
      
      <div className="section-dark">
        <h3>Informations</h3>
        <div className="info-grid-dark">
          <div>
            <p><strong>Version:</strong> {parsedData.nmapVersion || "-"}</p>
            <p><strong>Début:</strong> {parsedData.scanStart || "-"}</p>
            <p><strong>Cible:</strong> {parsedData.targetHost || scan.target_name || "-"}</p>
            <p><strong>IP:</strong> {parsedData.targetIP || scan.target_ip || "-"}</p>
          </div>
          <div>
            <p><strong>Statut:</strong> {parsedData.hostStatus || "-"}</p>
            <p><strong>Latence:</strong> {parsedData.latency || "-"}</p>
            <p><strong>Filtrés:</strong> {parsedData.filteredPorts || "0"}</p>
            <p><strong>Durée:</strong> {parsedData.duration || "-"}</p>
          </div>
        </div>
      </div>

      {renderPortSection(parsedData.openPorts, "Ports ouverts")}
      {renderPortSection(parsedData.closedPorts, "Ports fermés")}

      <div className="section-dark">
        <div className="output-header-dark">
          <h3>Sortie Nmap</h3>
          <button className="copy-button-dark" onClick={handleCopy}>
            Copier
          </button>
          <button className="copy-button-dark" onClick={handleExport}>
            Exporter
          </button>
        </div>
        <pre className="nmap-output-dark">{scan.result?.output || "Aucune sortie disponible"}</pre>
      </div>
    </div>
  );
};

export default ScanDetails;