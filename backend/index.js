const express = require('express');
const cors = require('cors');
const app = express();
const port = 3001;
const { Client } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const { exec, spawn } = require('child_process');
const ping = require('ping');
const cron = require('node-cron');
const os = require('os');
const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
require('events').EventEmitter.defaultMaxListeners = 50;


const sendAlertEmail = async (subject, message) => {
  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: 'khahasma@gmail.com',
        pass: 'xoap ghik bzon ngow'
      }
    });

    const mailOptions = {
      from: 'khahasma@gmail.com',
      to: 'khahasma@gmail.com', 
      subject: '🔔 Nouvelle alerte critique dans ASM',
      text: message
    };

    await transporter.sendMail(mailOptions);
    console.log("📧 Email envoyé !");
  } catch (error) {
    console.error("❌ Erreur envoi mail :", error);
  }
};

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.send('Hello from backend!');
});

app.listen(port, () => {
    console.log(`Backend is running on http://localhost:${port}`);
});

const client = new Client({
    user: 'admin',
    host: 'db',
    database: 'asm',
    password: 'admin',
    port: 5432,
});

client.connect()
    .then(() => console.log('Connected to PostgreSQL'))
    .catch(err => {
        console.error('Database connection error:', err.stack);
        process.exit(1);
    });

// Middleware JWT
const verifyToken = (req, res, next) => {
    const token = req.header('Authorization') && req.header('Authorization').split(' ')[1];
    if (!token) {
        return res.status(403).json({ error: 'Accès refusé. Aucun token fourni.' });
    }
    try {
        const verified = jwt.verify(token, 'SECRET_KEY');
        req.user = verified;
        next();
    } catch (err) {
        return res.status(401).json({ error: 'Token invalide ou expiré.' });
    }
};

// Middleware admin
const isAdmin = (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Accès réservé aux administrateurs.' });
    }
    next();
};

// Ajout d'utilisateur avec rôle automatique + vérification email
app.post('/addUser', async (req, res) => {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ error: 'Tous les champs sont requis.' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);

        // Vérifier s'il existe déjà des utilisateurs
        const userCheck = await client.query('SELECT COUNT(*) FROM users');
        const userCount = parseInt(userCheck.rows[0].count);

        const assignedRole = userCount === 0 ? 'admin' : (role || 'analyst');

        // 🔐 Générer un code de vérification à 6 chiffres
        const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();

        // Insertion avec is_verified = false
        const result = await client.query(
            'INSERT INTO users(name, email, password, role, is_verified, verification_code) VALUES($1, $2, $3, $4, false, $5) RETURNING *',
            [name, email, hashedPassword, assignedRole, verificationCode]
        );

        // ✉️ Envoi du mail
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: 'khahasma@gmail.com',         
                pass: 'lmxm euza wxje cnqx' 
            }
        });

        await transporter.sendMail({
            from: '"ASM Plateforme" <khahasma@gmail.com>',
            to: email,
            subject: 'Code de vérification ASM',
            text: `Bonjour ${name},\n\nVoici votre code de vérification : ${verificationCode}\n\nMerci.`,
        });

        res.status(201).json({
            message: 'Compte créé. Veuillez vérifier votre email avec le code reçu.',
            user: {
                id: result.rows[0].id,
                name: result.rows[0].name,
                email: result.rows[0].email,
                role: result.rows[0].role,
                is_verified: false
            }
        });
    } catch (err) {
        console.error('Error during user creation:', err);
        if (err.code === '23505') {
            return res.status(409).json({ error: 'L\'email est déjà utilisé.' });
        }
        res.status(500).json({ error: 'Erreur lors de la création de l’utilisateur', details: err.message });
    }
});

//vérification du code de validation
app.post('/verify-code', async (req, res) => {
  const { email, code } = req.body;

  if (!email || !code) {
    return res.status(400).json({ error: 'Email et code requis.' });
  }

  try {
    const result = await client.query(
      'SELECT * FROM users WHERE email = $1 AND verification_code = $2',
      [email, code]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'Code incorrect ou utilisateur non trouvé.' });
    }

    await client.query(
      'UPDATE users SET is_verified = true, verification_code = NULL WHERE email = $1',
      [email]
    );

    res.status(200).json({ message: 'Adresse email vérifiée avec succès.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur lors de la vérification.' });
  }
});

// Connexion + génération JWT
app.post('/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'L\'email et le mot de passe sont requis.' });
    }

    try {
        const result = await client.query('SELECT * FROM users WHERE email = $1', [email]);

        if (result.rows.length === 0) {
            return res.status(400).json({ error: 'Utilisateur non trouvé.' });
        }

        const user = result.rows[0];

        // 🔐 Vérification si le compte est confirmé
        if (!user.is_verified) {
            return res.status(403).json({
                error: 'Votre compte n’est pas encore vérifié. Veuillez valider votre adresse email.'
            });
        }

        const validPassword = await bcrypt.compare(password, user.password);

        if (!validPassword) {
            return res.status(400).json({ error: 'Mot de passe incorrect.' });
        }

        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            'SECRET_KEY',
            { expiresIn: '2h' }
        );

        res.status(200).json({
            message: 'Connexion réussie.',
            token
        });
    } catch (err) {
        console.error('Error during login:', err);
        res.status(500).json({ error: 'Erreur lors de la connexion.' });
    }
});

app.get('/profile', verifyToken, async (req, res) => {
    try {
        const result = await client.query('SELECT id, name, email, role FROM users WHERE id = $1', [req.user.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Utilisateur non trouvé.' });
        }
        res.status(200).json(result.rows[0]);
    } catch (err) {
        console.error('Error fetching profile:', err);
        res.status(500).json({ error: 'Erreur lors de la récupération du profil.' });
    }
});

app.get('/users', verifyToken, isAdmin, async (req, res) => {
    try {
        const result = await client.query('SELECT id, name, email, role FROM users');
        res.status(200).json(result.rows);
    } catch (err) {
        console.error('Error fetching users:', err);
        res.status(500).json({ error: 'Erreur lors de la récupération des utilisateurs' });
    }
});
// endpoint pour récupérer l'utilisateur connecté
app.get('/users/me', verifyToken, async (req, res) => {
  console.log('Contenu de req.user:', req.user); // Ajoute ça

  if (!req?.user?.id) {
      console.error('Erreur: req.user non défini ou sans ID', req.user);
      return res.status(401).json({ 
          error: 'Authentification requise',
          details: 'Token invalide ou session expirée'
      });
  }

  try {
      console.log(`Tentative de récupération de l'utilisateur ID: ${req.user.id}`);
      
      const { rows } = await client.query(
          'SELECT id, name, email, role FROM users WHERE id = $1',
          [req.user.id]
      );

      if (rows.length === 0) {
          console.error(`Utilisateur ${req.user.id} non trouvé en base`);
          return res.status(404).json({ error: 'Utilisateur non trouvé' });
      }

      console.log(`Utilisateur ${req.user.id} récupéré avec succès`);
      res.json(rows[0]);
  } catch (err) {
      console.error('Erreur database:', err);
      res.status(500).json({ 
          error: 'Erreur serveur',
          details: process.env.NODE_ENV === 'development' ? err.message : null
      });
  }
});

app.get('/users/:id', verifyToken, isAdmin, async (req, res) => {
    const userId = req.params.id;

    try {
        const result = await client.query('SELECT id, name, email, role FROM users WHERE id = $1', [userId]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Utilisateur non trouvé' });
        }
        res.status(200).json(result.rows[0]);
    } catch (err) {
        console.error('Error fetching user by ID:', err);
        res.status(500).json({ error: 'Erreur lors de la récupération de l’utilisateur' });
    }
});

app.put('/users/:id', verifyToken, isAdmin, async (req, res) => {
    const userId = req.params.id;
    const { name, email, password, role } = req.body;

    try {
        let updateFields = [];
        let values = [];
        let index = 1;

        if (name) {
            updateFields.push(`name = $${index}`);
            values.push(name);
            index++;
        }
        if (email) {
            updateFields.push(`email = $${index}`);
            values.push(email);
            index++;
        }
        if (password) {
            const hashedPassword = await bcrypt.hash(password, 10);
            updateFields.push(`password = $${index}`);
            values.push(hashedPassword);
            index++;
        }
        if (role) {
            updateFields.push(`role = $${index}`);
            values.push(role);
            index++;
        }

        if (updateFields.length === 0) {
            return res.status(400).json({ error: 'Aucune donnée à mettre à jour.' });
        }

        values.push(userId);
        const query = `UPDATE users SET ${updateFields.join(', ')} WHERE id = $${index} RETURNING id, name, email, role`;
        const result = await client.query(query, values);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Utilisateur non trouvé' });
        }

        res.status(200).json({ message: 'Utilisateur mis à jour avec succès', user: result.rows[0] });
    } catch (err) {
        console.error('Error updating user:', err);
        res.status(500).json({ error: 'Erreur lors de la mise à jour de l’utilisateur' });
    }
});

app.delete('/users/:id', verifyToken, isAdmin, async (req, res) => {
    const userId = req.params.id;

    try {
        const result = await client.query('DELETE FROM users WHERE id = $1 RETURNING *', [userId]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Utilisateur non trouvé' });
        }
        res.status(200).json({ message: 'Utilisateur supprimé avec succès', deletedUser: result.rows[0] });
    } catch (err) {
        console.error('Error deleting user:', err);
        res.status(500).json({ error: 'Erreur lors de la suppression de l’utilisateur' });
    }
});

// Mise à jour du profil avec vérification de l'ancien mot de passe
app.put('/users/me/secure', verifyToken, async (req, res) => {
  const userId = req.user.id;
  const { name, email, oldPassword, newPassword, confirmPassword } = req.body;

  try {
    // Vérifier si l'utilisateur existe
    const userResult = await client.query('SELECT * FROM users WHERE id = $1', [userId]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'Utilisateur non trouvé.' });
    }

    const user = userResult.rows[0];
    const updateFields = [];
    const values = [];
    let index = 1;

    if (name) {
      updateFields.push(`name = $${index}`);
      values.push(name);
      index++;
    }
    if (email) {
      updateFields.push(`email = $${index}`);
      values.push(email);
      index++;
    }

    // Gestion du mot de passe
    if (newPassword) {
      if (!oldPassword) {
        return res.status(400).json({ error: 'L\'ancien mot de passe est requis pour changer le mot de passe.' });
      }

      // Vérifier l'ancien mot de passe
      const validPassword = await bcrypt.compare(oldPassword, user.password);
      if (!validPassword) {
        return res.status(400).json({ error: 'Ancien mot de passe incorrect.' });
      }

      if (newPassword !== confirmPassword) {
        return res.status(400).json({ error: 'Les nouveaux mots de passe ne correspondent pas.' });
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      updateFields.push(`password = $${index}`);
      values.push(hashedPassword);
      index++;
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'Aucun champ à mettre à jour.' });
    }

    const query = `
      UPDATE users
      SET ${updateFields.join(', ')}
      WHERE id = $${index}
      RETURNING id, name, email, role
    `;
    values.push(userId);

    const result = await client.query(query, values);

    res.status(200).json({ 
      message: 'Profil mis à jour avec succès.',
      user: result.rows[0] 
    });
  } catch (err) {
    console.error('Erreur de mise à jour du profil :', err);
    if (err.code === '23505') {
      return res.status(409).json({ error: 'L\'email est déjà utilisé.' });
    }
    res.status(500).json({ error: 'Erreur serveur lors de la mise à jour du profil.' });
  }
});

//envoi de reset password par mail
app.post('/forgot-password', async (req, res) => {
  const { email } = req.body;

  if (!email) {
      return res.status(400).json({ error: 'Email requis' });
  }

  try {
      const userResult = await client.query('SELECT * FROM users WHERE email = $1', [email]);

      if (userResult.rows.length === 0) {
          return res.status(404).json({ error: 'Aucun utilisateur avec cet email' });
      }

      const user = userResult.rows[0];
      const resetToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = await bcrypt.hash(resetToken, 10);
      const tokenExpire = new Date(Date.now() + 3600000); // 1h

      await client.query(`
          UPDATE users SET reset_token = $1, reset_token_expire = $2 WHERE id = $3
      `, [tokenHash, tokenExpire, user.id]);

      const resetUrl = `http://localhost:3000/reset-password?token=${resetToken}&email=${encodeURIComponent(email)}`;

      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: 'khahasma@gmail.com',
          pass: 'xoap ghik bzon ngow'
        }
      });
      

      await transporter.sendMail({
          to: email,
          subject: 'Réinitialisation du mot de passe',
          html: `<p>Cliquez sur le lien suivant pour réinitialiser votre mot de passe :</p>
                 <a href="${resetUrl}">${resetUrl}</a>`,
      });

      res.json({ message: 'Email de réinitialisation envoyé.' });
  } catch (err) {
      console.error('Erreur forgot-password:', err);
      res.status(500).json({ error: 'Erreur lors de l\'envoi de l\'email.' });
  }
});

//réinitialisation de mot de passe
app.post('/reset-password', async (req, res) => {
  const { token, newPassword, confirmPassword, email } = req.body;

  if (!token || !newPassword || !confirmPassword || !email) {
    return res.status(400).json({ error: 'Tous les champs sont requis.' });
  }

  if (newPassword !== confirmPassword) {
    return res.status(400).json({ error: 'Les mots de passe ne correspondent pas.' });
  }

  try {
    const userResult = await client.query('SELECT * FROM users WHERE email = $1', [email]);

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'Utilisateur non trouvé.' });
    }

    const user = userResult.rows[0];

    if (!user.reset_token || !user.reset_token_expire) {
      return res.status(400).json({ error: 'Aucun token de réinitialisation disponible.' });
    }

    const isValid = await bcrypt.compare(token, user.reset_token);
    if (!isValid || new Date(user.reset_token_expire) < new Date()) {
      return res.status(400).json({ error: 'Token invalide ou expiré.' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await client.query(
      'UPDATE users SET password = $1, reset_token = NULL, reset_token_expire = NULL WHERE id = $2',
      [hashedPassword, user.id]
    );

    res.status(200).json({ message: 'Mot de passe réinitialisé avec succès.' });
  } catch (err) {
    console.error('Erreur lors de la réinitialisation du mot de passe :', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

// Récupérer les interfaces réseau disponibles
app.get('/api/interfaces', verifyToken, (req, res) => {
  try {
    const interfaces = os.networkInterfaces();

    // Filtrer les interfaces visibles (hors loopback comme "lo")
    const result = Object.keys(interfaces).filter(iface => !iface.toLowerCase().includes('lo'));

    res.status(200).json({ interfaces: result });
  } catch (err) {
    console.error('Erreur lors de la récupération des interfaces réseau:', err);
    res.status(500).json({ error: 'Impossible de récupérer les interfaces réseau.' });
  }
});


// Découverte réseau avec arp-scan
app.post('/api/discover', verifyToken, async (req, res) => {
  const { interfaceName } = req.body; // Exemple: "eth0"

  if (!interfaceName || typeof interfaceName !== 'string') {
    return res.status(400).json({ error: "L'interface réseau est requise (ex: eth0)." });
  }

  // Valider le nom d’interface pour éviter les injections
  if (!/^[a-zA-Z0-9_-]+$/.test(interfaceName)) {
    return res.status(400).json({ error: "Nom d'interface invalide." });
  }

  const command = `arp-scan --interface=${interfaceName} --localnet`;

  exec(command, (error, stdout, stderr) => {
    if (error) {
      console.error('Erreur arp-scan :', stderr || error.message);
      return res.status(500).json({ error: "Erreur lors de la découverte réseau avec arp-scan." });
    }

    const lines = stdout.split('\n');
    const uniqueHosts = {};

    lines.forEach(line => {
      const match = line.match(/^(\d{1,3}(?:\.\d{1,3}){3})\s+([0-9A-Fa-f:]{17})\s+(.*)$/);
      if (match) {
        const [_, ip, mac, rawVendor] = match;
        const key = `${ip}_${mac}`;

        if (!uniqueHosts[key]) {
          const cleanedVendor = rawVendor.replace(/\(DUP.*\)/, '').trim();
          uniqueHosts[key] = { ip, mac, vendor: cleanedVendor };
        }
      }
    });

    const hosts = Object.values(uniqueHosts);
    res.json({ discovered: hosts });
  });
});

// Ajouter une cible
app.post('/api/targets', verifyToken, async (req, res) => {
  const { name, ip_address, scan_type, scan_frequency } = req.body;

  // 💡 Récupérer l'ID de l'utilisateur à partir du token JWT
  const user_id = req.user.id;

  try {
    const result = await client.query(
      'INSERT INTO targets (name, ip_address, scan_type, scan_frequency, user_id) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [name, ip_address, scan_type, scan_frequency, user_id]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error("Erreur lors de l'ajout de la cible :", err);
    res.status(500).json({ error: err.message });
  }
});

// Lister toutes les cibles
app.get('/api/targets', verifyToken, async (req, res) => {
  try {
    const result = await client.query('SELECT * FROM targets');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//route pour compter le nombre des cibles 
app.get('/api/targets/count', verifyToken, async (req, res) => {
  try {
    const result = await client.query('SELECT COUNT(*) AS total FROM targets');
    res.json({ total: parseInt(result.rows[0].total) });
  } catch (error) {
    console.error('Erreur /targets/count :', error);
    res.status(500).json({ error: 'Erreur lors du comptage des cibles' });
  }
});

// Obtenir les détails d’une cible
app.get('/api/targets/:id', verifyToken, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await client.query('SELECT * FROM targets WHERE id = $1', [id]);
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Modifier une cible
app.put('/api/targets/:id', verifyToken, async (req, res) => {
  const { id } = req.params;
  const { name, ip_address, scan_type, scan_frequency } = req.body;
  try {
    const result = await client.query(
      'UPDATE targets SET name = $1, ip_address = $2, scan_type = $3, scan_frequency = $4, updated_at = CURRENT_TIMESTAMP WHERE id = $5 RETURNING *',
      [name, ip_address, scan_type, scan_frequency, id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Supprimer une cible
app.delete('/api/targets/:id', verifyToken, async (req, res) => {
  const { id } = req.params;

  try {
    console.log(`Suppression de la cible ID: ${id}`);

    // Supprimer les alertes liées à cette cible
    await client.query('DELETE FROM alerts WHERE related_target_id = $1', [id]);

    // Supprimer les scans liés si tu veux (optionnel)
    await client.query('DELETE FROM scan_results WHERE target_id = $1', [id]);

    // Supprimer maintenant la cible
    await client.query('DELETE FROM targets WHERE id = $1', [id]);

    res.status(204).send(); // No Content
  } catch (err) {
    console.error('Erreur backend DELETE /targets:', err);
    res.status(500).json({ error: err.message });
  }
});

// Récuperer le nombre des alertes par cibles
app.get('/api/targets/:id/alerts-count', verifyToken, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await client.query(
      'SELECT COUNT(*) FROM alerts WHERE related_target_id = $1',
      [id]
    );
    res.json({ count: parseInt(result.rows[0].count) });
  } catch (err) {
    console.error('Erreur lors du comptage des alertes:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Expressions qui indiquent un échec possible de scan
const failureIndicators = [
  '0 hosts up',
  'Failed to resolve',
  'host seems down',
  'No route to host',
  'Network is unreachable',
  '1000 closed',
  'all 1000 closed',
  'not shown: 1000 filtered',
  '0 ports open',
  'Nmap done: 1 IP address (0 hosts up)'
];

// Fonction pour détecter un échec
function isScanFailure(output) {
  return failureIndicators.some(str => output.toLowerCase().includes(str.toLowerCase()));
}

// Lancer un scan réel avec Nmap
app.post('/api/scan/:id', verifyToken, async (req, res) => {
  const target_id = req.params.id;
  const { type } = req.body;
  const user_id = req.user.id;

  const getNmapArgs = (type, ip) => {
    switch (type) {
      case 'tcp': return ['-sS', '-p-', '--reason', ip];
      case 'udp': return ['-sU', '-p-', '--reason', ip];
      case 'complet': return ['-A', '-T4', ip];
      case 'ports': return ['-p', '20-1000', '--reason', ip];
      case 'rapide': return ['-F', '--reason', ip];
      case 'syn': return ['-sS', '--reason', ip];
      case 'ping': return ['-sn', ip];
      default: return null;
    }
  };

  try {
    const targetRes = await client.query('SELECT * FROM targets WHERE id = $1', [target_id]);
    if (targetRes.rows.length === 0)
      return res.status(404).json({ error: 'Cible non trouvée.' });

    const ip = targetRes.rows[0].ip_address;
    const args = getNmapArgs(type, ip);
    if (!args)
      return res.status(400).json({ error: 'Type de scan non supporté.' });

    // Ping check avant (optionnel pour scan ping uniquement)
    if (type === 'ping') {
      const isAlive = await ping.promise.probe(ip, { timeout: 3 });
      if (!isAlive.alive) {
        await client.query(`
          INSERT INTO scan_results (target_id, user_id, type, date, status, result)
          VALUES ($1, $2, $3, NOW(), 'échec', $4);
        `, [target_id, user_id, type, JSON.stringify({ output: 'Hôte injoignable via ICMP.' })]);

        await client.query('UPDATE targets SET last_scan_at = CURRENT_TIMESTAMP, last_scan_status = $1 WHERE id = $2', ['échec', target_id]);
        await client.query(`INSERT INTO alerts (type, message, severity, related_target_id)
                            VALUES ($1, $2, $3, $4);`,
          ['scan', `Échec : ${ip} injoignable`, 'warning', target_id]);
        await sendAlertEmail(`Échec : ${ip} injoignable`);
        return res.status(200).json({ message: 'Hôte injoignable, scan annulé.', status: 'échec' });
      }
    }

    // Insérer en base avant d’exécuter
    const insertRes = await client.query(`
      INSERT INTO scan_results (target_id, user_id, type, date, status, result)
      VALUES ($1, $2, $3, NOW(), 'en cours', '{}') RETURNING *;
    `, [target_id, user_id, type]);

    const scanId = insertRes.rows[0].id;
    await client.query('UPDATE targets SET last_scan_status = $1 WHERE id = $2', ['en cours', target_id]);

    const nmap = spawn('nmap', args);
    let output = '';

    nmap.stdout.on('data', (data) => output += data.toString());
    nmap.stderr.on('data', (data) => output += data.toString());

    nmap.on('close', async (code) => {
      const finalStatus = isScanFailure(output) ? 'échec' : 'terminé';

      await client.query('UPDATE scan_results SET status = $1, result = $2 WHERE id = $3', [finalStatus, JSON.stringify({ output }), scanId]);
      await client.query('UPDATE targets SET last_scan_at = CURRENT_TIMESTAMP, last_scan_status = $1 WHERE id = $2', [finalStatus, target_id]);

      if (finalStatus === 'échec') {
        const msg = `Échec du scan pour la cible ${ip}`;
        await client.query(`
          INSERT INTO alerts (type, message, severity, related_target_id)
          VALUES ($1, $2, $3, $4);`,
          ['scan', msg, 'warning', target_id]
        );
        await sendAlertEmail(msg);
      }
    });

    res.status(201).json({ message: 'Scan lancé avec succès.', scan: insertRes.rows[0] });

  } catch (err) {
    console.error('Erreur lors du lancement du scan :', err);
    res.status(500).json({ error: 'Erreur serveur lors du lancement du scan.' });
  }
});

// Route pour récupérer les résultats d'un scan
app.get('/api/scan-results/:id', async (req, res) => {
  const id = req.params.id;
  try {
    const result = await client.query(`
      SELECT 
        scan_results.id,
        targets.name AS target_name,
        targets.ip_address AS ip,
        scan_results.type,
        scan_results.result,
        scan_results.status,
        scan_results.created_at AS timestamp
      FROM scan_results
      LEFT JOIN targets ON scan_results.target_id = targets.id
      WHERE scan_results.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Scan result not found' });
    }

    const row = result.rows[0];

    // Parsing du champ 'result' qui est stocké en string JSON dans la DB
    try {
      row.result = JSON.parse(row.result);
    } catch (parseError) {
      console.warn('Erreur de parsing du champ result :', parseError);
      // En cas d’erreur, retourne un objet avec la string brute dans 'output'
      row.result = { output: row.result };
    }

    console.log('Résultat du scan récupéré :', row);
    res.json(row);

  } catch (error) {
    console.error('Error fetching scan result:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Création de scan (immédiat ou planifié)
app.post('/api/scans', verifyToken, async (req, res) => {
  const { target_id, type, scheduled_for } = req.body;
  const user_id = req.user.id;

  const getNmapArgs = (type, ip) => {
    switch (type) {
      case 'tcp': return ['-sS', '-p-', '--reason', ip];
      case 'udp': return ['-sU', '-p-', '--reason', ip];
      case 'complet': return ['-A', '-T4', ip];
      case 'ports': return ['-p', '20-1000', '--reason', ip];
      case 'rapide': return ['-F', '--reason', ip];
      case 'syn': return ['-sS', '--reason', ip];
      case 'ping': return ['-sn', ip];
      default: return null;
    }
  };

  try {
    if (!target_id || !type)
      return res.status(400).json({ error: 'Cible et type requis' });

    const targetRes = await client.query('SELECT * FROM targets WHERE id = $1', [target_id]);
    if (targetRes.rows.length === 0)
      return res.status(404).json({ error: 'Cible non trouvée' });

    const ip = targetRes.rows[0].ip_address;

    // Vérification de connectivité pour les scans ping
    if (type === 'ping') {
      const isAlive = await ping.promise.probe(ip, { timeout: 3 });
      if (!isAlive.alive) {
        await client.query(`
          INSERT INTO scan_results (target_id, user_id, type, date, status, result)
          VALUES ($1, $2, $3, NOW(), 'échec', $4);
        `, [target_id, user_id, type, JSON.stringify({ output: 'Hôte injoignable via ICMP.' })]);

        await client.query('UPDATE targets SET last_scan_at = CURRENT_TIMESTAMP, last_scan_status = $1 WHERE id = $2', ['échec', target_id]);

        await client.query(`
          INSERT INTO alerts (type, message, severity, related_target_id)
          VALUES ('scan', $1, 'warning', $2)
        `, [`Échec : ${ip} injoignable`, target_id]);
          await sendAlertEmail(`🔔 Échec : ${ip} injoignable (scan ping)`);
        return res.status(200).json({ message: 'Hôte injoignable, scan annulé.', status: 'échec' });
      }
    }

    const args = getNmapArgs(type, ip);
    if (!args)
      return res.status(400).json({ error: 'Type de scan non supporté' });

    // Si scan planifié
    if (scheduled_for) {
      const result = await client.query(`
        INSERT INTO scan_results (target_id, user_id, type, date, scheduled_for, status, result)
        VALUES ($1, $2, $3, NOW(), $4, 'en attente', $5) RETURNING *;
      `, [target_id, user_id, type, scheduled_for, JSON.stringify({})]);
        await sendAlertEmail(`❗ Échec du scan pour la cible ${ip}`);
      return res.status(201).json({ message: 'Scan planifié avec succès', scan: result.rows[0] });
    }

    // Scan immédiat
    const insertRes = await client.query(`
      INSERT INTO scan_results (target_id, user_id, type, date, status, result)
      VALUES ($1, $2, $3, NOW(), 'en cours', '{}') RETURNING *;
    `, [target_id, user_id, type]);

    const scanId = insertRes.rows[0].id;
    await client.query('UPDATE targets SET last_scan_status = $1 WHERE id = $2', ['en cours', target_id]);

    const nmap = spawn('nmap', args);
    let output = '';

    nmap.stdout.on('data', (data) => output += data.toString());
    nmap.stderr.on('data', (data) => output += data.toString());

    nmap.on('close', async () => {
      console.log("✔️ Scan terminé avec le code", code); 
      const finalStatus = isScanFailure(output) ? 'échec' : 'terminé';

      await client.query('UPDATE scan_results SET status = $1, result = $2 WHERE id = $3',
        [finalStatus, JSON.stringify({ output }), scanId]);

      await client.query('UPDATE targets SET last_scan_at = CURRENT_TIMESTAMP, last_scan_status = $1 WHERE id = $2',
        [finalStatus, target_id]);

      if (finalStatus === 'échec') {
        await client.query(`
          INSERT INTO alerts (type, message, severity, related_target_id)
          VALUES ($1, $2, $3, $4)
        `, ['scan', `Échec du scan pour la cible ${ip}`, 'warning', target_id]);
      }
    });

    res.status(201).json({ message: 'Scan lancé avec succès', scan: insertRes.rows[0] });

  } catch (err) {
    console.error('Erreur backend :', err);
    res.status(500).json({ error: 'Erreur lors de la création du scan' });
  }
});

// Fonction utilitaire pour la commande Nmap
function getNmapCommand(type, ip) {
  switch (type) {
    case 'tcp':      return `nmap -sS -p- --reason ${ip}`;
    case 'udp':      return `nmap -sU -p- --reason ${ip}`;
    case 'complet':  return `nmap -A -T4 ${ip}`;
    case 'ports':    return `nmap -p 20-1000 --reason ${ip}`;
    case 'rapide':   return `nmap -F --reason ${ip}`;
    case 'syn':      return `nmap -sS --reason ${ip}`;
    case 'ping':     return `nmap -sn ${ip}`;
    default:         return null;
  }
}

// Fonction pour calculer la prochaine date de scan
function getNextScanDate(lastDate, frequency) {
  const next = new Date(lastDate);
  switch (frequency) {
    case 'quotidien':
      next.setDate(next.getDate() + 1);
      break;
    case 'hebdomadaire':
      next.setDate(next.getDate() + 7);
      break;
    case 'mensuel':
      next.setMonth(next.getMonth() + 1);
      break;
    default:
      return null;
  }
  return next;
}

// Cron : chaque minute
cron.schedule('* * * * *', async () => {
  console.log(`[CRON] Lancement du cron à ${new Date().toISOString()}`);

  try {
    // 1. Exécuter les scans planifiés arrivés à échéance
    const pendingScans = await client.query(`
      SELECT sr.id, sr.type, t.ip_address, t.id AS target_id
      FROM scan_results sr
      JOIN targets t ON sr.target_id = t.id
      WHERE sr.status = 'en attente' AND scheduled_for <= CURRENT_TIMESTAMP
    `);

    for (const scan of pendingScans.rows) {
      console.log(`[CRON] Scan planifié déclenché : ID ${scan.id}`);
      const command = getNmapCommand(scan.type, scan.ip_address);

      if (!command) {
        await client.query(`UPDATE scan_results SET status = 'échec', result = $1 WHERE id = $2`, ['Type de scan non supporté', scan.id]);
        continue;
      }

      await client.query(`UPDATE scan_results SET status = 'en cours' WHERE id = $1`, [scan.id]);

      exec(command, async (err, stdout, stderr) => {
        const status = err ? 'échec' : 'terminé';
        const result = JSON.stringify({ output: stdout || stderr });

        await client.query(`UPDATE scan_results SET status = $1, result = $2 WHERE id = $3`, [status, result, scan.id]);
        await client.query(`UPDATE targets SET last_scan_at = CURRENT_TIMESTAMP, last_scan_status = $1 WHERE id = $2`, [status, scan.target_id]);
      });
    }

    // 2. Gérer les scans récurrents
    const recurringTargets = await client.query(`
      SELECT * FROM targets
      WHERE scan_frequency IN ('quotidien', 'hebdomadaire', 'mensuel')
      AND (last_scan_at IS NULL OR (
        scan_frequency = 'quotidien' AND last_scan_at <= NOW() - INTERVAL '1 day'
        OR scan_frequency = 'hebdomadaire' AND last_scan_at <= NOW() - INTERVAL '7 days'
        OR scan_frequency = 'mensuel' AND last_scan_at <= NOW() - INTERVAL '1 month'
      ))
    `);

    for (const target of recurringTargets.rows) {
      console.log(`[CRON] Scan récurrent déclenché pour la cible ${target.ip_address} (user ${target.user_id})`);
      const command = getNmapCommand(target.scan_type, target.ip_address);
      if (!command) continue;

      const insertRes = await client.query(`
        INSERT INTO scan_results (target_id, user_id, type, date, scheduled_for, status, result)
        VALUES ($1, $2, $3, NOW(), NOW(), 'en cours', '{}')
        RETURNING id
      `, [target.id, target.user_id, target.scan_type]);


      const scanId = insertRes.rows[0].id;

      exec(command, async (err, stdout, stderr) => {
        const status = err ? 'échec' : 'terminé';
        const result = JSON.stringify({ output: stdout || stderr });

        await client.query(`UPDATE scan_results SET status = $1, result = $2 WHERE id = $3`, [status, result, scanId]);
        await client.query(`UPDATE targets SET last_scan_at = CURRENT_TIMESTAMP, last_scan_status = $1 WHERE id = $2`, [status, target.id]);
      });
    }

  } catch (err) {
    console.error('Erreur dans le cron de scan :', err);
  }
});

//pour récupérer les scans de futur seulement
app.get('/api/scans/scheduled', verifyToken, async (req, res) => {
  try {
    const result = await client.query(`
      SELECT sr.*, t.name AS target_name
      FROM scan_results sr
      JOIN targets t ON sr.target_id = t.id
      WHERE sr.status = 'en attente'
      ORDER BY sr.scheduled_for ASC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Récupérer la liste des scans
app.get('/api/scans', verifyToken, async (req, res) => {
  try {
    const query = `
      SELECT 
        scan_results.id, 
        scan_results.type, 
        scan_results.date AS start_time,
        scan_results.status, 
        json_build_object(
          'id', targets.id,
          'name', targets.name,
          'ip_address', targets.ip_address
        ) AS target
      FROM scan_results
      JOIN targets ON scan_results.target_id = targets.id
      ORDER BY scan_results.date DESC;
    `;
    const result = await client.query(query);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//route pour retourner par exemple : total scans, scans terminés, évolution, etc.
app.get('/api/scans/stats', verifyToken, async (req, res) => {
  try {
    const result = await client.query('SELECT COUNT(*) FROM scan_results');
    const total = parseInt(result.rows[0].count);

    // Simulation d'évolution : à affiner avec historique plus tard
    const evolution = '+12%';

    res.json({ total, evolution });
  } catch (error) {
    console.error('Erreur /scans/stats :', error);
    res.status(500).json({ error: 'Erreur récupération stats des scans' });
  }
});

// Récupérer un scan par ID
app.get('/api/scans/:id', verifyToken, async (req, res) => {
  const scanId = req.params.id;

  try {
    const query = `
      SELECT sr.*, t.name AS target_name, t.ip_address AS target_ip
      FROM scan_results sr
      JOIN targets t ON sr.target_id = t.id
      WHERE sr.id = $1;
    `;
    const result = await client.query(query, [scanId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Scan introuvable' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Erreur lors de la récupération du scan :', err);
    res.status(500).json({ error: err.message });
  }
});

// Récupérer le dernier scan terminé pour une cible
app.get('/api/scans/last/:targetId', verifyToken, async (req, res) => {
  const { targetId } = req.params;
  try {
    const result = await client.query(`
      SELECT * FROM scan_results 
      WHERE target_id = $1 AND status = 'terminé'
      ORDER BY date DESC
      LIMIT 1
    `, [targetId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Aucun scan terminé trouvé." });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error("Erreur lors de la récupération du dernier scan :", err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

//Modifier un scan planifié
app.put('/api/scans/:id', verifyToken, async (req, res) => {
  const { id } = req.params;
  const { target_id, type, scheduled_for } = req.body;

  try {
    const check = await client.query('SELECT * FROM scan_results WHERE id = $1', [id]);
    if (check.rows.length === 0) return res.status(404).json({ error: 'Scan non trouvé' });

    if (check.rows[0].status !== 'en attente') {
      return res.status(400).json({ error: 'Seuls les scans en attente peuvent être modifiés' });
    }

    const updateQuery = `
      UPDATE scan_results SET target_id = $1, type = $2, scheduled_for = $3
      WHERE id = $4 RETURNING *;
    `;
    const result = await client.query(updateQuery, [target_id, type, scheduled_for, id]);
    res.json({ message: 'Scan modifié avec succès', scan: result.rows[0] });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//supprimer un scan
app.delete('/api/scans/:id', verifyToken, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await client.query('DELETE FROM scan_results WHERE id = $1 RETURNING *', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Scan non trouvé' });
    }
    res.json({ message: 'Scan supprimé avec succès.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Détecter les vulnérabilités selon le type choisi
app.post('/vuln-scan', verifyToken, (req, res) => {
  const { ip, type } = req.body;
  if (!ip || !type) return res.status(400).json({ error: 'IP et type requis' });

  const command = 'node';
  const args = [`nmap_runner.js`, ip, type];

  console.log(`[🚀] Exécution du scan via script : node ${args.join(' ')}`);

  const child = spawn(command, args);

  child.stdout.on('data', (data) => {
    console.log(`[stdout] ${data}`);
  });

  child.stderr.on('data', (data) => {
    console.error(`[stderr] ${data}`);
  });

  child.on('close', async (code) => {
    if (code === 0) {
      console.log('✅ Script terminé avec succès');

      // 🔍 Rechercher dans la base les vulnérabilités critiques ou high pour cette IP
      try {
        const vulnRes = await client.query(
          `SELECT * FROM vulnerabilities WHERE ip = $1 AND (severity = 'high' OR severity = 'critical')`,
          [ip]
        );

        const targetRes = await client.query(
          'SELECT id FROM targets WHERE ip_address = $1 LIMIT 1',
          [ip]
        );

        if (targetRes.rows.length > 0) {
          const target_id = targetRes.rows[0].id;

          for (const vuln of vulnRes.rows) {
            const message = `Vulnérabilité critique détectée : ${vuln.vuln_name}`;
            const severity = vuln.severity === 'critical' ? 'critical' : 'warning';

            await client.query(
              `INSERT INTO alerts (type, message, severity, related_target_id)
               VALUES ($1, $2, $3, $4)`,
              ['vulnerability', message, severity, target_id]
            );
            await sendAlertEmail(`Vulnérabilité critique détectée : ${vuln.vuln_name} sur ${ip}`);
          }
        }

        return res.status(200).json({ message: 'Scan terminé avec détection des vulnérabilités critiques' });
      } catch (error) {
        console.error('❌ Erreur lors de l’insertion d’alerte vulnérabilité :', error);
        return res.status(500).json({ error: 'Erreur lors du traitement des vulnérabilités' });
      }

    } else {
      console.error(`❌ Script terminé avec erreur (code ${code})`);
      return res.status(500).json({ error: 'Erreur durant le scan' });
    }
  });
});

//Lire scan_result.txt 
app.get('/api/vuln-scan-result', verifyToken, async (req, res) => {
  try {
    const filePath = './scan_result.txt'; 
    const data = fs.readFileSync(filePath, 'utf-8');
    return res.status(200).json({ result: data });
  } catch (err) {
    console.error('Erreur de lecture du fichier :', err.message);
    return res.status(500).json({ error: "Impossible de lire les résultats du scan." });
  }
});

// Récupération paginée de la liste des vulnérabilités
app.get('/api/vulnerabilities', verifyToken, async (req, res) => {
  try {
    const result = await client.query(
      'SELECT * FROM vulnerabilities ORDER BY date DESC'
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors de la récupération' });
  }
});

// Suppression des vulnérabilités (admin uniquement)
app.delete('/api/vulnerabilities', verifyToken, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Accès refusé' });
  }

  try {
    await client.query('DELETE FROM vulnerabilities');
    res.status(200).json({ message: 'Toutes les vulnérabilités ont été supprimées.' });
  } catch (err) {
    console.error('Erreur suppression :', err.message);
    res.status(500).json({ error: 'Erreur lors de la suppression' });
  }
});

//route pour compter le nombre de vulnérabilités
app.get('/api/vulnerabilities/count', verifyToken, async (req, res) => {
  try {
    const result = await client.query(`
      SELECT 
        COUNT(*) AS total,
        COUNT(*) FILTER (WHERE severity = 'high' OR severity = 'critical') AS critical
      FROM vulnerabilities
    `);
    res.json({
      total: parseInt(result.rows[0].total),
      critical: parseInt(result.rows[0].critical)
    });
  } catch (error) {
    console.error('Erreur /vulnerabilities/count :', error);
    res.status(500).json({ error: 'Erreur lors du comptage des vulnérabilités' });
  }
});

//Nombre d’alertes critiques (vulnérabilités + scans échoués)
app.get('/api/alerts/summary', verifyToken, async (req, res) => {
  try {
    const vulnCritiqueRes = await client.query(
      "SELECT COUNT(*) FROM vulnerabilities WHERE severity = 'high' OR severity = 'critical'"
    );
    const scansFailedRes = await client.query(
      "SELECT COUNT(*) FROM scan_results WHERE status = 'échoué'"
    );

    const count =
      parseInt(vulnCritiqueRes.rows[0].count) + parseInt(scansFailedRes.rows[0].count);

    res.json({ count });
  } catch (error) {
    console.error('Erreur /alerts/summary :', error);
    res.status(500).json({ error: 'Erreur lors du comptage des alertes' });
  }
});

// Répartition des vulnérabilités par sévérité
app.get('/api/vulnerabilities/stats', verifyToken, async (req, res) => {
  try {
    const result = await client.query(`
      SELECT
        COUNT(*) FILTER (WHERE severity = 'critical' OR severity = 'high') AS critical,
        COUNT(*) FILTER (WHERE severity = 'medium') AS medium,
        COUNT(*) FILTER (WHERE severity = 'low') AS low
      FROM vulnerabilities;
    `);

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Erreur récupération stats vulnérabilités :', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

//Liste des dernières alertes enregistrées (table alerts)
app.get('/api/alerts/active', verifyToken, async (req, res) => {
  try {
    const alerts = await client.query(
      "SELECT * FROM alerts WHERE status = 'active' ORDER BY created_at DESC LIMIT 20"
    );
    res.json({ count: alerts.rows.length, alerts: alerts.rows });
  } catch (err) {
    console.error('Erreur récupération des alertes actives:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// pour les anciennes
app.get('/api/alerts/history', verifyToken, async (req, res) => {
  try {
    const result = await client.query(
      "SELECT * FROM alerts ORDER BY created_at DESC LIMIT 100"
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Erreur récupération de l’historique des alertes:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

//marquer une alerte comme résolue
app.put('/api/alerts/resolve/:id', verifyToken, async (req, res) => {
  try {
    await client.query(
      'UPDATE alerts SET status = $1 WHERE id = $2',
      ['resolved', req.params.id]
    );
    res.json({ message: 'Alerte marquée comme résolue' });
  } catch (err) {
    console.error('Erreur mise à jour de l’alerte:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Récupère uniquement les alertes non résolues
app.get('/api/alerts/active-only', verifyToken, async (req, res) => {
  try {
    const result = await client.query("SELECT * FROM alerts WHERE status = 'active' ORDER BY created_at DESC");
    res.json(result.rows);
  } catch (error) {
    console.error('Erreur récupération alertes actives :', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

//retourne un tableau des 5 derniers rapports/scans
app.get('/api/reports/latest', verifyToken, async (req, res) => {
  try {
    const result = await client.query(`
      SELECT sr.id, sr.date, sr.type, t.ip_address 
      FROM scan_results sr
      JOIN targets t ON sr.target_id = t.id
      ORDER BY sr.date DESC
      LIMIT 5
    `);
    res.json(result.rows);
  } catch (error) {
    console.error('Erreur /reports/latest :', error);
    res.status(500).json({ error: 'Erreur récupération des rapports' });
  }
});

// retourne tous les rapports/scans (pour la page Rapports)
app.get('/api/reports', verifyToken, async (req, res) => {
  try {
    const result = await client.query(`
      SELECT sr.id, sr.date, sr.type, t.ip_address 
      FROM scan_results sr
      JOIN targets t ON sr.target_id = t.id
      ORDER BY sr.date DESC
    `);
    res.json(result.rows);
  } catch (error) {
    console.error('Erreur /reports :', error);
    res.status(500).json({ error: 'Erreur récupération des rapports' });
  }
});

const getScanWithResultById = async (scanId) => {
  const result = await client.query(
    `SELECT id, type, result->>'output' AS output
     FROM scan_results
     WHERE id = $1`,
    [scanId]
  );
  return result.rows[0];
};

// export la sortie nmap en txt
app.get('/api/scans/:id/export', verifyToken, async (req, res) => {
  const scanId = req.params.id;
  try {
    const scan = await getScanWithResultById(scanId);

    if (!scan || !scan.output) {
      return res.status(404).json({ error: 'Rapport introuvable.' });
    }

    const filename = `scan_${scan.id}_${scan.ip_address}.txt`;
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'text/plain');
    res.send(scan.output);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur lors de l’export du rapport.' });
  }
});

//exporter le rapport en pdf
app.get('/api/scans/:id/export-full', verifyToken, async (req, res) => {
  const scanId = req.params.id;

  try {
    const result = await client.query(
      `SELECT sr.id, sr.type, sr.result, t.ip_address, t.name
       FROM scan_results sr
       JOIN targets t ON sr.target_id = t.id
       WHERE sr.id = $1`,
      [scanId]
    );

    const scan = result.rows[0];
    if (!scan) return res.status(404).json({ error: 'Scan introuvable' });

    const raw = scan.result.output || '';
    const data = {
      nmapVersion: '-',
      scanStart: '-',
      hostStatus: '-',
      latency: '-',
      filteredPorts: '-',
      duration: '-',
      openPorts: [],
      closedPorts: [],
    };

    const lines = raw.split('\n');
    lines.forEach(line => {
      if (line.startsWith('Starting Nmap')) {
        const versionMatch = line.match(/Nmap ([\d.]+)/);
        if (versionMatch) data.nmapVersion = versionMatch[1];
        const dateMatch = line.match(/at (.+)$/);
        if (dateMatch) data.scanStart = dateMatch[1];
      }

      const statusMatch = line.match(/Host is (up|down).*\(([\d.]+)s latency\)/);
      if (statusMatch) {
        data.hostStatus = statusMatch[1];
        data.latency = statusMatch[2];
      }

      const filteredMatch = line.match(/Not shown: (\d+) filtered/);
      if (filteredMatch) data.filteredPorts = filteredMatch[1];

      const durationMatch = line.match(/scanned in ([\d.]+) seconds/);
      if (durationMatch) data.duration = durationMatch[1];

      const portMatch = line.match(/^(\d+)\/tcp\s+(open|closed)\s+(\S+)/);
      if (portMatch) {
        const portInfo = {
          port: portMatch[1],
          state: portMatch[2],
          service: portMatch[3],
          reason: "non détectée",
        };
        if (portInfo.state === "open") data.openPorts.push(portInfo);
        else data.closedPorts.push(portInfo);
      }
    });

    const doc = new PDFDocument();
    res.setHeader('Content-Disposition', `attachment; filename=rapport_scan_${scanId}.pdf`);
    res.setHeader('Content-Type', 'application/pdf');
    doc.pipe(res);

    // En-tête
    doc.fontSize(20).text(`Rapport de Scan #${scan.id}`, { underline: true });
    doc.moveDown();

    // Informations générales
    doc.fontSize(14).text('Informations');
    doc.fontSize(12).list([
      `Version: ${data.nmapVersion}`,
      `Début: ${data.scanStart}`,
      `Cible: ${scan.name}`,
      `IP: ${scan.ip_address}`,
      `Statut: ${data.hostStatus}`,
      `Latence: ${data.latency}`,
      `Filtrés: ${data.filteredPorts}`,
      `Durée: ${data.duration}`,
    ]);
    doc.moveDown();

    // Ports ouverts
    doc.fontSize(14).text(`Ports ouverts (${data.openPorts.length})`);
    data.openPorts.forEach(p => {
      doc.fontSize(12).text(`- ${p.port}/tcp | ${p.service} | état: ${p.state} | raison: ${p.reason}`);
    });
    doc.moveDown();

    // Ports fermés
    doc.fontSize(14).text(`Ports fermés (${data.closedPorts.length})`);
    data.closedPorts.forEach(p => {
      doc.fontSize(12).text(`- ${p.port}/tcp | ${p.service} | état: ${p.state} | raison: ${p.reason}`);
    });

    // Sortie brute Nmap sur une nouvelle page
    doc.addPage();
    doc.fontSize(14).text('Sortie Nmap');
    doc.moveDown();
    doc.fontSize(10).text(raw || 'Sortie non disponible', {
      width: 500,
      align: 'left',
      lineGap: 1.5,
    });

    doc.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur lors de la génération du PDF' });
  }
});

// Récupérer les scans des dernières 24h
const getScansLast24hByUser = async (userId) => {
  const result = await client.query(
    `SELECT sr.id, sr.type, sr.status, sr.created_at, t.ip_address, t.name AS target_name
     FROM scan_results sr
     JOIN targets t ON sr.target_id = t.id
     WHERE sr.user_id = $1
     AND sr.created_at >= NOW() - INTERVAL '24 hours'
     ORDER BY sr.created_at DESC`,
    [userId]
  );
  return result.rows;
};

// Récupérer les vulnérabilités des dernières 24h
const getVulnsLast24hByUser = async (userId) => {
  const result = await client.query(
    `SELECT id, ip, severity, vuln_name AS description, date AS detected_at
     FROM vulnerabilities
     WHERE date >= NOW() - INTERVAL '24 hours'
     ORDER BY date DESC`
  );
  return result.rows;
};

//récupérer rapport d'activités
app.get('/api/reports/daily/pdf', verifyToken, async (req, res) => {
  const userId = req.user.id;

  try {
    const scans = await getScansLast24hByUser(userId);
    const vulns = await getVulnsLast24hByUser(userId);

    const doc = new PDFDocument();

    res.setHeader('Content-Disposition', `attachment; filename=rapport_journalier_${userId}.pdf`);
    res.setHeader('Content-Type', 'application/pdf');
    doc.pipe(res);

    // Titre
    doc.fontSize(20).text('Rapport journalier - Plateforme ASM', { align: 'center', underline: true });
    doc.moveDown().fontSize(12).text(`Date de génération : ${new Date().toLocaleString()}`);
    doc.text(`Utilisateur : ID ${userId}`);
    doc.moveDown();

    // Section Scans
    doc.fontSize(16).text(`Scans réalisés (${scans.length})`, { underline: true });
    if (scans.length === 0) {
      doc.fontSize(12).text('Aucun scan réalisé dans les dernières 24h.');
    } else {
      scans.forEach((scan, i) => {
        doc.fontSize(12).text(`- [${scan.created_at}] ${scan.target_name} (${scan.ip_address}) | Type: ${scan.type} | Statut: ${scan.status}`);
      });
    }
    doc.moveDown();

    // Section Vulnérabilités
    doc.fontSize(16).text(`Vulnérabilités détectées (${vulns.length})`, { underline: true });
    if (vulns.length === 0) {
      doc.fontSize(12).text('Aucune vulnérabilité détectée dans les dernières 24h.');
    } else {
    vulns.forEach((vuln) => {
      doc.fontSize(12).text(`- [${vuln.detected_at}] ${vuln.ip} | ${vuln.severity.toUpperCase()} | ${vuln.description}`);
    });
    }

    doc.end();
  } catch (err) {
    console.error('Erreur PDF journalier :', err);
    res.status(500).json({ error: 'Erreur lors de la génération du rapport PDF.' });
  }
});
