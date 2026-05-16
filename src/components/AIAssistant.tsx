import React, { useState } from 'react';
import { X, Loader2, Send } from 'lucide-react';
import { useStore, useCurrentTheme } from '../store';
import { GoogleGenAI, Type } from '@google/genai';

export function AIAssistant({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const currentTheme = useCurrentTheme();
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [progressStatus, setProgressStatus] = useState('');
  const [error, setError] = useState('');
  const [selectedModel, setSelectedModel] = useState('gemini-3-flash-preview');
  const { addPart, addBOM, addPartToBOM, parts, categories, setCategoryIcon } = useStore();

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsLoading(true);
    setProgressStatus('Initializing connection...');
    setError('');

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const existingCategoriesStr = categories.slice(0, 30).join(', ');
      const existingPartsStr = parts.slice(-30).map(p => p.name).join(', ') + 
        (parts.length > 30 ? `... (and ${parts.length - 30} more)` : '');

      setProgressStatus('Waiting for AI response...');
      const response = await ai.models.generateContent({
        model: selectedModel,
        contents: `You are an expert in parts management and bill of materials (BOM). 
Generate a list of parts (max 15 for speed) and optionally a BOM based on the user's request. Keep descriptions concise.
User request: ${prompt}

Existing categories: ${existingCategoriesStr || 'None'}
Recent existing parts: ${existingPartsStr || 'None'}

Please return a JSON object with the following structure:
{
  "parts": [
    {
      "name": "Part Name",
      "modelSpec": "Model Specification (optional)",
      "lengthSpec": "Length Specification (optional)",
      "category": "Category Name",
      "price": 10.5,
      "suggestedIcon": "Icon name from lucide-react (optional, e.g., 'Wrench', 'Cpu', 'Box')"
    }
  ],
  "boms": [
    {
      "name": "BOM Name",
      "description": "BOM Description",
      "items": [
        {
          "partName": "Part Name (must match exactly with a part in the 'parts' array or existing parts)",
          "quantity": 5
        }
      ]
    }
  ]
}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              parts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    modelSpec: { type: Type.STRING },
                    lengthSpec: { type: Type.STRING },
                    category: { type: Type.STRING },
                    price: { type: Type.NUMBER },
                    suggestedIcon: { type: Type.STRING }
                  },
                  required: ['name', 'category', 'price']
                }
              },
              boms: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    description: { type: Type.STRING },
                    items: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          partName: { type: Type.STRING },
                          quantity: { type: Type.NUMBER }
                        },
                        required: ['partName', 'quantity']
                      }
                    }
                  },
                  required: ['name', 'description', 'items']
                }
              }
            },
            required: ['parts', 'boms']
          }
        }
      });

      setProgressStatus('Creating parts and categories...');
      const data = JSON.parse(response.text || '{}');
      
      // Process generated data
      const newPartIds = new Map<string, string>(); // partName -> generatedId
      
      if (data.parts && Array.isArray(data.parts)) {
        data.parts.forEach((part: any) => {
          // Check if part already exists
          const existingPart = parts.find(p => p.name === part.name);
          if (!existingPart) {
            const newId = Math.random().toString(36).substring(2, 9);
            newPartIds.set(part.name, newId);
            
            addPart({
              name: part.name,
              modelSpec: part.modelSpec || '',
              lengthSpec: part.lengthSpec || '',
              category: part.category,
              price: part.price || 0
            });

            if (part.suggestedIcon) {
              setCategoryIcon(part.category, part.suggestedIcon);
            }
          }
        });
      }

      setTimeout(() => {
        const currentParts = useStore.getState().parts;
        
        if (data.boms && Array.isArray(data.boms)) {
          data.boms.forEach((bom: any) => {
            const newBomId = Math.random().toString(36).substring(2, 9);
            
            addBOM({
              name: bom.name,
              description: bom.description || ''
            });
            
            setTimeout(() => {
              const currentBoms = useStore.getState().boms;
              const createdBom = currentBoms.find(b => b.name === bom.name);
              
              if (createdBom) {
                bom.items.forEach((item: any) => {
                  const part = currentParts.find(p => p.name === item.partName);
                  if (part) {
                    addPartToBOM(createdBom.id, part.id, item.quantity);
                  }
                });
              }
            }, 0);
          });
        }
      }, 0);

      setProgressStatus('Done!');
      setTimeout(() => {
        setPrompt('');
        setProgressStatus('');
        onClose();
      }, 500);
    } catch (err) {
      console.error(err);
      setError(`Failed to generate: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div 
      className={`shrink-0 border-r-2 ${currentTheme.border} ${currentTheme.cardBg} flex flex-col transition-all duration-300 ease-in-out protect-panel overflow-hidden ${isOpen ? 'w-80' : 'w-0 border-r-0 opacity-0'}`}
      style={{ height: 'calc(100vh - 66px)', position: 'sticky', top: '66px' }}
    >
      <div className="w-80 flex flex-col h-full">
        <div className={`p-5 border-b-2 ${currentTheme.border} flex items-center justify-between ${currentTheme.categoryBg}`}>
          <div className="flex items-center gap-2">
            <h2 className={`text-xl font-bold ${currentTheme.text}`}>AI Assistant</h2>
          </div>
          <button 
            onClick={onClose}
            className={`p-2 hover:bg-black/5 rounded-full transition-colors ${currentTheme.text}`}
          >
            <X size={20} />
          </button>
        </div>
        
        <div className={`p-5 border-b-2 ${currentTheme.border}`}>
          <label className={`block text-xs font-bold mb-2 ${currentTheme.muted} uppercase tracking-wider`}>Model</label>
          <select 
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className={`w-full p-3 rounded-xl border-2 ${currentTheme.border} ${currentTheme.inputBg} ${currentTheme.text} focus:outline-none focus:ring-2 focus:ring-black/10 font-bold`}
            disabled={isLoading}
          >
            <option value="gemini-3-flash-preview">Gemini 3.0 Flash</option>
            <option value="gemini-3.1-pro-preview">Gemini 3.1 Pro</option>
          </select>
        </div>
        
        <div className="p-5 flex-1 overflow-y-auto">
          <p className={`${currentTheme.muted} mb-4 text-sm font-medium`}>
            Describe what you want to build or the parts you need. I'll automatically generate the parts, categories, and a bill of materials for you.
          </p>
          
          <div className="space-y-4">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., I want to build a custom mechanical keyboard. I need switches, keycaps, a PCB, and a case. Create a BOM for it."
              className={`w-full h-40 p-4 rounded-xl border-2 ${currentTheme.border} ${currentTheme.inputBg} ${currentTheme.text} resize-none focus:outline-none focus:ring-2 focus:ring-black/10 font-medium`}
              disabled={isLoading}
            />
            
            {error && (
              <div className="text-red-500 text-sm font-bold p-4 bg-red-50 rounded-xl border-2 border-red-200">
                {error}
              </div>
            )}
          </div>
        </div>
        
        <div className={`p-5 border-t-2 ${currentTheme.border} ${currentTheme.categoryBg} flex flex-col gap-3`}>
          {isLoading && progressStatus && (
            <div className="w-full flex-col gap-2 flex">
              <div className="flex justify-between items-center text-xs font-bold w-full">
                <span className={`${currentTheme.muted}`}>{progressStatus}</span>
              </div>
              <div className="h-1.5 w-full bg-black/5 rounded-full overflow-hidden">
                <div 
                  className={`h-full ${currentTheme.primary} transition-all duration-300 ease-out`}
                  style={{ 
                    width: progressStatus.includes('Done') ? '100%' 
                      : progressStatus.includes('Creating') ? '80%'
                      : progressStatus.includes('Waiting') ? '40%'
                      : '20%' 
                  }}
                />
              </div>
            </div>
          )}

          <button
            onClick={handleGenerate}
            disabled={isLoading || !prompt.trim()}
            className={`w-full py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 ${currentTheme.buttonBg} ${currentTheme.buttonText} disabled:opacity-50 disabled:cursor-not-allowed transition-colors`}
          >
            {isLoading ? (
              <>
                <Loader2 size={20} className="animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Send size={20} />
                Generate
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
