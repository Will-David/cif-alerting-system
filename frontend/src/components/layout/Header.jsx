// Header — en-tête de page

import React from 'react';

export default function Header({ title, subtitle, actions }) {
  return (
    <div className="page-header">
      <div>
        <h1 className="text-lg font-semibold text-gray-900 leading-none">{title}</h1>
        {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
