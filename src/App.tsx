/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { Package, ClipboardList, Sparkles } from 'lucide-react';
import PartsLibrary from './pages/PartsLibrary';
import BillOfMaterials from './pages/BillOfMaterials';
import BOMDetail from './pages/BOMDetail';
import { useStore, useCurrentTheme } from './store';
import { ThemeColorApplier, ColorPickerTool } from './components/ColorSystem';
import { DataBackupTool } from './components/DataBackupTool';
import { AIAssistant } from './components/AIAssistant';

export default function App() {
  const currentTheme = useCurrentTheme();
  const [showAI, setShowAI] = useState(false);

  return (
    <BrowserRouter>
      <ThemeColorApplier />
      <div className={`min-h-screen flex flex-col ${currentTheme.bg} ${currentTheme.text} font-sans transition-colors duration-300`}>
        <nav className={`border-b-2 ${currentTheme.border} px-8 py-4 flex items-center justify-between ${currentTheme.bg} sticky top-0 z-50 transition-colors duration-300 protect-panel`}>
          <button 
            onClick={() => setShowAI(!showAI)}
            className="text-2xl font-bold tracking-tight flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer"
          >
            <Sparkles className={currentTheme.primary} size={24} />
            DIY X
          </button>
          <div className="flex gap-6 items-center">
            <NavLink
              to="/parts"
              className={({ isActive }) =>
                `flex items-center gap-2 font-semibold text-lg transition-colors duration-300 ${
                  isActive ? currentTheme.primary : currentTheme.primaryHover
                }`
              }
            >
              <Package size={24} />
              Parts Library
            </NavLink>
            <NavLink
              to="/bom"
              className={({ isActive }) =>
                `flex items-center gap-2 font-semibold text-lg transition-colors duration-300 ${
                  isActive ? currentTheme.primary : currentTheme.primaryHover
                }`
              }
            >
              <ClipboardList size={24} />
              Bill of Materials
            </NavLink>
            <div className="ml-4 border-l-2 border-black/10 pl-4 flex items-center gap-2">
              <DataBackupTool />
              <ColorPickerTool />
            </div>
          </div>
        </nav>
        <div className="flex-1 flex min-h-0">
          <AIAssistant isOpen={showAI} onClose={() => setShowAI(false)} />
          <main className="flex-1 p-8 max-w-7xl mx-auto w-full min-w-0">
            <Routes>
              <Route path="/" element={<Navigate to="/parts" replace />} />
              <Route path="/parts" element={<PartsLibrary />} />
              <Route path="/bom" element={<BillOfMaterials />} />
              <Route path="/bom/:id" element={<BOMDetail />} />
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  );
}
