import React, { useState, useRef, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useStore, useCurrentTheme } from '../store';
import { ArrowLeft, Plus, Minus, Trash2, Calculator, X, Package, Edit2, Check, Download, GripVertical } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragOverlay,
  defaultDropAnimationSideEffects,
  useDndContext,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { CATEGORY_ICONS } from './PartsLibrary';
import * as htmlToImage from 'html-to-image';

function BOMItemUI({ item, part, currentTheme, isExporting, updateBOMItemQuantity, removePartFromBOM, attributes, listeners, setNodeRef, style, isDragging, isOverlay }: any) {
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  return (
    <div 
      ref={setNodeRef}
      style={style}
      className={`relative group border-b ${currentTheme.borderLight} ${isOverlay ? `shadow-2xl ring-2 ${currentTheme.border} ${currentTheme.cardBg} rounded-xl z-[9999]` : 'transition-colors duration-300'} ${isDragging && !isOverlay ? 'opacity-0' : ''}`}
    >
      <div className="relative h-[84px] overflow-hidden rounded-xl">
        <motion.div 
          animate={{ x: isOverlay || isDragging || isExporting ? 0 : (isDeleteOpen ? -96 : 0) }}
          drag={isOverlay || isDragging || isExporting ? false : "x"}
          dragConstraints={{ left: -96, right: 0 }}
          dragElastic={0.1}
          onDragStart={() => {
            // Close delete state of any other opened ones could be handled globally,
            // but for this component, ensure we don't accidentally trigger delete
            // when we meant to vertical drag. Since drag="x", this only fires on horizontal drag.
          }}
          onDragEnd={(e, { offset, velocity }) => {
            if (!isDeleteOpen) {
              if (offset.x < -40 || velocity.x < -300) setIsDeleteOpen(true);
            } else {
              if (offset.x > 40 || velocity.x > 300) setIsDeleteOpen(false);
            }
          }}
          className={`absolute inset-0 z-10 flex items-center pl-2 pr-4 ${currentTheme.cardBg} hover:${currentTheme.categoryBg} transition-colors duration-300`}
        >
          {/* iOS Style Delete Button attached to the far right outside the normal box */}
          <div className={`absolute left-full top-0 bottom-0 w-24 bg-red-500 flex items-center justify-center transition-opacity duration-200 ${isOverlay || isDragging ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
            <button
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => {
                setIsDeleteOpen(false);
                removePartFromBOM(part.id);
              }}
              className="w-full h-full flex items-center justify-center text-white"
            >
              <Trash2 size={24} className="shrink-0" />
            </button>
          </div>
          {/* Drag Handle */}
          <div 
            {...attributes} 
            {...listeners} 
            onPointerDown={(e) => {
              listeners?.onPointerDown?.(e);
              e.stopPropagation();
            }}
            style={{ touchAction: 'none' }}
            className={`w-5 shrink-0 mr-1 flex justify-start p-1 cursor-grab active:cursor-grabbing transition-opacity outline-none ${isOverlay || isDragging ? 'opacity-100' : 'opacity-0 group-hover:opacity-40 hover:!opacity-100'}`}
          >
            <GripVertical size={16} />
          </div>

          <div className="w-[140px] shrink-0 min-w-0 pr-2">
            <div className="font-bold truncate" title={part.name}>{part.name}</div>
            <div className={`text-xs uppercase tracking-widest ${currentTheme.muted} mt-1 transition-colors duration-300`}>{part.category}</div>
          </div>
          <div className="w-12 shrink-0 flex items-center justify-center">
            {part.imageUrl ? (
              <div className="w-10 h-10 rounded-lg border border-black/10 overflow-hidden shrink-0 shadow-sm bg-white">
                <img 
                  src={part.imageUrl} 
                  alt={part.name} 
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <span className="text-xs opacity-40">-</span>
            )}
          </div>
          <div className="flex-[1.5] font-medium hidden md:block truncate pl-[100px]" title={part.modelSpec || ''}>{part.modelSpec || '-'}</div>
          <div className="flex-1 font-medium hidden md:block truncate pl-4" title={part.lengthSpec || ''}>{part.lengthSpec || '-'}</div>
          <div className="w-28 shrink-0 flex justify-center items-center">
            {isExporting ? (
              <div className="font-bold text-sm">
                {item.quantity}
              </div>
            ) : (
              <div className={`flex items-center gap-1 border-2 ${currentTheme.border} rounded-lg p-1 bg-white/50 backdrop-blur-sm transition-colors duration-300`} onClick={e => e.stopPropagation()}>
                <button 
                  onClick={() => updateBOMItemQuantity(part.id, item.quantity - 1)}
                  className={`p-1 hover:${currentTheme.categoryBg} rounded-md transition-colors duration-300 ${currentTheme.text}`}
                >
                  <Minus size={14} />
                </button>
                <input 
                  type="number"
                  value={item.quantity}
                  onChange={(e) => updateBOMItemQuantity(part.id, parseInt(e.target.value) || 0)}
                  className="w-10 text-center bg-transparent font-bold text-sm focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <button 
                  onClick={() => updateBOMItemQuantity(part.id, item.quantity + 1)}
                  className={`p-1 hover:${currentTheme.categoryBg} rounded-md transition-colors duration-300 ${currentTheme.text}`}
                >
                  <Plus size={14} />
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function ActiveOverlayRenderer({ bom, parts, currentTheme, isExporting, updateBOMItemQuantity, removePartFromBOM }: any) {
  const { active } = useDndContext();
  if (!active || !bom) return null;
  
  const activeItem = bom.items.find((item: any) => item.partId === active.id);
  const activePart = parts.find((p: any) => p.id === active.id);
  if (!activeItem || !activePart) return null;
  
  return (
    <BOMItemUI
      item={activeItem}
      part={activePart}
      currentTheme={currentTheme}
      isExporting={isExporting}
      updateBOMItemQuantity={updateBOMItemQuantity}
      removePartFromBOM={removePartFromBOM}
      isDragging={false}
      isOverlay={true}
    />
  );
}

function SortableBOMItem({ item, part, currentTheme, isExporting, updateBOMItemQuantity, removePartFromBOM }: any) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.partId });

  // Do not translate original item if we are dragging so it acts as a perfect invisible placeholder
  const style = {
    transform: CSS.Translate.toString(isDragging ? null : transform),
    transition: isDragging ? 'none' : transition,
  };

  return (
    <motion.div 
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.2 }}
    >
      <BOMItemUI
        item={item}
        part={part}
        currentTheme={currentTheme}
        isExporting={isExporting}
        updateBOMItemQuantity={updateBOMItemQuantity}
        removePartFromBOM={removePartFromBOM}
        attributes={attributes}
        listeners={listeners}
        setNodeRef={setNodeRef}
        style={style}
        isDragging={isDragging}
        isOverlay={false}
      />
    </motion.div>
  );
}

export default function BOMDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { boms, parts, categories, categoryIcons, addPartToBOM, removePartFromBOM, updateBOM, updateBOMItemQuantity, reorderBOMItems } = useStore();
  const currentTheme = useCurrentTheme();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (bom && over && active.id !== over.id) {
      reorderBOMItems(bom.id, active.id as string, over.id as string);
    }
  };
  
  const bom = boms.find(b => b.id === id);
  const [isAddingPart, setIsAddingPart] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [selectedPartId, setSelectedPartId] = useState('');
  const [quantity, setQuantity] = useState(1);

  const [isEditingHeader, setIsEditingHeader] = useState(false);
  const [editedName, setEditedName] = useState(bom?.name || '');
  const [editedDescription, setEditedDescription] = useState(bom?.description || '');
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (bom) {
      setEditedName(bom.name);
      setEditedDescription(bom.description);
    }
  }, [bom]);

  const handleSaveHeader = () => {
    if (bom && editedName.trim()) {
      updateBOM(bom.id, { name: editedName, description: editedDescription });
      setIsEditingHeader(false);
    }
  };

  const handleCancelHeader = () => {
    if (bom) {
      setEditedName(bom.name);
      setEditedDescription(bom.description);
      setIsEditingHeader(false);
    }
  };

  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollSpeed = useRef(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);

  const listContainerRef = useRef<HTMLDivElement>(null);
  const prevItemsLength = useRef(bom?.items.length || 0);

  useEffect(() => {
    if (bom && bom.items.length > prevItemsLength.current) {
      setTimeout(() => {
        window.scrollTo({
          top: document.documentElement.scrollHeight,
          behavior: 'smooth'
        });
      }, 100);
    }
    prevItemsLength.current = bom?.items.length || 0;
  }, [bom?.items.length]);

  useEffect(() => {
    let animationFrameId: number;
    const loop = () => {
      if (scrollRef.current && scrollSpeed.current !== 0) {
        scrollRef.current.scrollLeft += scrollSpeed.current;
      }
      animationFrameId = requestAnimationFrame(loop);
    };
    if (isAddingPart) {
      loop();
    }
    return () => cancelAnimationFrame(animationFrameId);
  }, [isAddingPart]);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!scrollRef.current) return;
    const { left, right, width } = scrollRef.current.getBoundingClientRect();
    const x = e.clientX - left;
    const edgeSize = 150;
    const maxSpeed = 12;

    if (x < edgeSize) {
      scrollSpeed.current = -((edgeSize - x) / edgeSize) * maxSpeed;
    } else if (x > width - edgeSize) {
      scrollSpeed.current = ((x - (width - edgeSize)) / edgeSize) * maxSpeed;
    } else {
      scrollSpeed.current = 0;
    }
  };

  const handleMouseLeave = () => {
    scrollSpeed.current = 0;
    setHoveredIndex(null);
  };

  const existingPartIds = new Set(bom?.items.map(item => item.partId) || []);
  const availableParts = parts.filter(p => !existingPartIds.has(p.id));
  
  // Sort parts based on the exact order of categories in the store, 
  // and maintain their original array order (user's custom order) within each category.
  const sortedParts: typeof parts = [];
  
  // First, add parts category by category in the defined category order
  categories.forEach(category => {
    const partsInCategory = availableParts.filter(p => p.category === category);
    sortedParts.push(...partsInCategory);
  });
  
  // Then, add any parts that don't belong to a known category
  const uncategorizedParts = availableParts.filter(p => !categories.includes(p.category || ''));
  sortedParts.push(...uncategorizedParts);

  const filteredSortedParts = activeCategory 
    ? sortedParts.filter(p => p.category === activeCategory)
    : sortedParts;

  const getCardStyle = (index: number, total: number) => {
    const baseMargin = index === 0 ? 0 : -80;

    if (hoveredIndex === null) {
      return {
        scale: 1,
        y: 0,
        x: 0,
        rotateY: 0,
        rotateX: 0,
        rotateZ: 0,
        zIndex: total - index,
        marginLeft: baseMargin,
      };
    }

    const distance = Math.abs(index - hoveredIndex);
    const isHovered = distance === 0;
    const sign = Math.sign(index - hoveredIndex);

    let scale = 1;
    let y = 0;
    let x = 0;
    let rotateY = 0;
    let rotateX = 0;
    let rotateZ = 0;
    let zIndex = isHovered ? 100 : total - index;

    if (isHovered) {
      scale = 1.15;
      y = -30;
      x = 0;
      rotateY = 0;
    } else if (distance === 1) {
      scale = 1.05;
      y = -10;
      x = sign * 80;
      rotateY = -sign * 20;
    } else if (distance === 2) {
      scale = 1;
      y = 0;
      x = sign * 110;
      rotateY = -sign * 30;
    } else {
      x = sign * 130;
      rotateY = -sign * 40;
    }

    return { scale, y, x, rotateY, rotateX, rotateZ, zIndex, marginLeft: baseMargin };
  };

  useEffect(() => {
    if (!isAddingPart) return;

    const handlePointerDown = (e: PointerEvent) => {
      let target = e.target as Node | null;
      
      // If the target is a text node, get its parent element
      if (target && target.nodeType === 3) { // Node.TEXT_NODE
        target = target.parentNode;
      }
      
      let element = target as Element | null;

      // If the target is no longer in the document (e.g., deleted item), ignore
      if (element && !document.body.contains(element)) {
        return;
      }

      // Manually traverse up to find .protect-panel to be 100% safe with SVGs/TextNodes
      let isProtected = false;
      let current = element;
      while (current) {
        if (current.classList && current.classList.contains('protect-panel')) {
          isProtected = true;
          break;
        }
        current = current.parentElement;
      }

      if (isProtected) {
        return;
      }
      
      setIsAddingPart(false);
      setActiveCategory(null);
    };

    const timer = setTimeout(() => {
      document.addEventListener('pointerdown', handlePointerDown);
    }, 0);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isAddingPart]);

  if (!bom) {
    return (
      <div className="text-center py-20">
        <h2 className={`text-2xl font-bold ${currentTheme.text}`}>Bill of Materials not found</h2>
        <button onClick={() => navigate('/bom')} className={`mt-4 ${currentTheme.primary} font-bold hover:underline`}>Back to List</button>
      </div>
    );
  }

  const handleAddPart = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedPartId && quantity > 0) {
      addPartToBOM(bom.id, selectedPartId, quantity);
      setIsAddingPart(false);
      setSelectedPartId('');
      setQuantity(1);
    }
  };

  // Calculate total cost
  const totalCost = bom.items.reduce((sum, item) => {
    const part = parts.find(p => p.id === item.partId);
    return sum + (part ? part.price * item.quantity : 0);
  }, 0);

  const handleExportPNG = async () => {
    setIsExporting(true);
    // Wait for state update and DOM to re-render without scrollbars/max-height
    setTimeout(async () => {
      const element = document.getElementById('bom-export-content');
      if (element) {
        try {
          const mainContainer = document.querySelector('.min-h-screen');
          const bgColor = mainContainer ? window.getComputedStyle(mainContainer).backgroundColor : '#ffffff';
          const width = element.offsetWidth + 96;
          const height = element.offsetHeight + 96;

          const url = await htmlToImage.toPng(element, {
            pixelRatio: 2,
            backgroundColor: bgColor === 'rgba(0, 0, 0, 0)' ? '#ffffff' : bgColor,
            width: width,
            height: height,
            style: {
              padding: '48px',
              margin: '0',
              boxSizing: 'border-box',
              transform: 'scale(1)',
              transformOrigin: 'top left'
            },
            filter: (node) => {
              if (node instanceof HTMLElement) {
                if (node.id === 'bom-back-button') return false;
                if (node.id === 'bom-action-buttons') return false;
              }
              return true;
            }
          });
          const link = document.createElement('a');
          link.download = `${bom.name || 'BOM'}.png`;
          link.href = url;
          link.click();
        } catch (error) {
          console.error("Error exporting PNG:", error);
        }
      }
      setIsExporting(false);
    }, 150);
  };

  return (
    <div 
      className="animate-in fade-in duration-500 transition-all"
      style={{ paddingBottom: isAddingPart ? '420px' : '48px' }}
    >
      <div 
        id="bom-export-content"
        className="space-y-8"
      >
        <div className="flex items-center gap-4 mb-8 protect-panel">
          <button id="bom-back-button" onClick={() => navigate('/bom')} className={`p-2 hover:${currentTheme.categoryBg} rounded-full transition-colors duration-300 ${currentTheme.text} ${isExporting ? 'opacity-0' : ''}`}>
            <ArrowLeft size={24} />
          </button>
          <div className={`flex-1 ${currentTheme.text} transition-colors duration-300`}>
          {isEditingHeader ? (
            <div className="space-y-2">
              <input
                autoFocus
                value={editedName}
                onChange={e => setEditedName(e.target.value)}
                className={`text-4xl font-bold tracking-tight bg-transparent border-b-2 ${currentTheme.border} outline-none w-full transition-colors duration-300`}
                placeholder="Project Name"
              />
              <div className="flex items-center gap-2">
                <input
                  value={editedDescription}
                  onChange={e => setEditedDescription(e.target.value)}
                  className="text-lg opacity-70 bg-transparent border-b border-dashed border-current outline-none flex-1 transition-colors duration-300"
                  placeholder="Project Description"
                />
                <button onClick={handleSaveHeader} className="p-1 text-green-500 hover:bg-green-50 rounded-full transition-colors duration-300">
                  <Check size={20} />
                </button>
                <button onClick={handleCancelHeader} className="p-1 text-red-500 hover:bg-red-50 rounded-full transition-colors duration-300">
                  <X size={20} />
                </button>
              </div>
            </div>
          ) : (
            <div className="group relative">
              <div className="flex items-center gap-2">
                <h1 className="text-4xl font-bold tracking-tight transition-colors duration-300">{bom.name}</h1>
                <button 
                  onClick={() => setIsEditingHeader(true)}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:bg-black/5 rounded-full transition-all duration-300"
                >
                  <Edit2 size={18} className="opacity-50 transition-colors duration-300" />
                </button>
              </div>
              <p className="text-lg opacity-70 mt-1 transition-colors duration-300">{bom.description}</p>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Main List */}
        <div 
          className={`flex-1 ${currentTheme.cardBg} border-2 ${currentTheme.border} rounded-3xl p-8 ${currentTheme.shadow} min-w-0 flex flex-col ${isExporting ? '' : 'transition-all duration-300'} protect-panel`}
        >
          <div className="flex justify-between items-center mb-6 shrink-0">
            <div>
              <h2 className={`text-2xl font-bold ${currentTheme.text} transition-colors duration-300`}>材料清单</h2>
            </div>
            <div id="bom-action-buttons" className={`flex items-center gap-3 ${isExporting ? 'opacity-0' : ''}`}>
              <button
                onClick={handleExportPNG}
                disabled={isExporting}
                className={`px-4 py-2 rounded-full font-bold flex items-center gap-2 border-2 ${currentTheme.border} hover:${currentTheme.categoryBg} transition-colors ${isExporting ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <Download size={18} />
                <span className="hidden sm:inline">{isExporting ? 'Exporting...' : 'Export PNG'}</span>
              </button>
              <button
                onClick={() => setIsAddingPart(true)}
                className={`${currentTheme.buttonBg} ${currentTheme.buttonText} px-4 py-2 rounded-full font-bold flex items-center gap-2 ${currentTheme.buttonHover} transition-colors`}
              >
                <Plus size={18} />
                <span className="hidden sm:inline">Add Part</span>
              </button>
            </div>
          </div>

          {bom.items.length === 0 ? (
            <div className={`text-center py-12 ${currentTheme.muted} border-2 border-dashed ${currentTheme.borderDashed} rounded-2xl shrink-0`}>
              <p className="font-bold text-lg">The list is empty</p>
              <p className="text-sm mt-1">Click the button in the top right to add from the Parts Library</p>
            </div>
          ) : (
            <div 
              ref={listContainerRef}
              className="flex-1 pr-2 -mr-2"
            >
              <div className={`w-full text-left ${currentTheme.text} transition-colors duration-300`}>
                <div className={`flex border-b-2 ${currentTheme.border} pl-2 pr-4 py-4 ${currentTheme.cardBg} sticky top-[72px] z-20 transition-colors duration-300 items-center`}>
                  <div className="w-5 shrink-0 mr-1"></div> {/* Spacer for drag handle */}
                  <div className="w-[140px] shrink-0 font-bold uppercase tracking-wider text-sm pr-2 text-left">零件名称</div>
                  <div className="w-12 shrink-0 font-bold uppercase tracking-wider text-sm text-center">参考图</div>
                  <div className="flex-[1.5] font-bold uppercase tracking-wider text-sm hidden md:block pl-[100px] text-left">型号</div>
                  <div className="flex-1 font-bold uppercase tracking-wider text-sm hidden md:block pl-4 text-left">规格</div>
                  <div className="w-28 shrink-0 font-bold uppercase tracking-wider text-sm text-center">数量</div>
                </div>
                <div className="flex flex-col">
                  {bom && (
                    <DndContext
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={handleDragEnd}
                    >
                      <SortableContext
                        items={bom.items.map(item => item.partId)}
                        strategy={verticalListSortingStrategy}
                      >
                        <AnimatePresence initial={false}>
                          {bom.items.map(item => {
                            const part = parts.find(p => p.id === item.partId);
                            if (!part) return null;
                            return (
                              <SortableBOMItem 
                                key={item.partId}
                                item={item}
                                part={part}
                                currentTheme={currentTheme}
                                isExporting={isExporting}
                                updateBOMItemQuantity={(pid: string, q: number) => updateBOMItemQuantity(bom.id, pid, q)}
                                removePartFromBOM={(pid: string) => removePartFromBOM(bom.id, pid)}
                              />
                            );
                          })}
                        </AnimatePresence>
                      </SortableContext>
                      <DragOverlay dropAnimation={{
                        sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: '0.4' } } }),
                      }}>
                        <ActiveOverlayRenderer 
                          bom={bom} 
                          parts={parts} 
                          currentTheme={currentTheme} 
                          isExporting={isExporting} 
                          updateBOMItemQuantity={(pid: string, q: number) => updateBOMItemQuantity(bom.id, pid, q)}
                          removePartFromBOM={(pid: string) => removePartFromBOM(bom.id, pid)}
                        />
                      </DragOverlay>
                    </DndContext>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Summary Panel */}
        <div className="w-full lg:w-80 shrink-0 protect-panel">
          <div 
            className={`${currentTheme.categoryBg} border-2 ${currentTheme.border} rounded-3xl p-6 sticky top-24 ${currentTheme.text} cursor-pointer hover:${currentTheme.bomCardHover} transition-colors duration-300 ${currentTheme.shadowSm} theme-receiptBg`}
            onClick={() => setShowReceipt(!showReceipt)}
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3 transition-colors duration-300">
                <Calculator size={24} />
                <h2 className="text-xl font-bold transition-colors duration-300">Cost Estimate</h2>
              </div>
              {!isExporting && (
                <div className={`text-xs font-bold ${currentTheme.buttonBg} ${currentTheme.buttonText} px-2 py-1 rounded-full transition-colors duration-300`}>
                  {showReceipt ? 'Collapse' : 'Details'}
                </div>
              )}
            </div>

            <div className="flex justify-between items-end transition-colors duration-300">
              <span className="font-bold text-lg transition-colors duration-300">Total</span>
              <span className={`text-3xl font-bold ${currentTheme.primary} transition-colors duration-300`}>¥{totalCost.toFixed(2)}</span>
            </div>

            <AnimatePresence>
              {(showReceipt || isExporting) && (
                <motion.div
                  initial={isExporting ? false : { height: 0, opacity: 0, marginTop: 0 }}
                  animate={{ height: 'auto', opacity: 1, marginTop: 24 }}
                  exit={isExporting ? false : { height: 0, opacity: 0, marginTop: 0 }}
                  transition={{ duration: isExporting ? 0 : 0.3 }}
                  className="overflow-hidden"
                >
                  <div className={`${currentTheme.cardBg} border-2 ${currentTheme.border} p-4 rounded-xl font-mono text-sm relative shadow-inner`}>
                    <div className={`text-center font-bold mb-4 border-b-2 border-dashed ${currentTheme.borderDashed} pb-2`}>
                      BOM COST RECEIPT
                    </div>
                    
                    <div className="space-y-2 mb-4">
                      {bom.items.map(item => {
                        const part = parts.find(p => p.id === item.partId);
                        if (!part) return null;
                        return (
                          <div key={item.partId} className="flex justify-between items-start text-xs">
                            <div className="flex-1 pr-2">
                              <div className="truncate font-bold">{part.name}</div>
                              <div className="opacity-60">¥{part.price.toFixed(2)} x {item.quantity}</div>
                            </div>
                            <div className="font-bold">
                              ¥{(part.price * item.quantity).toFixed(2)}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    
                    <div className={`border-t-2 border-dashed ${currentTheme.borderDashed} pt-2 flex justify-between font-bold`}>
                      <span>TOTAL</span>
                      <span>¥{totalCost.toFixed(2)}</span>
                    </div>
                    <div className="text-center text-[10px] opacity-50 mt-4">
                      {new Date().toLocaleString()}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
      </div>

      {/* Add Part Bottom Panel */}
      <AnimatePresence>
        {isAddingPart && (
          <>
              {/* Category Filter Sidebar (Right side) */}
              <motion.div 
                initial={{ x: '100%', opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: '100%', opacity: 0 }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="fixed right-4 xl:right-12 bottom-[290px] max-h-[calc(100vh-320px)] pointer-events-auto z-50 protect-panel w-auto max-w-[280px] xl:max-w-[360px] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
              >
                <div className="flex flex-row flex-wrap justify-end gap-1.5 content-end">
                  <button
                    onClick={() => setActiveCategory(null)}
                    className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors flex items-center justify-center shadow-sm ${
                      activeCategory === null
                        ? `${currentTheme.primary} ${currentTheme.primaryText} border-transparent`
                        : `${currentTheme.cardBg} ${currentTheme.border} ${currentTheme.text} hover:${currentTheme.categoryBg}`
                    }`}
                  >
                    全部 (All)
                  </button>
                  {categories.map((cat) => {
                    const count = availableParts.filter(p => p.category === cat).length;
                    if (count === 0) return null;
                    const IconComponent = categoryIcons?.[cat] ? CATEGORY_ICONS[categoryIcons[cat] as keyof typeof CATEGORY_ICONS] : Package;
                    return (
                      <button
                        key={cat}
                        onClick={() => setActiveCategory(cat)}
                        className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors flex items-center justify-center gap-1.5 shadow-sm ${
                          activeCategory === cat
                            ? `theme-categoryCardBg-${cat.replace(/\s+/g, '-')} ${currentTheme.primaryText} border-transparent`
                            : `${currentTheme.cardBg} ${currentTheme.border} ${currentTheme.text} hover:${currentTheme.categoryBg}`
                        }`}
                      >
                        <div className={`theme-specificCategoryIcon-${cat.replace(/\s+/g, '-')}`}>
                          <IconComponent size={14} strokeWidth={2.5} />
                        </div>
                        <span>{cat}</span>
                        <span className="opacity-60 text-[10px] ml-0.5">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>

            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-0 right-0 w-full h-[400px] z-50 flex flex-col justify-end pointer-events-none"
            >
              {/* Cards Container (Tall enough to prevent clipping) */}
              <div 
                ref={scrollRef}
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                className="absolute bottom-0 left-0 right-0 w-full h-[300px] overflow-x-auto overflow-y-hidden px-12 pb-8 flex items-end [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] pointer-events-none z-10" 
              >
                <div className="flex items-end mx-auto w-max px-12 pointer-events-none">
                  <AnimatePresence mode="popLayout">
                    {filteredSortedParts.map((part, index) => {
                    const IconComponent = part.category && categoryIcons?.[part.category] ? CATEGORY_ICONS[categoryIcons[part.category] as keyof typeof CATEGORY_ICONS] : Package;
                    const style = getCardStyle(index, filteredSortedParts.length);
                    
                    return (
                      <motion.div
                        layoutId={`part-${part.id}`}
                        layout
                        key={part.id}
                        onMouseEnter={() => setHoveredIndex(index)}
                      onClick={(e) => {
                        e.stopPropagation();
                        addPartToBOM(bom.id, part.id, 1);
                      }}
                      initial={{ opacity: 0, scale: 0.8, y: 20 }}
                      animate={{
                        opacity: 1,
                        scale: style.scale,
                        y: style.y,
                        x: style.x,
                        rotateY: style.rotateY,
                        rotateX: style.rotateX,
                        rotateZ: style.rotateZ,
                        zIndex: style.zIndex,
                        transformPerspective: 1200,
                      }}
                      exit={{ opacity: 0, scale: 0.5, y: 50, transition: { duration: 0.2 } }}
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                      className={`shrink-0 w-36 h-48 rounded-xl border-2 ${currentTheme.border} ${currentTheme.shadowSm} cursor-pointer flex flex-col p-3 group relative protect-panel pointer-events-auto ${currentTheme.cardBg} theme-categoryCardBg-${(part.category || '').replace(/\s+/g, '-')}`}
                      style={{ 
                        marginLeft: style.marginLeft,
                        transformOrigin: 'bottom center',
                      }}
                    >
                      <div className={currentTheme.text}>
                        <div className="flex items-center justify-between mb-2">
                          <div className={`theme-specificCategoryIcon-${(part.category || '').replace(/\s+/g, '-')}`}>
                            <IconComponent size={16} strokeWidth={2} />
                          </div>
                          <span className={`text-[8px] font-bold uppercase tracking-wider opacity-60 ${currentTheme.cardBg}/40 px-1.5 py-0.5 rounded-full border ${currentTheme.borderLight}`}>
                            {part.category || 'Uncategorized'}
                          </span>
                        </div>
                      </div>
                      <div className={`mb-2 ${currentTheme.text}`}>
                        <h3 className="text-sm font-bold leading-tight mb-1.5 line-clamp-2">{part.name}</h3>
                        <div className="flex flex-col gap-0.5">
                          {(part.modelSpec) && <p className="text-xs font-medium opacity-80 line-clamp-1">{part.modelSpec}</p>}
                          {part.lengthSpec && <p className="text-xs font-medium opacity-80 line-clamp-1">{part.lengthSpec}</p>}
                        </div>
                      </div>
                      <div className={`mt-auto flex justify-between items-end ${currentTheme.text}`}>
                        <p className="text-sm font-black tracking-tight self-end z-20">¥{part.price.toFixed(2)}</p>
                        <div className={`opacity-0 group-hover:opacity-100 transition-opacity ${currentTheme.buttonBg} ${currentTheme.buttonText} text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1 z-20`}>
                          <Plus size={12} /> Add
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
                </AnimatePresence>
                {filteredSortedParts.length === 0 && (
                  <div className={`w-full text-center py-8 ${currentTheme.text} opacity-60 font-bold text-sm pointer-events-none`}>
                    此分类下暂无已创建的零件
                  </div>
                )}
                </div>
              </div>
            </motion.div>
            
            {/* Dark Background Overlay */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-transparent"
              onClick={() => {
                setIsAddingPart(false);
                setActiveCategory(null);
              }}
            />
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
