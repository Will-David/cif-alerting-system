// AlertsPage — liste des alertes avec filtres
// Route : /alerts

import React from 'react';
import Header from '../components/layout/Header';
import AlertList from '../components/alerts/AlertList';

export default function AlertsPage() {
  return (
    <div className="flex flex-col h-full">
      <Header
        title="Alertes"
        subtitle="Liste des opérations suspectes détectées"
      />
      <div className="page-content">
        <AlertList />
      </div>
    </div>
  );
}
