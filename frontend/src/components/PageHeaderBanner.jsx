import React from 'react';
import { Tooltip } from 'antd';
import { QuestionCircleOutlined } from '@ant-design/icons';

/**
 * Standar Header Halaman Delmar Backoffice (Clean Light Enterprise — tema #339393).
 * Tanpa gradient dan tanpa paragraf/subjudul panjang di bawah judul.
 * Gunakan prop `tooltip` bila perlu keterangan singkat tambahan.
 */
export default function PageHeaderBanner({ icon, title, tooltip, extra, style }) {
  return (
    <div className="dm-page-header" style={style}>
      <div className="dm-page-header-left">
        {icon && <div className="dm-page-header-icon">{icon}</div>}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <h1 className="dm-page-header-title">{title}</h1>
          {tooltip && (
            <Tooltip title={tooltip}>
              <QuestionCircleOutlined style={{ color: '#64748b', fontSize: 14, cursor: 'help' }} />
            </Tooltip>
          )}
        </div>
      </div>
      {extra && <div className="dm-page-header-extra">{extra}</div>}
    </div>
  );
}
