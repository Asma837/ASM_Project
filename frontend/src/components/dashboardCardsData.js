//src/components/dashboardCardsData.js
import { FaShieldAlt, FaBug, FaChartLine, FaBell, FaHistory } from 'react-icons/fa';

const dashboardCards = [
  {
    title: 'Surface d\'attaque',
    value: '24',
    description: 'Actifs surveillés',
    icon: <FaShieldAlt size={24} />
  },
  {
    title: 'Vulnérabilités',
    value: '7',
    description: 'Dont 3 critiques',
    icon: <FaBug size={24} />
  },
  {
    title: 'Évolution des scans',
    value: '+12%',
    description: 'Depuis le mois dernier',
    icon: <FaChartLine size={24} />
  },
  {
    title: 'Alertes actives',
    value: '3',
    description: 'Nécessitent attention',
    icon: <FaBell size={24} />
  },
  {
    title: 'Rapports récents',
    description: 'Voir les 5 derniers rapports',
    icon: <FaHistory size={24} />,
    vertical: true
  }
];

export default dashboardCards;
