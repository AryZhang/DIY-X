import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Part = {
  id: string;
  name: string;
  modelSpec?: string;
  lengthSpec?: string;
  category: string;
  price: number;
  imageUrl?: string;
};

export type BOMItem = {
  partId: string;
  quantity: number;
};

export type BOM = {
  id: string;
  name: string;
  description: string;
  items: BOMItem[];
};

export type ThemeKey = 'brutalist' | 'minimal' | 'midnight';

export const THEMES: Record<ThemeKey, any> = {
  brutalist: {
    id: 'brutalist',
    name: 'Brutalist',
    bg: 'bg-[#E6DFD1]',
    text: 'text-[#222222]',
    subheading: 'text-[#222222]',
    border: 'border-[#222222]',
    borderLight: 'border-[#222222]/20',
    borderDashed: 'border-[#222222]/20',
    primary: 'text-[#F0713B]',
    primaryHover: 'hover:text-[#F0713B]',
    primaryBg: 'bg-[#F0713B]',
    buttonBg: 'bg-[#222222]',
    buttonText: 'text-white',
    buttonHover: 'hover:bg-[#444444]',
    cardBg: 'bg-white',
    bomCardBg: 'bg-white',
    categoryBg: 'bg-[#F0EBE1]',
    muted: 'text-[#222222]/60',
    inputBg: 'bg-[#F7F0E6]',
    shadow: 'shadow-[8px_8px_0px_0px_rgba(34,34,34,1)]',
    shadowSm: 'shadow-[4px_4px_0px_0px_rgba(34,34,34,1)]',
    shadowSmHover: 'hover:shadow-[4px_4px_0px_0px_rgba(34,34,34,1)]',
    shadowHover: 'hover:shadow-[12px_12px_0px_0px_rgba(34,34,34,1)]',
    bomCardHover: 'hover:bg-[#F7F0E6]',
  },
  minimal: {
    id: 'minimal',
    name: 'Minimal',
    bg: 'bg-slate-50',
    text: 'text-slate-900',
    subheading: 'text-slate-900',
    border: 'border-slate-200',
    borderLight: 'border-slate-100',
    borderDashed: 'border-slate-200 border-dashed',
    primary: 'text-indigo-600',
    primaryHover: 'hover:text-indigo-600',
    primaryBg: 'bg-indigo-600',
    buttonBg: 'bg-indigo-600',
    buttonText: 'text-white',
    buttonHover: 'hover:bg-indigo-700',
    cardBg: 'bg-white',
    bomCardBg: 'bg-white',
    categoryBg: 'bg-slate-100',
    muted: 'text-slate-500',
    inputBg: 'bg-white',
    shadow: 'shadow-xl shadow-slate-200/50',
    shadowSm: 'shadow-md shadow-slate-200/50',
    shadowSmHover: 'hover:shadow-lg hover:shadow-slate-200/50',
    shadowHover: 'hover:shadow-2xl hover:shadow-slate-300/50',
    bomCardHover: 'hover:bg-slate-50',
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight',
    bg: 'bg-slate-950',
    text: 'text-slate-50',
    subheading: 'text-slate-50',
    border: 'border-slate-800',
    borderLight: 'border-slate-900',
    borderDashed: 'border-slate-800 border-dashed',
    primary: 'text-emerald-400',
    primaryHover: 'hover:text-emerald-400',
    primaryBg: 'bg-emerald-400',
    buttonBg: 'bg-emerald-500',
    buttonText: 'text-white',
    buttonHover: 'hover:bg-emerald-600',
    cardBg: 'bg-slate-900',
    bomCardBg: 'bg-slate-900',
    categoryBg: 'bg-slate-800',
    muted: 'text-slate-400',
    inputBg: 'bg-slate-900',
    shadow: 'shadow-2xl shadow-black',
    shadowSm: 'shadow-lg shadow-black',
    shadowSmHover: 'hover:shadow-xl hover:shadow-black',
    shadowHover: 'hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)]',
    bomCardHover: 'hover:bg-slate-800/50',
  }
};

type AppState = {
  parts: Part[];
  boms: BOM[];
  categories: string[];
  theme: ThemeKey;
  libraryDescription: string;
  bomListDescription: string;
  setTheme: (theme: ThemeKey) => void;
  setLibraryDescription: (desc: string) => void;
  setBomListDescription: (desc: string) => void;
  addPart: (part: Omit<Part, 'id'>) => void;
  updatePart: (id: string, part: Partial<Part>) => void;
  deletePart: (id: string) => void;
  addBOM: (bom: Omit<BOM, 'id' | 'items'>) => void;
  updateBOM: (id: string, bom: Partial<BOM>) => void;
  deleteBOM: (id: string) => void;
  updateBOMItemQuantity: (bomId: string, partId: string, quantity: number) => void;
  addPartToBOM: (bomId: string, partId: string, quantity: number) => void;
  removePartFromBOM: (bomId: string, partId: string) => void;
  reorderBOMItems: (bomId: string, activeId: string, overId: string) => void;
  reorderCategories: (oldIndex: number, newIndex: number) => void;
  renameCategory: (oldName: string, newName: string) => void;
  reorderParts: (activeId: string, overId: string) => void;
  movePartToCategory: (partId: string, targetCategory: string) => void;
  categoryIcons?: Record<string, string>;
  colorOverrides: Record<string, string>;
  colorOverridesHistory: Record<string, string>[];
  setThemeOverride: (key: string, newColor: string) => void;
  pushColorOverrideHistory: () => void;
  undoColorOverride: () => void;
  setCategoryIcon: (category: string, iconName: string) => void;
  addCategory: (name: string) => void;
  deleteCategory: (name: string) => void;
};

const CARD_COLORS = ['#EAAAC3', '#F0713B', '#FFFFFF', '#E6DFD1'];

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'brutalist',
      libraryDescription: 'Manage all your DIY parts and inventory.',
      bomListDescription: 'Create and manage parts lists for your DIY projects.',
      setTheme: (theme) => set({ theme }),
      setLibraryDescription: (libraryDescription) => set({ libraryDescription }),
      setBomListDescription: (bomListDescription) => set({ bomListDescription }),
      categories: ['Structural', 'Transmission', 'Hardware', 'Tools', 'Microcontrollers', 'Motors', 'Electronic Components'],
      colorOverrides: {},
      colorOverridesHistory: [],
      setThemeOverride: (key, newColor) => set((state) => ({
        colorOverrides: {
          ...(state.colorOverrides || {}),
          [key]: newColor.toUpperCase()
        }
      })),
      pushColorOverrideHistory: () => set((state) => ({
        colorOverridesHistory: [...(state.colorOverridesHistory || []), state.colorOverrides || {}]
      })),
      undoColorOverride: () => set((state) => {
        const history = state.colorOverridesHistory || [];
        if (history.length === 0) return state;
        const newHistory = [...history];
        const previousOverrides = newHistory.pop() || {};
        return {
          colorOverrides: previousOverrides,
          colorOverridesHistory: newHistory
        };
      }),
      parts: [
        { id: 'p1', name: 'Stainless Steel Column', modelSpec: 'OD 19.8mm', lengthSpec: '100mm', category: 'Structural', price: 8.00 },
        { id: 'p2', name: 'Flat Outer Race Bearing', modelSpec: 'CK004 ID 20mm OD 42mm', category: 'Transmission', price: 3.00 },
        { id: 'p3', name: 'Non-standard Bearing', modelSpec: '16004-ZZ ID 20mm OD 42mm', category: 'Transmission', price: 3.00 },
        { id: 'p4', name: 'Aluminum Alloy Fixing Ring', modelSpec: 'ID 20mm OD 40mm', lengthSpec: '12mm Thick', category: 'Hardware', price: 6.00 },
        { id: 'p5', name: 'Gap Spacer', modelSpec: 'ID 20mm OD 35mm', lengthSpec: '0.3mm Thick', category: 'Hardware', price: 0.50 },
        { id: 'p6', name: 'Motorcycle Multi-function Clamp', modelSpec: 'ID 42mm, M6 + M8 Holes', category: 'Hardware', price: 10.00 },
        { id: 'p7', name: '12.9 Grade High Strength Screw', modelSpec: 'M6', lengthSpec: '40mm', category: 'Hardware', price: 0.50 },
        { id: 'p8', name: 'Large Counterweight', modelSpec: 'Dia 50mm 1.2KG M8 Hole', lengthSpec: '80mm Long', category: 'Structural', price: 15.00 },
        { id: 'p9', name: 'Vertical Swivel Base', modelSpec: 'T-Clamp + Flange + 1/4 Screw + Nut', category: 'Structural', price: 15.00 },
        { id: 'p10', name: 'Acrylic Shooting Table', modelSpec: 'Black Matte Dia 20cm 1/4 Hole', category: 'Structural', price: 8.00 },
        { id: 'p11', name: 'Chrome Plated Internal Thread Shaft', modelSpec: 'OD 20mm M8+M8', lengthSpec: '20cm*1', category: 'Structural', price: 15.00 },
        { id: 'p12', name: 'Custom Carbon Fiber Rod', modelSpec: 'OD 20mm M8+3/8', lengthSpec: '20cm*1 20cm*1', category: 'Structural', price: 40.00 },
        { id: 'p13', name: 'Full Thread Screw', modelSpec: 'M8', lengthSpec: '25mm', category: 'Hardware', price: 1.00 },
        { id: 'p14', name: 'Tool Kit', modelSpec: 'Wrenches (M2.5-M10) + Screws', category: 'Tools', price: 2.00 },
        { id: 'p15', name: '2020 Aluminum Profile - Sandblasted Black', modelSpec: '2020', lengthSpec: '400mm*1 190mm*2', category: 'Structural', price: 15.00 },
        { id: 'p16', name: 'Stainless Steel Connection Plate', modelSpec: '2020-Cross', category: 'Hardware', price: 3.00 },
        { id: 'p17', name: 'Vertical Corner Piece', modelSpec: '2020-Two Hole', category: 'Hardware', price: 4.00 },
        { id: 'p18', name: 'Foot Fixing Piece', modelSpec: '2020-Half Round', category: 'Hardware', price: 8.00 },
        { id: 'p19', name: 'Button Head Hex Screw', modelSpec: 'M5 / M6', lengthSpec: '8mm*14 10mm*8 14mm*4', category: 'Hardware', price: 3.00 },
        { id: 'p20', name: 'Slider Nut', modelSpec: '2020-M5*22 2020-M6*4', category: 'Hardware', price: 2.00 },
        { id: 'p21', name: 'Washer', modelSpec: 'M6x10x1mm*4 M10x18x1.5mm*1', category: 'Hardware', price: 0.10 },
        { id: 'p22', name: 'Guide Shaft Support', modelSpec: '20mm', category: 'Hardware', price: 9.90 },
        { id: 'p23', name: 'Imperial Screw', modelSpec: '3/8-16 or 1/4-20', lengthSpec: '1-1/2', category: 'Hardware', price: 1.00 },
        { id: 'p24', name: 'Flange Disc', modelSpec: '3/8-16', category: 'Hardware', price: 3.00 },
        { id: 'p25', name: 'Aluminum Reducer Sleeve', modelSpec: '16 to 20', category: 'Hardware', price: 1.00 },
        { id: 'p26', name: 'Nut', modelSpec: '3/8 Through Hole', category: 'Hardware', price: 1.00 },
        { id: 'p27', name: 'Rubber Foot Pad', modelSpec: 'M6x32x20', lengthSpec: '15mm Screw', category: 'Hardware', price: 2.40 },
        { id: 'p28', name: 'Hex Nut', modelSpec: 'M6', category: 'Hardware', price: 1.00 },
      ],
      boms: [
        { 
          id: 'bom1', 
          name: 'Orbital Shooting Device', 
          description: 'Includes column, bearings, counterweights, etc.', 
          items: [
            { partId: 'p1', quantity: 1 },
            { partId: 'p2', quantity: 1 },
            { partId: 'p3', quantity: 1 },
            { partId: 'p4', quantity: 3 },
            { partId: 'p5', quantity: 1 },
            { partId: 'p6', quantity: 1 },
            { partId: 'p7', quantity: 2 },
            { partId: 'p8', quantity: 1 },
            { partId: 'p9', quantity: 1 },
            { partId: 'p10', quantity: 1 },
            { partId: 'p11', quantity: 1 },
            { partId: 'p12', quantity: 1 },
            { partId: 'p13', quantity: 2 },
            { partId: 'p14', quantity: 1 },
          ] 
        },
        { 
          id: 'bom2', 
          name: 'Cross Base', 
          description: '2020 Aluminum Profile Cross Base', 
          items: [
            { partId: 'p15', quantity: 3 },
            { partId: 'p16', quantity: 1 },
            { partId: 'p17', quantity: 4 },
            { partId: 'p18', quantity: 4 },
            { partId: 'p19', quantity: 26 },
            { partId: 'p20', quantity: 26 },
            { partId: 'p21', quantity: 5 },
            { partId: 'p22', quantity: 1 },
            { partId: 'p23', quantity: 1 },
            { partId: 'p24', quantity: 1 },
            { partId: 'p25', quantity: 1 },
            { partId: 'p26', quantity: 1 },
            { partId: 'p27', quantity: 4 },
            { partId: 'p28', quantity: 4 },
          ] 
        }
      ],
      addPart: (part) => set((state) => {
        const cats = state.categories || [];
        const newCategories = cats.includes(part.category) ? cats : [...cats, part.category];
        return {
          parts: [...state.parts, { ...part, id: Math.random().toString(36).substring(2, 9) }],
          categories: newCategories
        };
      }),
      updatePart: (id, updatedPart) => set((state) => {
        const cats = state.categories || [];
        const newParts = state.parts.map(p => p.id === id ? { ...p, ...updatedPart } : p);
        const newCategories = updatedPart.category && !cats.includes(updatedPart.category)
          ? [...cats, updatedPart.category]
          : cats;
        return { parts: newParts, categories: newCategories };
      }),
      deletePart: (id) => set((state) => ({
        parts: state.parts.filter(p => p.id !== id),
        boms: state.boms.map(bom => ({ ...bom, items: bom.items.filter(item => item.partId !== id) }))
      })),
      addBOM: (bom) => set((state) => ({
        boms: [...state.boms, { ...bom, id: Math.random().toString(36).substring(2, 9), items: [] }]
      })),
      updateBOM: (id, updatedBOM) => set((state) => ({
        boms: state.boms.map(b => b.id === id ? { ...b, ...updatedBOM } : b)
      })),
      deleteBOM: (id) => set((state) => ({
        boms: state.boms.filter(b => b.id !== id)
      })),
      updateBOMItemQuantity: (bomId, partId, quantity) => set((state) => ({
        boms: state.boms.map(b => b.id === bomId ? {
          ...b,
          items: b.items.map(i => i.partId === partId ? { ...i, quantity: Math.max(0, quantity) } : i)
        } : b)
      })),
      addPartToBOM: (bomId, partId, quantity) => set((state) => {
        const bom = state.boms.find(b => b.id === bomId);
        if (!bom) return state;
        const existingItem = bom.items.find(i => i.partId === partId);
        let newItems;
        if (existingItem) {
          newItems = bom.items.map(i => i.partId === partId ? { ...i, quantity: i.quantity + quantity } : i);
        } else {
          newItems = [...bom.items, { partId, quantity }];
        }
        return {
          boms: state.boms.map(b => b.id === bomId ? { ...b, items: newItems } : b)
        };
      }),
      removePartFromBOM: (bomId, partId) => set((state) => ({
        boms: state.boms.map(b => b.id === bomId ? { ...b, items: b.items.filter(i => i.partId !== partId) } : b)
      })),
      reorderBOMItems: (bomId, activeId, overId) => set((state) => {
        const bomIndex = state.boms.findIndex(b => b.id === bomId);
        if (bomIndex === -1) return state;
        
        const bom = state.boms[bomIndex];
        const oldIndex = bom.items.findIndex(i => i.partId === activeId);
        const newIndex = bom.items.findIndex(i => i.partId === overId);
        
        if (oldIndex !== -1 && newIndex !== -1) {
          const newItems = [...bom.items];
          const [moved] = newItems.splice(oldIndex, 1);
          newItems.splice(newIndex, 0, moved);
          
          return {
            boms: state.boms.map(b => b.id === bomId ? { ...b, items: newItems } : b)
          };
        }
        return state;
      }),
      reorderCategories: (oldIndex, newIndex) => set((state) => {
        const newCategories = [...(state.categories || [])];
        const [moved] = newCategories.splice(oldIndex, 1);
        newCategories.splice(newIndex, 0, moved);
        return { categories: newCategories };
      }),
      reorderParts: (activeId, overId) => set((state) => {
        const oldIndex = state.parts.findIndex(p => p.id === activeId);
        const newIndex = state.parts.findIndex(p => p.id === overId);
        
        if (oldIndex !== -1 && newIndex !== -1) {
          const newParts = [...state.parts];
          const [moved] = newParts.splice(oldIndex, 1);
          
          // Update category if moving between categories
          const overPart = state.parts[newIndex];
          if (moved.category !== overPart.category) {
            moved.category = overPart.category;
          }
          
          newParts.splice(newIndex, 0, moved);
          return { parts: newParts };
        }
        return state;
      }),
      movePartToCategory: (partId, targetCategory) => set((state) => {
        const partIndex = state.parts.findIndex(p => p.id === partId);
        if (partIndex === -1) return state;
        
        const newParts = [...state.parts];
        const [moved] = newParts.splice(partIndex, 1);
        moved.category = targetCategory;
        
        // Find the last index of a part in the target category
        let lastIndex = -1;
        for (let i = newParts.length - 1; i >= 0; i--) {
          if (newParts[i].category === targetCategory) {
            lastIndex = i;
            break;
          }
        }
        
        if (lastIndex !== -1) {
          // Insert after the last part of the target category
          newParts.splice(lastIndex + 1, 0, moved);
        } else {
          // If category is empty, just push to the end
          newParts.push(moved);
        }
        
        const cats = state.categories || [];
        const newCategories = !cats.includes(targetCategory)
          ? [...cats, targetCategory]
          : cats;
          
        return { parts: newParts, categories: newCategories };
      }),
      renameCategory: (oldName, newName) => set((state) => {
        const cats = state.categories || [];
        if (cats.includes(newName) && oldName !== newName) return state;

        const newIcons = { ...(state.categoryIcons || {}) };
        if (newIcons[oldName]) {
          newIcons[newName] = newIcons[oldName];
          delete newIcons[oldName];
        }

        const newOverrides = { ...(state.colorOverrides || {}) };
        const oldKey = `categoryCardBg-${oldName.replace(/\s+/g, '-')}`;
        const newKey = `categoryCardBg-${newName.replace(/\s+/g, '-')}`;
        if (newOverrides[oldKey]) {
          newOverrides[newKey] = newOverrides[oldKey];
          delete newOverrides[oldKey];
        }

        return {
          categories: cats.map(c => c === oldName ? newName : c),
          parts: state.parts.map(p => p.category === oldName ? { ...p, category: newName } : p),
          categoryIcons: newIcons,
          colorOverrides: newOverrides
        };
      }),
      setCategoryIcon: (category, iconName) => set((state) => ({
        categoryIcons: {
          ...(state.categoryIcons || {}),
          [category]: iconName
        }
      })),
      addCategory: (name) => set((state) => {
        const cats = state.categories || [];
        if (cats.includes(name)) return state;
        return { categories: [...cats, name] };
      }),
      deleteCategory: (name) => set((state) => {
        const cats = state.categories || [];
        const newCats = cats.filter(c => c !== name);
        const newIcons = { ...(state.categoryIcons || {}) };
        delete newIcons[name];
        
        const newOverrides = { ...(state.colorOverrides || {}) };
        const key = `categoryCardBg-${name.replace(/\s+/g, '-')}`;
        if (newOverrides[key]) {
          delete newOverrides[key];
        }

        // If 'Uncategorized' doesn't exist, add it
        const finalCats = newCats.includes('Uncategorized') ? newCats : [...newCats, 'Uncategorized'];
        
        return { 
          categories: finalCats,
          categoryIcons: newIcons,
          colorOverrides: newOverrides,
          parts: state.parts.map(p => p.category === name ? { ...p, category: 'Uncategorized' } : p)
        };
      })
    }),
    {
      name: 'diy-parts-storage-v3',
    }
  )
);

export function useCurrentTheme() {
  const themeId = useStore(state => state.theme);
  const baseTheme = THEMES[themeId] || THEMES.brutalist;
  const currentTheme = { ...baseTheme };
  Object.keys(baseTheme).forEach(key => {
    if (key !== 'id' && key !== 'name') {
      currentTheme[key] = `${baseTheme[key]} theme-${key}`;
    }
  });
  return currentTheme;
}
