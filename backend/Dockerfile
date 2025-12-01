# Image de base Node.js stable
FROM node:20

# Définir le dossier de travail
WORKDIR /app

# Copier les fichiers de dépendances Node.js
COPY package*.json ./

# Installer les dépendances Node.js
RUN npm install

# Installer uniquement les outils système nécessaires
RUN npm install pg
RUN apt-get update && apt-get install -y \
  nmap \
  arp-scan \
  curl \
  wget \
  git \
  unzip \
  procps \
  netbase \
  iputils-ping \
  dnsutils \
  && rm -rf /var/lib/apt/lists/*

# Copier le reste des fichiers du projet
COPY . .

# Exposer le port du backend
EXPOSE 3001

# Lancer le backend
CMD ["npm", "start"]
