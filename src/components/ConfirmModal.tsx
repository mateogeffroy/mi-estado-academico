'use client';

import { useEffect, useRef } from 'react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDanger?: boolean; // Si es true, el botón de confirmar se pone rojo
}

export default function ConfirmModal({
  isOpen, title, message, confirmText = "Confirmar", cancelText = "Cancelar",
  onConfirm, onCancel, isDanger = false
}: ConfirmModalProps) {
  const confirmBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    confirmBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div role="presentation" className="confirm-overlay panel-lateral-fondo" onClick={onCancel}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-modal-title" className="panel-lateral confirmar" onClick={e => e.stopPropagation()}>
        <span className={`confirmar-icono${isDanger ? ' peligro' : ''}`} aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {isDanger ? <><path d="M12 9v4M12 17h.01" /><path d="m10.3 3.9-8.2 14.2A2 2 0 0 0 3.8 21h16.4a2 2 0 0 0 1.7-2.9L13.7 3.9a2 2 0 0 0-3.4 0z" /></> : <><circle cx="12" cy="12" r="9" /><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01" /></>}
          </svg>
        </span>
        <h2 id="confirm-modal-title" className="md-titulo">{title}</h2>
        <div className="pantalla-sub">{message}</div>
        <div className="md-acciones">
          <button type="button" className="boton secundario" onClick={onCancel}>{cancelText}</button>
          <button type="button" ref={confirmBtnRef} className={`boton${isDanger ? ' peligro' : ''}`} onClick={onConfirm}>{confirmText}</button>
        </div>
      </div>
    </div>
  );
}
