import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore, useCurrentTheme } from '../store';
import { Plus, FolderKanban, ArrowRight, Trash2, Pencil, Check, X } from 'lucide-react';

export default function BillOfMaterials() {
  const { boms, addBOM, deleteBOM, bomListDescription, setBomListDescription } = useStore();
  const currentTheme = useCurrentTheme();
  const navigate = useNavigate();
  const [isAdding, setIsAdding] = useState(false);
  const [newBOM, setNewBOM] = useState({ name: '', description: '' });
  const [bomToDelete, setBomToDelete] = useState<string | null>(null);

  const [isEditingDesc, setIsEditingDesc] = useState(false);
  const [editedDesc, setEditedDesc] = useState(bomListDescription);

  const handleSaveDesc = () => {
    setBomListDescription(editedDesc);
    setIsEditingDesc(false);
  };

  const handleCancelDesc = () => {
    setEditedDesc(bomListDescription);
    setIsEditingDesc(false);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (newBOM.name) {
      addBOM(newBOM);
      setIsAdding(false);
      setNewBOM({ name: '', description: '' });
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 transition-colors duration-300">
      <div className="flex justify-between items-end">
        <div>
          <h1 className={`text-4xl font-bold tracking-tight mb-2 ${currentTheme.text} transition-colors duration-300`}>物料清单</h1>
          {isEditingDesc ? (
            <div className="flex items-center gap-2">
              <input
                autoFocus
                value={editedDesc}
                onChange={e => setEditedDesc(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSaveDesc()}
                className={`text-lg ${currentTheme.subheading} bg-transparent border-b border-dashed border-current outline-none flex-1 min-w-[300px] transition-colors duration-300`}
              />
              <button onClick={handleSaveDesc} className="p-1 text-green-500 hover:bg-green-50 rounded-full transition-colors duration-300">
                <Check size={18} />
              </button>
              <button onClick={handleCancelDesc} className="p-1 text-red-500 hover:bg-red-50 rounded-full transition-colors duration-300">
                <X size={18} />
              </button>
            </div>
          ) : (
            <div className="group flex items-center gap-2">
              <p className={`text-lg ${currentTheme.subheading} transition-colors duration-300`}>{bomListDescription}</p>
              <button 
                onClick={() => setIsEditingDesc(true)}
                className="opacity-0 group-hover:opacity-100 p-1 hover:bg-black/5 rounded-full transition-all duration-300"
              >
                <Pencil size={14} className="opacity-50 transition-colors duration-300" />
              </button>
            </div>
          )}
        </div>
        <button
          onClick={() => setIsAdding(true)}
          className={`${currentTheme.buttonBg} ${currentTheme.buttonText} px-6 py-3 rounded-full font-semibold flex items-center gap-2 ${currentTheme.buttonHover} transition-colors`}
        >
          <Plus size={20} />
          新建项目
        </button>
      </div>

      {isAdding && (
        <div className={`fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200`}>
          <div className={`${currentTheme.cardBg} border-2 ${currentTheme.border} rounded-3xl p-8 w-full max-w-md ${currentTheme.shadow}`}>
            <h2 className={`text-2xl font-bold mb-6 ${currentTheme.text}`}>新建物料清单</h2>
            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className={`block text-sm font-bold uppercase tracking-wider mb-1 ${currentTheme.text}`}>项目名称</label>
                <input
                  required
                  type="text"
                  className={`w-full border-2 ${currentTheme.border} rounded-xl p-3 ${currentTheme.inputBg} focus:outline-none focus:ring-2 focus:ring-opacity-50 ${currentTheme.text}`}
                  value={newBOM.name}
                  onChange={e => setNewBOM({ ...newBOM, name: e.target.value })}
                />
              </div>
              <div>
                <label className={`block text-sm font-bold uppercase tracking-wider mb-1 ${currentTheme.text}`}>描述 (选填)</label>
                <textarea
                  className={`w-full border-2 ${currentTheme.border} rounded-xl p-3 ${currentTheme.inputBg} focus:outline-none focus:ring-2 focus:ring-opacity-50 min-h-[100px] ${currentTheme.text}`}
                  value={newBOM.description}
                  onChange={e => setNewBOM({ ...newBOM, description: e.target.value })}
                />
              </div>
              <div className="flex gap-4 mt-8">
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className={`flex-1 border-2 ${currentTheme.border} ${currentTheme.text} px-6 py-3 rounded-full font-bold hover:${currentTheme.categoryBg} transition-colors`}
                >
                  取消
                </button>
                <button
                  type="submit"
                  className={`flex-1 ${currentTheme.buttonBg} ${currentTheme.buttonText} px-6 py-3 rounded-full font-bold ${currentTheme.buttonHover} transition-colors`}
                >
                  创建
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {boms.map(bom => (
          <div
            key={bom.id}
            className={`${currentTheme.bomCardBg} rounded-3xl p-8 flex flex-col h-64 border-2 border-transparent hover:${currentTheme.border} transition-all group cursor-pointer relative shadow-sm ${currentTheme.shadowHover}`}
            onClick={() => navigate(`/bom/${bom.id}`)}
          >
            <div className={`mb-auto ${currentTheme.text}`}>
              <FolderKanban size={40} strokeWidth={1.5} className="mb-4" />
              <h3 className={`text-2xl font-bold leading-tight mb-2 ${currentTheme.subheading}`}>{bom.name}</h3>
              <p className="text-sm opacity-70 line-clamp-2">{bom.description || '无描述'}</p>
            </div>

            <div className={`mt-4 flex justify-between items-center ${currentTheme.text}`}>
              <p className="text-sm font-bold uppercase tracking-widest opacity-60">
                包含 {bom.items.length} 种零件
              </p>
              <div className={`w-10 h-10 rounded-full ${currentTheme.buttonBg} ${currentTheme.buttonText} flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity transform translate-x-[-10px] group-hover:translate-x-0`}>
                <ArrowRight size={20} />
              </div>
            </div>

            <button 
              onClick={(e) => { e.stopPropagation(); setBomToDelete(bom.id); }} 
              className={`absolute top-6 right-6 p-2 ${currentTheme.categoryBg} hover:${currentTheme.cardBg} rounded-full text-red-600 backdrop-blur-sm transition-colors opacity-0 group-hover:opacity-100 border ${currentTheme.borderLight}`}
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        
        {/* Add New Card Placeholder */}
        <button
          onClick={() => setIsAdding(true)}
          className={`rounded-3xl p-8 flex flex-col items-center justify-center h-64 border-2 border-dashed ${currentTheme.borderDashed} hover:${currentTheme.border} ${currentTheme.bomCardHover} transition-all ${currentTheme.muted} hover:${currentTheme.text}`}
        >
          <Plus size={48} strokeWidth={1} className="mb-4" />
          <span className="font-bold text-lg">新建项目</span>
        </button>
      </div>

      {bomToDelete && (
        <div className={`fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200`}>
          <div className={`${currentTheme.cardBg} border-2 ${currentTheme.border} rounded-3xl p-8 w-full max-w-sm ${currentTheme.shadow}`}>
            <h2 className={`text-2xl font-bold mb-4 ${currentTheme.text}`}>确定要删除吗？</h2>
            <p className={`mb-8 ${currentTheme.text} opacity-80`}>删除后该物料清单及其中包含的零件记录将无法恢复。</p>
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => setBomToDelete(null)}
                className={`flex-1 border-2 ${currentTheme.border} ${currentTheme.text} px-6 py-3 rounded-full font-bold hover:${currentTheme.categoryBg} transition-colors`}
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteBOM(bomToDelete);
                  setBomToDelete(null);
                }}
                className={`flex-1 bg-red-600 text-white px-6 py-3 rounded-full font-bold hover:bg-red-700 transition-colors`}
              >
                删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
