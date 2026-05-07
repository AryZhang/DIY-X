import React, { useState, memo, useCallback } from 'react';
import { useStore, useCurrentTheme } from '../store';
import { 
  Plus, 
  Trash2, 
  Cpu, 
  Wrench, 
  Zap, 
  Box, 
  GripVertical, 
  Pencil, 
  Check, 
  X, 
  Palette,
  Settings,
  Nut,
  Activity,
  Layers,
  Hammer,
  Circle,
  Package,
  MoreVertical,
  Cog,
  Plug,
  Battery,
  Thermometer,
  Gauge,
  Scissors,
  Shield,
  Microchip,
  Radio,
  HardDrive,
  Monitor,
  Speaker,
  Camera,
  Lightbulb,
  Fan,
  Wind,
  Disc,
  Hexagon,
  Hash,
  Link2,
  Pin,
  Construction,
  Component,
  Minus,
  Image as ImageIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  DragEndEvent,
  DragStartEvent,
  DragOverEvent,
  DragOverlay,
  closestCorners,
  defaultDropAnimationSideEffects
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  rectSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

export const CATEGORY_ICONS = {
  'Settings': Settings,
  'Box': Box,
  'Nut': Nut,
  'Wrench': Wrench,
  'Cpu': Cpu,
  'Zap': Zap,
  'Activity': Activity,
  'Layers': Layers,
  'Hammer': Hammer,
  'Circle': Circle,
  'Package': Package,
  'Cog': Cog,
  'Plug': Plug,
  'Battery': Battery,
  'Thermometer': Thermometer,
  'Gauge': Gauge,
  'Scissors': Scissors,
  'Shield': Shield,
  'Microchip': Microchip,
  'Radio': Radio,
  'HardDrive': HardDrive,
  'Monitor': Monitor,
  'Speaker': Speaker,
  'Camera': Camera,
  'Lightbulb': Lightbulb,
  'Fan': Fan,
  'Wind': Wind,
  'Disc': Disc,
  'Hexagon': Hexagon,
  'Hash': Hash,
  'Link2': Link2,
  'Pin': Pin,
  'Construction': Construction,
  'Component': Component,
  'Minus': Minus,
  'Plus': Plus
};

const ConfirmModal = ({ 
  isOpen, 
  title, 
  message, 
  onConfirm, 
  onCancel 
}: { 
  isOpen: boolean; 
  title: string; 
  message: string; 
  onConfirm: () => void; 
  onCancel: () => void; 
}) => {
  const currentTheme = useCurrentTheme();
  if (!isOpen) return null;
  return (
    <div className={`fixed inset-0 bg-black/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200`} onPointerDown={(e) => e.stopPropagation()}>
      <div className={`${currentTheme.cardBg} border-2 ${currentTheme.border} rounded-3xl p-8 w-full max-w-sm ${currentTheme.shadow}`}>
        <h2 className={`text-xl font-bold mb-2 ${currentTheme.text}`}>{title}</h2>
        <p className={`${currentTheme.muted} mb-8 text-sm`}>{message}</p>
        <div className="flex gap-4">
          <button
            onClick={onCancel}
            className={`flex-1 border-2 ${currentTheme.border} ${currentTheme.text} px-4 py-2.5 rounded-full font-bold hover:${currentTheme.categoryBg} transition-colors text-sm`}
          >
            取消
          </button>
          <button
            onClick={onConfirm}
            className={`flex-1 bg-red-500 text-white px-4 py-2.5 rounded-full font-bold hover:bg-red-600 transition-colors border-2 ${currentTheme.border} text-sm`}
          >
            确认删除
          </button>
        </div>
      </div>
    </div>
  );
};

const PartCard = memo(({ 
  part, 
  isDragging = false, 
  isOverlay = false,
  onEdit, 
  onDelete 
}: {
  part: any;
  isDragging?: boolean;
  isOverlay?: boolean;
  onEdit?: (id: string, data: any) => void;
  onDelete?: (id: string) => void;
}) => {
  const { categoryIcons } = useStore();
  const currentTheme = useCurrentTheme();
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({ 
    name: part.name, 
    modelSpec: part.modelSpec || part.spec || '', 
    lengthSpec: part.lengthSpec || '', 
    price: part.price,
    imageUrl: part.imageUrl || ''
  });

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const TARGET_SIZE = 150; // Use 150x150 for high quality but small file size
          canvas.width = TARGET_SIZE;
          canvas.height = TARGET_SIZE;
          const ctx = canvas.getContext('2d');
          
          if (ctx) {
            // Fill background in case of transparency
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, TARGET_SIZE, TARGET_SIZE);
            
            // Calculate 1:1 crop
            const size = Math.min(img.width, img.height);
            const startX = (img.width - size) / 2;
            const startY = (img.height - size) / 2;
            
            // Draw image
            ctx.drawImage(img, startX, startY, size, size, 0, 0, TARGET_SIZE, TARGET_SIZE);
            
            // Export compressed base64
            const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
            setEditData({ ...editData, imageUrl: compressedDataUrl });
          }
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = () => {
    onEdit?.(part.id, editData);
    setIsEditing(false);
  };

  const IconComponent = part.category && categoryIcons?.[part.category] ? CATEGORY_ICONS[categoryIcons[part.category] as keyof typeof CATEGORY_ICONS] : null;

  return (
    <div
      className={`rounded-2xl p-4 flex flex-col h-48 border-2 transition-all duration-500 relative overflow-hidden shadow-sm ${currentTheme.cardBg} theme-categoryCardBg-${(part.category || '').replace(/\s+/g, '-')}
        ${isOverlay ? `shadow-2xl scale-105 z-50 ${currentTheme.border} cursor-grabbing` : `border-transparent hover:${currentTheme.border} hover:${currentTheme.shadowSm} cursor-grab`}
        ${isDragging && !isOverlay ? 'opacity-30' : 'opacity-100'}
      `}
    >
      {isEditing ? (
        <div 
          className={`flex flex-col h-full z-10 ${currentTheme.cardBg}/50 backdrop-blur-md absolute inset-0 p-3 pointer-events-auto overflow-y-auto [&::-webkit-scrollbar]:hidden`} 
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
           <div className={`flex items-center ${currentTheme.cardBg}/90 border-2 ${currentTheme.border} rounded px-1.5 py-0.5 mb-1 shrink-0`}>
             <span className={`text-[10px] font-bold shrink-0 ${currentTheme.text}`}>名称:</span>
             <input value={editData.name} onChange={e => setEditData({...editData, name: e.target.value})} className={`text-xs font-bold bg-transparent outline-none w-full min-w-0 ${currentTheme.text}`} placeholder="必填" />
           </div>
           <div className={`flex items-center ${currentTheme.cardBg}/90 border-2 ${currentTheme.border} rounded px-1.5 py-0.5 mb-1 shrink-0`}>
             <span className={`text-[10px] font-bold shrink-0 ${currentTheme.text}`}>型号:</span>
             <input value={editData.modelSpec} onChange={e => setEditData({...editData, modelSpec: e.target.value})} className={`text-[10px] bg-transparent outline-none w-full min-w-0 ${currentTheme.text}`} placeholder="选填" />
           </div>
           <div className={`flex items-center ${currentTheme.cardBg}/90 border-2 ${currentTheme.border} rounded px-1.5 py-0.5 mb-1 shrink-0`}>
             <span className={`text-[10px] font-bold shrink-0 ${currentTheme.text}`}>规格:</span>
             <input value={editData.lengthSpec} onChange={e => setEditData({...editData, lengthSpec: e.target.value})} className={`text-[10px] bg-transparent outline-none w-full min-w-0 ${currentTheme.text}`} placeholder="选填" />
           </div>
           <div className={`flex items-center justify-between ${currentTheme.cardBg}/90 border-2 ${currentTheme.border} rounded px-1.5 py-0.5 mb-1 shrink-0`}>
             <span className={`text-[10px] font-bold shrink-0 ${currentTheme.text}`}>参考:</span>
             <label className={`cursor-pointer flex items-center gap-1 ${currentTheme.text} hover:opacity-70 transition-opacity`}>
               <ImageIcon size={12} />
               <span className="text-[10px]">{editData.imageUrl ? '已上传' : '上传'}</span>
               <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
             </label>
             {editData.imageUrl && (
               <button onClick={() => setEditData({...editData, imageUrl: ''})} className="ml-1 text-red-500 hover:text-red-700">
                 <X size={12} />
               </button>
             )}
           </div>
           <div className={`flex items-center ${currentTheme.cardBg}/90 border-2 ${currentTheme.border} rounded px-1.5 py-0.5 mb-2 shrink-0`}>
             <span className={`text-[10px] font-bold shrink-0 ${currentTheme.text}`}>价格:</span>
             <input type="number" value={editData.price} onChange={e => setEditData({...editData, price: +e.target.value})} className={`text-[10px] bg-transparent outline-none w-full min-w-0 ${currentTheme.text}`} placeholder="0.00" />
           </div>
           <div className="flex gap-1 mt-auto shrink-0">
             <button onClick={handleSave} className={`flex-1 bg-[#10B981] text-white rounded py-1 text-xs font-bold border-2 ${currentTheme.border} hover:bg-[#059669] transition-colors`}>保存</button>
             <button onClick={() => setIsEditing(false)} className={`flex-1 bg-[#EF4444] text-white rounded py-1 text-xs font-bold border-2 ${currentTheme.border} hover:bg-[#DC2626] transition-colors`}>取消</button>
           </div>
        </div>
      ) : (
        <div className="flex flex-col h-full pointer-events-none">
          <div className={`${currentTheme.text} flex justify-between items-start mb-2`}>
            {IconComponent && (
              <div className={`theme-specificCategoryIcon-${(part.category || '').replace(/\s+/g, '-')}`}>
                <IconComponent size={20} strokeWidth={2} />
              </div>
            )}
          </div>
          
          <div className={`mb-3 ${currentTheme.text}`}>
            <h3 className="text-base font-bold leading-tight mb-1.5 line-clamp-2">{part.name}</h3>
            <div className="flex flex-col gap-0.5">
              {(part.modelSpec || part.spec) && <p className="text-xs font-medium opacity-80 line-clamp-1">{part.modelSpec || part.spec}</p>}
              {part.lengthSpec && <p className="text-xs font-medium opacity-80 line-clamp-1">{part.lengthSpec}</p>}
            </div>
          </div>

          <div className={`mt-auto flex justify-between items-end ${currentTheme.text}`}>
            <div>
              <p className="text-lg font-black tracking-tight">¥{part.price.toFixed(2)}</p>
            </div>
            {part.imageUrl && (
              <div className="w-[50px] h-[50px] rounded-lg border border-black/10 overflow-hidden shrink-0 ml-2 block z-10 self-end -translate-y-[5px]">
                <img 
                  src={part.imageUrl} 
                  alt={part.name} 
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>

          {!isOverlay && (
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-0.5 pointer-events-auto">
              <button onClick={(e) => { e.stopPropagation(); setIsEditing(true); }} className={`p-1.5 ${currentTheme.muted} hover:${currentTheme.text} hover:${currentTheme.categoryBg} rounded-lg transition-colors`}>
                <Pencil size={14} />
              </button>
              <button onClick={(e) => { e.stopPropagation(); onDelete?.(part.id); }} className={`p-1.5 ${currentTheme.muted} hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors`}>
                <Trash2 size={14} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
});

const SortablePart = memo(({ part, onEdit, onDelete }: {
  part: any;
  onEdit: (id: string, data: any) => void;
  onDelete: (id: string) => void;
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: part.id,
    data: { type: 'Part', category: part.category }
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners} className="group">
      <PartCard 
        part={part} 
        isDragging={isDragging} 
        onEdit={onEdit} 
        onDelete={onDelete} 
      />
    </div>
  );
});

const SortableCategory = memo(({ category, parts, icon, onEdit, onIconChange, onDelete, onEditPart, onDeletePart, onAddPart }: { 
  category: string, 
  parts: any[], 
  icon?: string,
  onEdit: (oldName: string, newName: string) => void,
  onIconChange: (category: string, icon: string) => void,
  onDelete: (category: string) => void,
  onEditPart: (id: string, data: any) => void,
  onDeletePart: (id: string) => void,
  onAddPart: (category: string) => void
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ 
    id: category,
    data: { type: 'Category' }
  });
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(category);
  const [showIconPicker, setShowIconPicker] = useState(false);
  const { deletePart } = useStore();
  const currentTheme = useCurrentTheme();

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    zIndex: isDragging ? 50 : (showIconPicker ? 40 : 1),
    opacity: isDragging ? 0.3 : 1,
  };

  const handleSave = () => {
    if (editName.trim() && editName !== category) {
      onEdit(category, editName.trim());
    }
    setIsEditing(false);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditName(category);
  };

  const CategoryIcon = icon ? CATEGORY_ICONS[icon as keyof typeof CATEGORY_ICONS] : null;

  return (
    <div 
      ref={setNodeRef} 
      {...attributes}
      {...listeners}
      style={style} 
      className={`p-4 sm:p-5 rounded-2xl border-2 ${currentTheme.borderDashed} relative cursor-grab active:cursor-grabbing group/category ${currentTheme.categoryBg} theme-specificCategoryBg-${(category || '').replace(/\s+/g, '-')}`}
    >
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3 flex-1 pointer-events-auto">
          <div className="relative" onPointerDown={(e) => e.stopPropagation()}>
            <button 
              onClick={() => setShowIconPicker(!showIconPicker)}
              className={`p-2 rounded-xl transition-colors hover:bg-black/5 ${showIconPicker ? 'bg-black/10' : 'bg-black/5'} ${currentTheme.text} theme-specificCategoryIcon-${(category || '').replace(/\s+/g, '-')}`}
            >
              {CategoryIcon ? <CategoryIcon size={20} /> : <Package size={20} />}
            </button>
            
            {showIconPicker && (
              <div className={`absolute top-full left-0 mt-2 ${currentTheme.cardBg} border-2 ${currentTheme.border} rounded-2xl p-3 shadow-xl z-50 grid grid-cols-4 gap-2 min-w-[160px]`}>
                {Object.entries(CATEGORY_ICONS).map(([name, Icon]) => (
                  <button
                    key={name}
                    onClick={() => {
                      onIconChange(category, name);
                      setShowIconPicker(false);
                    }}
                    className={`p-2 rounded-lg hover:bg-black/5 transition-colors ${icon === name ? 'bg-black/10' : ''} ${currentTheme.text}`}
                  >
                    <Icon size={18} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {isEditing ? (
            <div className="flex items-center gap-2 flex-1 flex-wrap">
              <input
                autoFocus
                value={editName}
                onChange={e => setEditName(e.target.value)}
                onKeyDown={e => {
                  e.stopPropagation();
                  if (e.key === 'Enter') handleSave();
                }}
                onPointerDown={(e) => e.stopPropagation()}
                className={`text-xl font-bold bg-transparent border-b-2 ${currentTheme.border} focus:outline-none px-1 py-0.5 ${currentTheme.text} w-full max-w-[160px]`}
              />

              <button onClick={handleSave} className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors"><Check size={18} /></button>
              <button onClick={handleCancel} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"><X size={18} /></button>
            </div>
          ) : (
            <div className="flex items-center gap-2 flex-1 group">
              <h2 className={`text-xl font-bold ${currentTheme.subheading}`}>{category}</h2>
              <span className={`text-xs font-bold bg-black/10 ${currentTheme.subheading} px-2 py-0.5 rounded-full`}>{parts.length}</span>
              <button onClick={(e) => { e.stopPropagation(); setIsEditing(true); }} className={`p-1.5 ${currentTheme.muted} hover:${currentTheme.text} hover:bg-black/5 rounded-lg opacity-0 group-hover:opacity-100 transition-all`}>
                <Pencil size={16} />
              </button>
              {category !== 'Uncategorized' && (
                <button 
                  onClick={(e) => { e.stopPropagation(); onDelete(category); }} 
                  className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          )}
        </div>
        
        <button
          onClick={(e) => { e.stopPropagation(); onAddPart(category); }}
          className={`p-2 ${currentTheme.buttonBg} ${currentTheme.buttonText} rounded-full ${currentTheme.buttonHover} transition-colors shadow-sm flex items-center gap-1 px-3 pointer-events-auto`}
        >
          <Plus size={16} />
          <span className="text-xs font-bold">添加</span>
        </button>
      </div>

      <SortableContext items={parts.map(p => p.id)} strategy={rectSortingStrategy}>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {parts.map(part => (
            <SortablePart 
              key={part.id} 
              part={part} 
              onEdit={onEditPart} 
              onDelete={onDeletePart} 
            />
          ))}
          {parts.length === 0 && (
            <div className="col-span-full py-8 text-center text-[#222222]/40 text-sm font-medium border-2 border-dashed border-[#222222]/10 rounded-2xl">
              此分类下暂无零件
            </div>
          )}
        </div>
      </SortableContext>
    </div>
  );
});

export default function PartsLibrary() {
  const { parts, categories, categoryIcons, addPart, updatePart, deletePart, reorderCategories, reorderParts, renameCategory, setCategoryIcon, addCategory, deleteCategory, libraryDescription, setLibraryDescription } = useStore();
  const currentTheme = useCurrentTheme();
  const [isAdding, setIsAdding] = useState(false);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newPart, setNewPart] = useState({ name: '', modelSpec: '', lengthSpec: '', category: '', price: 0 });
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeType, setActiveType] = useState<'Category' | 'Part' | null>(null);

  const [isEditingDesc, setIsEditingDesc] = useState(false);
  const [editedDesc, setEditedDesc] = useState(libraryDescription);

  const handleSaveDesc = () => {
    setLibraryDescription(editedDesc);
    setIsEditingDesc(false);
  };

  const handleCancelDesc = () => {
    setEditedDesc(libraryDescription);
    setIsEditingDesc(false);
  };
  
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  const handleDeleteCategory = (category: string) => {
    setConfirmModal({
      isOpen: true,
      title: '删除分类',
      message: `您确定要删除分类 "${category}" 吗？该分类下的零件将被移动到 "未分类"。`,
      onConfirm: () => {
        deleteCategory(category);
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const handleDeletePart = (id: string) => {
    const part = parts.find(p => p.id === id);
    setConfirmModal({
      isOpen: true,
      title: '删除零件',
      message: `您确定要删除零件 "${part?.name || '该零件'}" 吗？此操作无法撤销。`,
      onConfirm: () => {
        deletePart(id);
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCategoryName.trim()) {
      addCategory(newCategoryName.trim());
      setNewCategoryName('');
      setIsAddingCategory(false);
    }
  };

  // Ensure all categories from parts are included in case they are missing from the store's categories array
  const allCategories = Array.from(new Set([...(categories || []), ...parts.map(p => p.category)]));
  const displayCategories = allCategories.sort((a, b) => {
    const indexA = (categories || []).indexOf(a);
    const indexB = (categories || []).indexOf(b);
    if (indexA !== -1 && indexB !== -1) return indexA - indexB;
    if (indexA !== -1) return -1;
    if (indexB !== -1) return 1;
    return a.localeCompare(b);
  });

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 3, // Reduced distance for better responsiveness
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
    setActiveType(event.active.data.current?.type);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    if (activeId === overId) return;

    const activeType = active.data.current?.type;
    const overType = over.data.current?.type;

    if (activeType === 'Part') {
      const activePart = parts.find(p => p.id === activeId);
      if (!activePart) return;

      if (overType === 'Part') {
        const overPart = parts.find(p => p.id === overId);
        if (overPart) {
          // If moving between categories, update category and reorder in one go
          if (activePart.category !== overPart.category) {
            // We update the category and then reorder to ensure the item 
            // is placed correctly in the new category's SortableContext
            updatePart(activeId, { category: overPart.category });
          }
          reorderParts(activeId, overId);
        }
      } else if (overType === 'Category') {
        const targetCategory = over.data.current?.category || overId;
        // If hovering over a category header or empty category, move the part to that category
        if (activePart.category !== targetCategory) {
          updatePart(activeId, { category: targetCategory });
          
          // Find the last part in that category to place it at the end
          const categoryParts = parts.filter(p => p.category === targetCategory);
          if (categoryParts.length > 0) {
            const lastPartId = categoryParts[categoryParts.length - 1].id;
            reorderParts(activeId, lastPartId);
          }
        }
      }
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    setActiveType(null);
    if (!over) return;

    if (active.id !== over.id) {
      const activeType = active.data.current?.type;
      const overType = over.data.current?.type;

      if (activeType === 'Category' && overType === 'Category') {
        const targetCategory = over.data.current?.category || over.id;
        const oldIndex = (categories || []).indexOf(active.id as string);
        const newIndex = (categories || []).indexOf(targetCategory as string);
        if (oldIndex !== -1 && newIndex !== -1) {
          reorderCategories(oldIndex, newIndex);
        }
      } else if (activeType === 'Part' && overType === 'Part') {
        reorderParts(active.id as string, over.id as string);
      }
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPart.name && newPart.category) {
      addPart(newPart);
      setIsAdding(false);
      setNewPart({ name: '', modelSpec: '', lengthSpec: '', category: '', price: 0 });
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 transition-colors duration-300">
      <div className="flex justify-between items-end">
        <div>
          <h1 className={`text-4xl font-bold tracking-tight mb-2 ${currentTheme.text} transition-colors duration-300`}>零件库</h1>
          {isEditingDesc ? (
            <div className="flex items-center gap-2">
              <input
                autoFocus
                value={editedDesc}
                onChange={e => setEditedDesc(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSaveDesc()}
                className={`text-lg ${currentTheme.muted} bg-transparent border-b border-dashed border-current outline-none flex-1 min-w-[300px] transition-colors duration-300`}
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
              <p className={`text-lg ${currentTheme.subheading} transition-colors duration-300`}>{libraryDescription}</p>
              <button 
                onClick={() => setIsEditingDesc(true)}
                className="opacity-0 group-hover:opacity-100 p-1 hover:bg-black/5 rounded-full transition-all duration-300"
              >
                <Pencil size={14} className="opacity-50 transition-colors duration-300" />
              </button>
            </div>
          )}
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => setIsAddingCategory(true)}
            className={`${currentTheme.buttonBg} ${currentTheme.buttonText} px-6 py-3 rounded-full font-bold ${currentTheme.buttonHover} transition-colors flex items-center gap-2`}
          >
            <Plus size={20} />
            新建分类
          </button>
        </div>
      </div>

      {isAddingCategory && (
        <div className={`fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200`}>
          <div className={`${currentTheme.cardBg} border-2 ${currentTheme.border} rounded-3xl p-8 w-full max-w-md ${currentTheme.shadow}`}>
            <h2 className={`text-2xl font-bold mb-6 ${currentTheme.text}`}>新建分类</h2>
            <form onSubmit={handleAddCategory} className="space-y-4">
              <div>
                <label className={`block text-sm font-bold uppercase tracking-wider mb-1 ${currentTheme.text}`}>分类名称</label>
                <input
                  autoFocus
                  required
                  type="text"
                  className={`w-full border-2 ${currentTheme.border} rounded-xl p-3 ${currentTheme.inputBg} focus:outline-none focus:ring-2 focus:ring-[#F0713B] ${currentTheme.text}`}
                  value={newCategoryName}
                  onChange={e => setNewCategoryName(e.target.value)}
                  placeholder="例如：紧固件"
                />
              </div>
              <div className="flex gap-4 mt-8">
                <button
                  type="button"
                  onClick={() => setIsAddingCategory(false)}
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

      {isAdding && (
        <div className={`fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200`}>
          <div className={`${currentTheme.cardBg} border-2 ${currentTheme.border} rounded-3xl p-8 w-full max-w-md ${currentTheme.shadow}`}>
            <h2 className={`text-2xl font-bold mb-6 ${currentTheme.text}`}>添加新零件</h2>
            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className={`block text-sm font-bold uppercase tracking-wider mb-1 ${currentTheme.text}`}>名称</label>
                <input
                  required
                  type="text"
                  className={`w-full border-2 ${currentTheme.border} rounded-xl p-3 ${currentTheme.inputBg} focus:outline-none focus:ring-2 focus:ring-[#F0713B] ${currentTheme.text}`}
                  value={newPart.name}
                  onChange={e => setNewPart({ ...newPart, name: e.target.value })}
                />
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className={`block text-sm font-bold uppercase tracking-wider mb-1 ${currentTheme.text}`}>型号 (选填)</label>
                  <input
                    type="text"
                    className={`w-full border-2 ${currentTheme.border} rounded-xl p-3 ${currentTheme.inputBg} focus:outline-none focus:ring-2 focus:ring-[#F0713B] ${currentTheme.text}`}
                    value={newPart.modelSpec}
                    onChange={e => setNewPart({ ...newPart, modelSpec: e.target.value })}
                  />
                </div>
                <div className="flex-1">
                  <label className={`block text-sm font-bold uppercase tracking-wider mb-1 ${currentTheme.text}`}>规格 (选填)</label>
                  <input
                    type="text"
                    className={`w-full border-2 ${currentTheme.border} rounded-xl p-3 ${currentTheme.inputBg} focus:outline-none focus:ring-2 focus:ring-[#F0713B] ${currentTheme.text}`}
                    value={newPart.lengthSpec}
                    onChange={e => setNewPart({ ...newPart, lengthSpec: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className={`block text-sm font-bold uppercase tracking-wider mb-1 ${currentTheme.text}`}>分类</label>
                <div className={`w-full border-2 ${currentTheme.border} rounded-xl p-3 ${currentTheme.borderLight} ${currentTheme.text} font-bold`}>
                  {newPart.category}
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className={`block text-sm font-bold uppercase tracking-wider mb-1 ${currentTheme.text}`}>价格 (¥)</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    className={`w-full border-2 ${currentTheme.border} rounded-xl p-3 ${currentTheme.inputBg} focus:outline-none focus:ring-2 focus:ring-[#F0713B] ${currentTheme.text}`}
                    value={newPart.price}
                    onChange={e => setNewPart({ ...newPart, price: parseFloat(e.target.value) || 0 })}
                  />
                </div>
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
                  保存
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={displayCategories}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-8">
            {displayCategories.map(category => (
              <SortableCategory
                key={category}
                category={category}
                parts={parts.filter(p => p.category === category)}
                icon={(categoryIcons || {})[category]}
                onEdit={renameCategory}
                onIconChange={setCategoryIcon}
                onDelete={handleDeleteCategory}
                onEditPart={(id, data) => updatePart(id, data)}
                onDeletePart={handleDeletePart}
                onAddPart={(cat) => {
                  setNewPart({ ...newPart, category: cat });
                  setIsAdding(true);
                }}
              />
            ))}
          </div>
        </SortableContext>

        <ConfirmModal 
          isOpen={confirmModal.isOpen}
          title={confirmModal.title}
          message={confirmModal.message}
          onConfirm={confirmModal.onConfirm}
          onCancel={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
        />

        <DragOverlay adjustScale={false} dropAnimation={{
          sideEffects: defaultDropAnimationSideEffects({
            styles: {
              active: {
                opacity: '0.3',
              },
            },
          }),
        }}>
          {activeId ? (
            activeType === 'Category' ? (
              <motion.div 
                initial={{ scale: 1 }}
                animate={{ scale: 1.05 }}
                className={`p-4 sm:p-5 rounded-2xl border-2 ${currentTheme.borderDashed} shadow-xl ${currentTheme.categoryBg} theme-specificCategoryBg-${(activeId as string || '').replace(/\s+/g, '-')}`}
              >
                <h2 className={`text-xl font-bold ${currentTheme.text}`}>{activeId}</h2>
              </motion.div>
            ) : (
              <motion.div
                initial={{ scale: 1 }}
                animate={{ scale: 1.1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              >
                <PartCard 
                  part={parts.find(p => p.id === activeId)!} 
                  isOverlay 
                />
              </motion.div>
            )
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
