

import React, { useState, useEffect } from 'react';
import LanguageSwitcher from './LanguageSwitcher';
import ToggleSwitch from './ToggleSwitch';
import { useTranslations } from '../hooks/useTranslations';
import { useLanguage } from '../context/LanguageContext';
import { XIcon } from './icons/XIcon';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  showExperimentalPresets: boolean;
  setShowExperimentalPresets: (value: boolean) => void;
  initialTab: TabId;
}

type TabId = 'settings' | 'about' | 'help';

const SettingsModal: React.FC<SettingsModalProps> = ({ 
    isOpen, 
    onClose,
    showExperimentalPresets,
    setShowExperimentalPresets,
    initialTab
}) => {
  const t = useTranslations();
  const { language } = useLanguage();
  const [activeTab, setActiveTab] = useState<TabId>(initialTab);

  useEffect(() => {
    if (isOpen) {
        setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) {
    return null;
  }

  const TabButton: React.FC<{ tabId: TabId; children: React.ReactNode }> = ({ tabId, children }) => (
    <button
      onClick={() => setActiveTab(tabId)}
      className={`px-4 py-2 text-sm font-semibold transition-colors ${
        activeTab === tabId
          ? 'text-yellow-300 border-b-2 border-yellow-300'
          : 'text-gray-400 hover:text-gray-100 border-b-2 border-transparent'
      }`}
    >
      {children}
    </button>
  );
  
  const isScrollable = activeTab === 'about' || activeTab === 'help';

  return (
    <div
      className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4"
      aria-modal="true"
      role="dialog"
      onClick={onClose}
    >
      <div
        className="bg-gray-800 p-6 rounded-xl shadow-2xl border border-gray-700 w-full max-w-lg text-gray-100 flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4 flex-shrink-0">
          <h2 className="text-2xl font-bold text-gray-300">{t.settingsTitle}</h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-700 transition-colors">
            <XIcon className="w-6 h-6" />
          </button>
        </div>

        <div className="border-b border-gray-700 mb-6 flex-shrink-0">
            <TabButton tabId="settings">{t.settingsTitle}</TabButton>
            <TabButton tabId="about">{t.aboutTab}</TabButton>
            <TabButton tabId="help">{t.helpTab}</TabButton>
        </div>
        
        <div className={`flex-grow ${isScrollable ? 'overflow-y-auto pr-2 -mr-4' : ''}`}>
             {activeTab === 'settings' && (
                <div className="space-y-6">
                    <div>
                        {/* FIX: Changed t.presetsTitle to t.presetPromptsTitle to match available translation keys */}
                        <h3 className="text-base font-semibold text-yellow-300 mb-2">{t.presetPromptsTitle}</h3>
                        <div className="flex items-center justify-between">
                            <div>
                                <label className="block text-sm font-medium text-gray-300">{t.experimentalPresetsLabel}</label>
                                <p className="text-xs text-gray-400">{t.experimentalPresetsDescription}</p>
                            </div>
                            <ToggleSwitch 
                                checked={showExperimentalPresets}
                                onChange={(e) => setShowExperimentalPresets(e.target.checked)}
                            />
                        </div>
                    </div>
                     <div className="border-t border-gray-700 pt-6">
                        <h3 className="text-base font-semibold text-yellow-300 mb-2">{t.languageLabel}</h3>
                        <LanguageSwitcher />
                    </div>
                </div>
            )}
            {activeTab === 'about' && (
                 <div className="space-y-6 text-gray-300">
                     <div>
                        <h3 className="text-lg font-semibold text-yellow-300 mb-1">{t.aboutAuthorTitle}</h3>
                        <p className="text-sm text-gray-400" dangerouslySetInnerHTML={{ __html: t.aboutAuthorText }} />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-yellow-300 mb-2">{t.pluginsTitle}</h3>
                        <div className="bg-gray-900/50 p-4 rounded-lg border border-gray-700">
                            <div className="flex items-center justify-center space-x-6 mb-3">
                                <a 
                                  href="https://blender.atdigit.tech/" 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  title="Blender"
                                  className="w-12 h-10 rounded-md bg-gray-700 flex items-center justify-center p-2 hover:bg-gray-600 transition-colors"
                                >
                                  <img src="/assets/blender.svg" alt="Blender" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                                </a>
                                <a 
                                  href="https://atdigit.tech/" 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  title="ATDIGIT"
                                  className="w-12 h-10 rounded-md bg-gray-700 flex items-center justify-center p-2 hover:bg-gray-600 transition-colors"
                                >
                                  <img src="https://blender.atdigit.tech/images/ATDIGIT_Logo.svg" alt="ATDIGIT" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                                </a>
                            </div>
                            <p className="text-sm text-gray-400 text-center">
                                {t.pluginsText1}
                            </p>
                            <div className="text-center mt-2">
                                <span className="text-xs font-bold uppercase text-yellow-400 bg-yellow-900/50 px-2 py-1 rounded-full">{t.readyToUse || "Ready to use"}</span>
                            </div>
                        </div>
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-yellow-300 mb-2">{t.aboutVideoLessonTitle}</h3>
                        <a 
                            href="https://www.youtube.com/atdigit" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="w-full flex items-center justify-center bg-sky-600 text-white font-bold py-3 px-4 rounded-lg shadow-md hover:bg-sky-500 transition-all duration-300 ease-in-out transform hover:scale-105 mb-4"
                        >
                             <svg className="w-6 h-6 mr-3" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M21.582,6.186c-0.23-0.86-0.908-1.538-1.768-1.768C18.254,4,12,4,12,4S5.746,4,4.186,4.418 c-0.86,0.23-1.538,0.908-1.768,1.768C2,7.746,2,12,2,12s0,4.254,0.418,5.814c0.23,0.86,0.908,1.538,1.768,1.768 C5.746,20,12,20,12,20s6.254,0,7.814-0.418c0.861-0.23,1.538-0.908,1.768-1.768C22,16.254,22,12,22,12S22,7.746,21.582,6.186z M10,15.464V8.536L16,12L10,15.464z" />
                            </svg>
                            {t.aboutSubscribeButton}
                        </a>
                        <div className="aspect-w-16 aspect-h-9 w-full rounded-lg overflow-hidden border border-gray-700">
                             <iframe 
                                style={{ aspectRatio: '16/9', width: '100%' }}
                                src="https://www.youtube-nocookie.com/embed/C_UKqDpBMN4" 
                                title="YouTube video player" 
                                frameBorder="0" 
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" 
                                allowFullScreen>
                             </iframe>
                        </div>
                    </div>
                </div>
            )}
            {activeTab === 'help' && (
                <div className="space-y-3">
                    <h3 className="text-xl font-semibold text-gray-200">{t.helpTitle}</h3>
                    <div className="text-gray-400 space-y-2" dangerouslySetInnerHTML={{ __html: t.helpContent }} />
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;