// Sidebar — navigation latérale

import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  AlertTriangle,
  Users,
  FileText,
  Shield,
} from 'lucide-react';
import { cn } from '../../lib/utils';

const NAV_ITEMS = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/alerts', icon: AlertTriangle, label: 'Alertes' },
  { to: '/clients', icon: Users, label: 'Clients' },
  { to: '/declarations', icon: FileText, label: 'Déclarations' },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="flex items-center gap-2.5">
          <Shield size={20} className="text-gray-900" />
          <div>
            <div className="text-sm font-semibold text-gray-900 leading-none">CIF Alerting</div>
            <div className="text-[10px] text-gray-400 mt-0.5 leading-none">AML/FT System</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav" aria-label="Navigation principale">
        {NAV_ITEMS.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => cn('nav-link', isActive && 'active')}
          >
            <Icon size={16} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer sidebar */}
      <div className="px-5 py-4 border-t border-gray-200">
        <div className="text-[10px] text-gray-400 leading-tight">
          <div className="font-medium text-gray-500">Compliance Officer</div>
          <div className="mt-0.5">Zone UEMOA · BCEAO</div>
        </div>
      </div>
    </aside>
  );
}
