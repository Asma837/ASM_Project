# 🔐 ASM - Attack Surface Management Platform

Une plateforme complète de gestion de la surface d’attaque (ASM) permettant :
- la découverte réseau,
- l’exécution de scans Nmap (TCP, UDP, ping, syn, scripts vuln…),
- l’analyse des vulnérabilités,
- la gestion des cibles,
- le suivi des alertes,
- l’automatisation des scans,
- et l’affichage détaillé des résultats dans une interface React moderne.

## 🚀 Technologies utilisées

### Backend
- Node.js / Express  
- PostgreSQL  
- JWT (authentification)  
- bcrypt (hashing)  
- Nmap (via scripts externes)  
- Cron (automatisation)

### Frontend
- ReactJS  
- Axios  
- TailwindCSS / CSS modules

### Infrastructure
- Docker & Docker Compose  
- Environnement de test séparé pour OpenVAS/Nmap  
- Scripts Nmap externes pour éviter les problèmes réseau en conteneur

---

## ✨ Fonctionnalités principales

### 🔑 Gestion des utilisateurs
- Inscription / login sécurisés  
- Attribution automatique du rôle `admin` au premier utilisateur  
- Réinitialisation du mot de passe  
- Mise à jour du profil  

### 🎯 Gestion des cibles
- Ajout, mise à jour, suppression  
- Configuration de la fréquence des scans (quotidien, hebdomadaire, mensuel)  

### 🔍 Types de scans disponibles
- Scan TCP
- Scan UDP
- Scan complet rapide (`-T4`)  
- Ports personnalisés  
- Scripts de vulnérabilité (`--script vuln`)
- Découverte réseau (`nmap -sn`)  
- Scan SYN / Scan ping  

### 📊 Résultats & Reporting
- Affichage dynamique des résultats  
- Détails par port/service  
- Exportation (JSON / texte)  
- Historique des scans  

### 🚨 Gestion des alertes
- Alerte en cas de vulnérabilité critique  
- Statut (active / résolue)  
- Email automatique via Nodemailer  

---

## 🐳 Docker

L'application peut être exécutée entièrement dans Docker via :

```bash
docker-compose up --build
