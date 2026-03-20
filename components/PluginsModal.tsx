

import React from 'react';
import { useTranslations } from '../hooks/useTranslations';
import { XIcon } from './icons/XIcon';

interface PluginsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PluginsModal: React.FC<PluginsModalProps> = ({ isOpen, onClose }) => {
  const t = useTranslations();

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4"
      aria-modal="true"
      role="dialog"
      onClick={onClose}
    >
      <div
        className="bg-gray-800 p-8 rounded-xl shadow-2xl border border-gray-700 w-full max-w-md text-gray-100 flex flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-700 transition-colors">
            <XIcon className="w-6 h-6" />
        </button>

        <div className="flex items-center justify-center space-x-8 mb-4">
            <div className="w-16 h-16 rounded-lg bg-gray-900 border border-gray-700 flex items-center justify-center text-3xl font-bold text-blue-400">Ps</div>
            <div className="w-16 h-16 rounded-lg bg-gray-900 border border-gray-700 flex items-center justify-center text-3xl font-bold text-orange-500">Bl</div>
        </div>
        
        <h2 className="text-2xl font-bold text-gray-200 mb-2 text-center">{t.pluginsTitle}</h2>
        <div className="text-center mb-4">
            <span className="text-sm font-bold uppercase text-yellow-400 bg-yellow-900/50 px-3 py-1 rounded-full">{t.comingSoon}</span>
        </div>
        
        <p className="text-sm text-gray-400 text-center mb-2" dangerouslySetInnerHTML={{ __html: t.pluginsText1 }} />
        <p className="text-sm text-gray-400 text-center" dangerouslySetInnerHTML={{ __html: t.pluginsText2 }} />

      </div>
    </div>
  );
};

export default PluginsModal;