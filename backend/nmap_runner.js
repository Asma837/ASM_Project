const { exec } = require('child_process');
const fs = require('fs');
const { Client } = require('pg');

// --- Récupération des arguments (IP + type de scan)
const [,, ip, type] = process.argv;

if (!ip || !type) {
  console.error('❌ Usage: node nmap_runner.js <ip> <type>');
  process.exit(1);
}

// --- Déterminer le script Nmap à utiliser
let scriptOption = '';
switch (type) {
  case 'vuln': scriptOption = '--script vuln'; break;
  case 'smb': scriptOption = '--script smb-vuln-ms17-010 -p445'; break;
  case 'http': scriptOption = '--script http-vuln-cve2017-5638'; break;
  case 'ssl': scriptOption = '--script ssl-heartbleed'; break;
  case 'ftp': scriptOption = '--script ftp-vsftpd-backdoor'; break;
  case 'dns': scriptOption = '--script dns-recursion'; break;
  case 'telnet': scriptOption = '--script telnet-encryption'; break;
  case 'mysql': scriptOption = '--script mysql-empty-password'; break;
  case 'rdp': scriptOption = '--script rdp-enum-encryption'; break;
  case 'http-config': scriptOption = '--script http-config-backup'; break;
  case 'smtp': scriptOption = '--script smtp-vuln-cve2010-4344'; break;
  case 'bash': scriptOption = '--script http-shellshock'; break;
  case 'ntp': scriptOption = '--script ntp-monlist'; break;
  default:
    console.error('❌ Type de scan non supporté');
    process.exit(1);
}

// --- Commande Nmap
const command = `nmap -sV ${scriptOption} -T4 ${ip}`;
console.log(`[▶️] Commande : ${command}`);

// --- Connexion PostgreSQL
const client = new Client({
  user: 'admin',
  host: 'db',
  database: 'asm',
  password: 'admin',
  port: 5432,
});

client.connect();

// --- Fonction de catégorisation intelligente
function categorizeVuln(vulnName) {
  const name = vulnName.toLowerCase();
  let severity = 'low';
  let type = 'info';
  let summary = 'Ressource détectée.';
  let recommendation = 'Vérifier si elle doit être exposée.';

  if (/cve-|vulnerable|exploit|denial|dos|rce|unauthorized|inject/i.test(name)) {
    severity = 'high';
    type = 'vulnerability';
    summary = 'Vulnérabilité connue détectée.';
    recommendation = 'Consulter le CVE et appliquer le correctif de sécurité.';
  } else if (/\/.*\.(php|asp|cgi|jsp|html)?/i.test(name) || /admin|sourcebans|phpmyadmin|login|upload/i.test(name)) {
    severity = 'medium';
    type = 'exposed_resource';
    summary = 'Ressource potentiellement sensible ou non protégée.';
    recommendation = 'Restreindre l’accès ou désactiver si non utilisée.';
  }

  return { severity, type, summary, recommendation };
}

// --- Exécuter la commande
exec(command, async (error, stdout, stderr) => {
  const outputFile = './scan_result.txt';
  const vulnerabilities = [];
  let currentPort = '';
  let currentService = '';

  if (error) {
    fs.writeFileSync(outputFile, `❌ Erreur d'exécution : ${error.message}`);
    return;
  }

  const lines = stdout.split('\n');
  for (const line of lines) {
    const portMatch = line.match(/^(\d+)\/tcp\s+open\s+(\S+)/);
    if (portMatch) {
      currentPort = portMatch[1];
      currentService = portMatch[2];
    }

    if (
      line.startsWith('|') &&
      !/^(\| fingerprint-strings|\| SMBProgNeg|\| banner|\|_)/i.test(line)
    ) {
      const vulnName = line.replace('|', '').trim();

      // ❌ Filtrer les lignes inutiles par contenu connu
      const blacklist = [
        'tablie car l',
        'ordinateur cible l',
        'ment refus',
        'Munsupported frontend protocol',
        'Connection: close',
        'express',
        'refused',
        'failed',
        'connectex',
        'backend_startup',
        'FATAL',
        'RProcessStartupPacket',
        'FourOhFourRequest',
        'reading request',
        'malformed',
        'HTTP/1.0',
        'GetRequest',
        'RTSPRequest'
      ];

      const isBlacklisted = blacklist.some(fragment =>
        vulnName.toLowerCase().includes(fragment.toLowerCase())
      );

      // ❌ Filtrer les lignes trop courtes ou absurdes
      if (
        isBlacklisted ||
        vulnName.length < 8 ||
        vulnName.split(' ').length <= 1
      ) {
        continue; // skip cette ligne
      }

      const { severity, type, summary, recommendation } = categorizeVuln(vulnName);

      const vuln = {
        ip,
        port: currentPort || 'N/A',
        service: currentService || 'unknown',
        vuln_name: vulnName,
        severity,
        type,
        summary,
        recommendation
      };

      try {
        await client.query(`
          INSERT INTO vulnerabilities (ip, port, service, vuln_name, severity, type, summary, recommendation)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        `, [
          vuln.ip, vuln.port, vuln.service,
          vuln.vuln_name, vuln.severity, vuln.type,
          vuln.summary, vuln.recommendation
        ]);

        vulnerabilities.push(vuln.vuln_name);
      } catch (dbErr) {
        console.error(`❌ Erreur insertion : ${dbErr.message}`);
      }
    }
  }

  // --- Résumé du scan
  const message = vulnerabilities.length > 0
    ? `✅ ${vulnerabilities.length} vulnérabilité(s) enregistrée(s).\n` + vulnerabilities.join('\n')
    : `✅ Aucune vulnérabilité détectée pour ${ip}.`;

  fs.writeFileSync(outputFile, message);
  console.log(`[✅] Résultat enregistré dans scan_result.txt`);
  await client.end();
});
