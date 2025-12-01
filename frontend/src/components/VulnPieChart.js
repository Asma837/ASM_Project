// src/components/VulnPieChart.js
import React from 'react';
import { Pie } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';

ChartJS.register(ArcElement, Tooltip, Legend);

const VulnPieChart = ({ critical = 0, medium = 0, low = 0 }) => {
  // Assurez-vous que les données sont des nombres
  const c = parseInt(critical, 10) || 0;
  const m = parseInt(medium, 10) || 0;
  const l = parseInt(low, 10) || 0;

  const total = c + m + l;

  const data = {
    labels: ['Critiques', 'Moyennes', 'Faibles'],
    datasets: [
      {
        data: [c, m, l],
        backgroundColor: ['#ff4d4f', '#ffa500', '#28c76f'],
        borderColor: '#0f172a',
        borderWidth: 2,
      },
    ],
  };

  const options = {
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: '#e0e0e0',
          font: { size: 13 },
        },
      },
    },
    maintainAspectRatio: false,
  };

  return (
    <div className="vuln-pie-container">
      <h3 className="card-title">Répartition des vulnérabilités</h3>

      {total > 0 ? (
        <div style={{ width: '100%', height: '250px' }}>
          <Pie data={data} options={options} />
        </div>
      ) : (
        <div style={{ padding: '1.5rem', textAlign: 'center' }}>
          <p style={{ color: '#999', fontStyle: 'italic', fontSize: '0.9rem' }}>
            Aucune vulnérabilité détectée pour le moment. 🎉
          </p>
        </div>
      )}
    </div>
  );
};

export default VulnPieChart;