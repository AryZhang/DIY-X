import React, { useState, useEffect, useRef } from 'react';
import { Pipette, X, Undo, ChevronRight, ArrowLeft } from 'lucide-react';
import { useStore, THEMES, useCurrentTheme } from '../store';

const THEME_KEY_LABELS: Record<string, string> = {
  bg: '全局背景 (Background)',
  text: '主要文本 (Text)',
  subheading: '小标题 (Subheading)',
  border: '边框 (Border)',
  borderLight: '浅色边框 (Light Border)',
  borderDashed: '虚线边框 (Dashed Border)',
  primary: '强调色文本 (Primary Text)',
  primaryHover: '强调色悬停 (Primary Hover)',
  primaryBg: '强调色背景 (Primary Background)',
  buttonBg: '按钮背景 (Button Background)',
  buttonText: '按钮文本 (Button Text)',
  buttonHover: '按钮悬停 (Button Hover)',
  cardBg: '卡片背景 (Card Background)',
  bomCardBg: 'BOM卡片背景 (BOM Card Background)',
  categoryBg: '分类背景 (Category Background)',
  receiptBg: '小票背景 (Receipt Background)',
  muted: '次要文本 (Muted Text)',
  inputBg: '输入框背景 (Input Background)',
  shadow: '阴影 (Shadow)',
  shadowSm: '小阴影 (Small Shadow)',
  shadowSmHover: '小阴影悬停 (Small Shadow Hover)',
  shadowHover: '阴影悬停 (Shadow Hover)',
  bomCardHover: 'BOM卡片悬停 (BOM Card Hover)',
};

function getThemeKeyLabel(key: string) {
  if (THEME_KEY_LABELS[key]) return THEME_KEY_LABELS[key];
  if (key.startsWith('categoryCardBg-')) {
    const cat = key.replace('categoryCardBg-', '').replace(/-/g, ' ');
    return `零件卡片背景 - ${cat}`;
  }
  if (key.startsWith('specificCategoryBg-')) {
    const cat = key.replace('specificCategoryBg-', '').replace(/-/g, ' ');
    return `分类容器背景 - ${cat}`;
  }
  if (key.startsWith('specificCategoryIcon-')) {
    const cat = key.replace('specificCategoryIcon-', '').replace(/-/g, ' ');
    return `分类图标颜色 - ${cat}`;
  }
  return key;
}

export function ThemeColorApplier() {
  const { colorOverrides } = useStore();

  const cssRules = Object.entries(colorOverrides || {}).map(([key, color]) => {
    let prop = '';
    const lowerKey = key.toLowerCase();
    
    if (lowerKey.includes('bg') || lowerKey.includes('hover')) {
      if (key === 'primaryHover' || key === 'primary') prop = 'color';
      else prop = 'background-color';
    } else if (lowerKey.includes('text') || key === 'muted' || key === 'primary' || key === 'subheading' || key.startsWith('specificCategoryIcon-')) {
      prop = 'color';
    } else if (lowerKey.includes('border')) {
      prop = 'border-color';
    } else if (lowerKey.includes('shadow')) {
      return '';
    } else {
      return '';
    }

    const escapedCls = CSS.escape('theme-' + key);
    let selector = `.${escapedCls}`;
    
    // Increase specificity for category-specific overrides so they always beat global ones
    if (key.startsWith('categoryCardBg-') || key.startsWith('specificCategoryBg-') || key.startsWith('specificCategoryIcon-')) {
      selector = `.${escapedCls}.${escapedCls}`;
    }
    
    if (lowerKey.includes('hover')) {
      return `${selector}:hover { ${prop}: ${color} !important; }`;
    } else {
      return `${selector} { ${prop}: ${color} !important; }`;
    }
  }).join('\n');

  return <style id="theme-color-overrides">{cssRules}</style>;
}

function rgbToHex(rgb: string) {
  if (!rgb || rgb === 'transparent' || rgb === 'rgba(0, 0, 0, 0)') return null;
  const match = rgb.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*(\d+(?:\.\d+)?))?\)$/);
  if (!match) return null;
  const r = parseInt(match[1]);
  const g = parseInt(match[2]);
  const b = parseInt(match[3]);
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function getThemeColorValue(key: string, themeId: string, colorOverrides: Record<string, string>) {
  if (colorOverrides[key]) return colorOverrides[key].toUpperCase();
  
  let baseKey = key;
  if (key.startsWith('categoryCardBg-')) {
    baseKey = 'cardBg';
    if (colorOverrides[baseKey]) return colorOverrides[baseKey].toUpperCase();
  }
  if (key.startsWith('specificCategoryBg-')) {
    baseKey = 'categoryBg';
    if (colorOverrides[baseKey]) return colorOverrides[baseKey].toUpperCase();
  }
  if (key.startsWith('specificCategoryIcon-')) {
    baseKey = 'text';
    if (colorOverrides[baseKey]) return colorOverrides[baseKey].toUpperCase();
  }
  if (key === 'receiptBg') {
    baseKey = 'categoryBg';
    if (colorOverrides[baseKey]) return colorOverrides[baseKey].toUpperCase();
  }
  
  const baseTheme = THEMES[themeId as keyof typeof THEMES];
  if (!baseTheme || !baseTheme[baseKey]) return null;
  
  const cls = baseTheme[baseKey].split(' ')[0].replace(/^hover:/, '');
  const div = document.createElement('div');
  div.className = cls;
  div.style.display = 'none';
  document.body.appendChild(div);
  const style = window.getComputedStyle(div);
  let color = '';
  if (cls.startsWith('bg-')) color = style.backgroundColor;
  else if (cls.startsWith('text-')) color = style.color;
  else if (cls.startsWith('border-')) color = style.borderColor;
  document.body.removeChild(div);
  
  return rgbToHex(color);
}

export function ColorPickerTool() {
  const { setThemeOverride, colorOverrides, theme, pushColorOverrideHistory, undoColorOverride, colorOverridesHistory } = useStore();
  const currentTheme = useCurrentTheme();
  const [isActive, setIsActive] = useState(false);
  const [availableKeys, setAvailableKeys] = useState<string[]>([]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [currentColor, setCurrentColor] = useState<string | null>(null);
  const [pickerPos, setPickerPos] = useState({ x: 0, y: 0 });
  const hasSavedHistory = useRef(false);

  useEffect(() => {
    let isTabPressed = false;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        isTabPressed = true;
      }
      if (isTabPressed && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        setIsActive((prev) => !prev);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        isTabPressed = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const handleKeySelect = (key: string) => {
    setSelectedKey(key);
    const existingOverride = colorOverrides?.[key];
    const expectedHex = getThemeColorValue(key, theme, colorOverrides || {});
    setCurrentColor(existingOverride || expectedHex || '#000000');
    hasSavedHistory.current = false;
  };

  useEffect(() => {
    if (!isActive) return;

    const handleGlobalClick = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      
      const element = e.target as HTMLElement;
      
      if (element) {
        let target: HTMLElement | null = element;
        let foundKeys: string[] = [];
        
        while (target && target !== document.body) {
          const classes = Array.from(target.classList);
          const keys = classes
            .filter(c => c.startsWith('theme-'))
            .map(c => c.replace('theme-', ''))
            .filter(k => !k.toLowerCase().includes('shadow'));
            
          if (keys.length > 0) {
            foundKeys.push(...keys);
          }
          target = target.parentElement;
        }

        if (foundKeys.length > 0) {
          foundKeys = Array.from(new Set(foundKeys));
          
          let targetBgElement: HTMLElement | null = element;
          let computedBg = '';
          while (targetBgElement && targetBgElement !== document.body) {
            const bg = window.getComputedStyle(targetBgElement).backgroundColor;
            if (bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') {
              computedBg = bg;
              break;
            }
            targetBgElement = targetBgElement.parentElement;
          }
          
          const computedText = window.getComputedStyle(element).color;
          const computedBorder = window.getComputedStyle(element).borderColor;
          const hexBg = rgbToHex(computedBg);
          const hexText = rgbToHex(computedText);
          const hexBorder = rgbToHex(computedBorder);
          
          const matchedKeys = foundKeys.filter(key => {
            const expectedHex = getThemeColorValue(key, theme, colorOverrides || {});
            if (!expectedHex) return false;
            
            if (key.toLowerCase().includes('text') || key === 'muted' || key === 'primary' || key === 'subheading' || key.startsWith('specificCategoryIcon-') || key.toLowerCase().includes('hover')) {
              return expectedHex === hexText || expectedHex === hexBg || expectedHex === hexBorder;
            } else if (key.toLowerCase().includes('border')) {
              return expectedHex === hexBorder;
            } else {
              return expectedHex === hexBg;
            }
          });

          if (matchedKeys.length > 0) {
            let bestMatch = matchedKeys[0];
            const categoryCardKey = matchedKeys.find(k => k.startsWith('categoryCardBg-'));
            const specificCategoryKey = matchedKeys.find(k => k.startsWith('specificCategoryBg-'));
            const specificCategoryIconKey = matchedKeys.find(k => k.startsWith('specificCategoryIcon-'));
            const receiptBgKey = matchedKeys.find(k => k === 'receiptBg');
            const hoverKey = matchedKeys.find(k => k.toLowerCase().includes('hover'));
            
            if (hoverKey) {
              bestMatch = hoverKey;
            } else if (specificCategoryIconKey) {
              bestMatch = specificCategoryIconKey;
            } else if (receiptBgKey) {
              bestMatch = receiptBgKey;
            } else if (categoryCardKey) {
              bestMatch = categoryCardKey;
            } else if (specificCategoryKey) {
              bestMatch = specificCategoryKey;
            } else {
              const bgMatch = matchedKeys.find(k => k.toLowerCase().includes('bg'));
              if (bgMatch && matchedKeys[0].toLowerCase().includes('border')) {
                bestMatch = bgMatch;
              }
            }
            
            setAvailableKeys(foundKeys);
            setPickerPos({ x: e.clientX, y: e.clientY });
            handleKeySelect(bestMatch);
          } else {
            setAvailableKeys(foundKeys);
            setPickerPos({ x: e.clientX, y: e.clientY });
            setSelectedKey(null);
            setCurrentColor(null);
          }
        } else {
          setPickerPos(null);
          setSelectedKey(null);
          setAvailableKeys([]);
        }
      }
      
      setIsActive(false);
    };

    window.addEventListener('click', handleGlobalClick, true);

    return () => {
      window.removeEventListener('click', handleGlobalClick, true);
    };
  }, [isActive, theme, colorOverrides]);

  return (
    <>
      <div className="flex items-center gap-2">
        <button 
          onClick={() => setIsActive(!isActive)}
          className={`p-2 rounded-full border ${isActive ? currentTheme.primaryBg + ' ' + currentTheme.buttonText : currentTheme.borderLight + ' hover:' + currentTheme.categoryBg} transition-colors`}
          title="选取区域修改颜色 (Tab+C)"
        >
          <Pipette size={20} />
        </button>
        {colorOverridesHistory && colorOverridesHistory.length > 0 && (
          <button 
            onClick={() => {
              undoColorOverride();
              setSelectedKey(null);
              setAvailableKeys([]);
            }}
            className={`p-2 rounded-full border ${currentTheme.borderLight} hover:${currentTheme.categoryBg} transition-colors`}
            title="撤销上次修改"
          >
            <Undo size={20} />
          </button>
        )}
      </div>

      {isActive && (
        <style>{`
          * {
            cursor: crosshair !important;
          }
        `}</style>
      )}

      {availableKeys.length > 0 && !selectedKey && (
        <div 
          className={`fixed z-[100] ${currentTheme.cardBg} border-2 ${currentTheme.border} rounded-xl p-4 shadow-xl animate-in fade-in zoom-in-95`}
          style={{ 
            left: Math.min(pickerPos.x, window.innerWidth - 250), 
            top: Math.min(pickerPos.y + 20, window.innerHeight - 300),
            maxHeight: '300px',
            overflowY: 'auto'
          }}
        >
          <div className="flex justify-between items-center mb-3 gap-8">
            <span className={`text-sm font-bold ${currentTheme.text}`}>选择要修改的区域</span>
            <button onClick={() => setAvailableKeys([])} className={`p-1 hover:${currentTheme.categoryBg} rounded-full`}>
              <X size={16} />
            </button>
          </div>
          <div className="flex flex-col gap-1">
            {availableKeys.map(key => (
              <button
                key={key}
                onClick={() => handleKeySelect(key)}
                className={`flex items-center justify-between p-2 rounded-lg hover:${currentTheme.categoryBg} text-left transition-colors`}
              >
                <span className={`text-sm ${currentTheme.text}`}>{getThemeKeyLabel(key)}</span>
                <ChevronRight size={16} className={currentTheme.muted} />
              </button>
            ))}
          </div>
        </div>
      )}

      {selectedKey && currentColor && (
        <div 
          className={`fixed z-[100] ${currentTheme.cardBg} border-2 ${currentTheme.border} rounded-xl p-4 shadow-xl animate-in fade-in zoom-in-95`}
          style={{ 
            left: Math.min(pickerPos.x, window.innerWidth - 200), 
            top: Math.min(pickerPos.y + 20, window.innerHeight - 150) 
          }}
        >
          <div className="flex justify-between items-center mb-3 gap-8">
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setSelectedKey(null)} 
                className={`p-1 hover:${currentTheme.categoryBg} rounded-full transition-colors`} 
                title="返回列表"
              >
                <ArrowLeft size={16} className={currentTheme.text} />
              </button>
              <span className={`text-sm font-bold ${currentTheme.text}`}>
                修改 {getThemeKeyLabel(selectedKey)}
              </span>
            </div>
            <button onClick={() => { setSelectedKey(null); setAvailableKeys([]); }} className={`p-1 hover:${currentTheme.categoryBg} rounded-full`}>
              <X size={16} className={currentTheme.text} />
            </button>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-black/5 px-3 py-1.5 rounded-full border border-black/10 relative">
              <div 
                className="w-6 h-6 rounded-full border-2 border-black/20 shadow-sm cursor-pointer flex items-center justify-center overflow-hidden relative"
                style={{ backgroundColor: currentColor }}
              >
                <input
                  type="color"
                  value={currentColor}
                  onChange={(e) => {
                    if (!hasSavedHistory.current) {
                      pushColorOverrideHistory();
                      hasSavedHistory.current = true;
                    }
                    const newColor = e.target.value.toUpperCase();
                    setCurrentColor(newColor);
                    setThemeOverride(selectedKey, newColor);
                  }}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full scale-150"
                />
              </div>
              <div className="flex items-center">
                <span className={`text-[10px] font-bold opacity-50 mr-0.5 ${currentTheme.text}`}>#</span>
                <input
                  type="text"
                  maxLength={7}
                  value={currentColor.replace('#', '')}
                  onChange={(e) => {
                    if (!hasSavedHistory.current) {
                      pushColorOverrideHistory();
                      hasSavedHistory.current = true;
                    }
                    const val = e.target.value.toUpperCase().replace(/[^0-9A-F]/g, '').slice(0, 6);
                    const newColor = `#${val}`;
                    setCurrentColor(newColor);
                    if (val.length === 6) {
                      setThemeOverride(selectedKey, newColor);
                    }
                  }}
                  className={`text-[10px] font-bold uppercase bg-transparent border-none focus:outline-none w-12 p-0 ${currentTheme.text}`}
                  placeholder="FFFFFF"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
