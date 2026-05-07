import React, { useRef, useState } from 'react';
import { Download, Upload, Loader2, Info } from 'lucide-react';
import { useStore, useCurrentTheme } from '../store';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

export function DataBackupTool() {
  const currentTheme = useCurrentTheme();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [fileToImport, setFileToImport] = useState<File | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleExport = async () => {
    const stateString = localStorage.getItem('diy-parts-storage-v3');
      if (!stateString) {
        setErrorMessage('当前没有数据可以导出。');
        return;
      }

    try {
      setIsProcessing(true);
      const data = JSON.parse(stateString);
      const zip = new JSZip();

      // Create a folder for images
      const imgFolder = zip.folder('images');
      
      // Extract all Base64 images into standalone files
      if (data.state && data.state.parts) {
        data.state.parts.forEach((part: any) => {
          if (part.imageUrl && part.imageUrl.startsWith('data:image')) {
            // e.g. "data:image/jpeg;base64,/9j/4AAQ..."
            const match = part.imageUrl.match(/^data:image\/([a-zA-Z0-9]+);base64,(.+)$/);
            if (match) {
              const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
              const b64Data = match[2];
              const filename = `${part.id}.${ext}`;
              imgFolder?.file(filename, b64Data, { base64: true });
              // Store reference instead of massive base64 in JSON
              part.imageRef = filename;
              delete part.imageUrl;
            }
          }
        });
      }

      // Add the cleaned JSON to the root of ZIP
      zip.file('data.json', JSON.stringify(data, null, 2));

      // Generate ZIP and download
      const content = await zip.generateAsync({ type: 'blob' });
      saveAs(content, `diy-x-backup-${new Date().toISOString().split('T')[0]}.zip`);
      
    } catch (error) {
      console.error('Export failed:', error);
      setErrorMessage(`导出失败，请重试。\n错误信息: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const processImport = async (file: File) => {
    setIsProcessing(true);
    try {
      if (file.name.toLowerCase().endsWith('.json')) {
        // Fallback: Legacy JSON import directly
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const content = e.target?.result as string;
            JSON.parse(content); // Validate
            localStorage.setItem('diy-parts-storage-v3', content);
            window.location.reload();
          } catch (error) {
            setErrorMessage('你导入的文件格式似乎不正确。');
          } finally {
            setIsProcessing(false);
          }
        };
        reader.readAsText(file);
        return;
      }

      if (file.name.toLowerCase().endsWith('.zip')) {
        // New ZIP Import Scheme
        const zip = new JSZip();
        console.log('Starting ZIP import for file:', file.name);
        const loadedZip = await zip.loadAsync(file);
        
        const dataFile = loadedZip.file('data.json');
        if (!dataFile) {
          throw new Error('Missing data.json inside the ZIP archive.');
        }

        const dataContent = await dataFile.async('string');
        const data = JSON.parse(dataContent);

        // Rehydrate images into the JSON base64 properties
        if (data.state && data.state.parts) {
          for (let i = 0; i < data.state.parts.length; i++) {
            const part = data.state.parts[i];
            if (part.imageRef) {
              const imgFile = loadedZip.file(`images/${part.imageRef}`);
              if (imgFile) {
                const b64Data = await imgFile.async('base64');
                const ext = part.imageRef.split('.').pop()?.toLowerCase() || 'jpg';
                const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
                part.imageUrl = `data:${mime};base64,${b64Data}`;
              }
              delete part.imageRef;
            }
          }
        }

        localStorage.setItem('diy-parts-storage-v3', JSON.stringify(data));
        window.location.reload();
      } else {
        setErrorMessage('请选择一个有效的 .zip 或 .json 备份文件。');
      }
    } catch (error) {
      console.error('Import failed:', error);
      // alert specific error for debugging
      setErrorMessage(`导入备份失败，可能是文件损坏或格式不正确。\n错误信息: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setFileToImport(file);
  };

  return (
    <div className="flex items-center gap-2 relative">
      <button
        onClick={handleExport}
        disabled={isProcessing}
        title="Export ZIP Backup"
        className={`p-2 rounded-xl transition-colors hover:bg-black/5 ${currentTheme.text} disabled:opacity-50`}
      >
        {isProcessing ? <Loader2 size={20} className="animate-spin" /> : <Download size={20} />}
      </button>
      
      <button
        onClick={() => fileInputRef.current?.click()}
        disabled={isProcessing}
        title="Import ZIP Backup"
        className={`p-2 rounded-xl transition-colors hover:bg-black/5 ${currentTheme.text} disabled:opacity-50`}
      >
        {isProcessing ? <Loader2 size={20} className="animate-spin" /> : <Upload size={20} />}
      </button>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleImport}
        onClick={(e) => { (e.target as HTMLInputElement).value = ''; }}
        accept=".zip,.json,application/json,application/zip,application/x-zip-compressed"
        className="hidden"
      />

      {fileToImport && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200">
          <div className={`${currentTheme.cardBg} border-2 ${currentTheme.border} rounded-3xl p-8 w-full max-w-sm ${currentTheme.shadow}`}>
            <h2 className={`text-2xl font-bold mb-4 ${currentTheme.text}`}>确定导入备份文件？</h2>
            <p className={`mb-8 ${currentTheme.text} opacity-80 break-words`}>
              准备导入 <strong>{fileToImport.name}</strong>。<br/><br/>
              警告：这将会完全覆盖你当前所有的本地数据，此操作无法恢复。
            </p>
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => {
                  setFileToImport(null);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                className={`flex-1 border-2 ${currentTheme.border} ${currentTheme.text} px-4 py-3 rounded-xl font-bold hover:${currentTheme.categoryBg} transition-colors`}
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  processImport(fileToImport);
                  setFileToImport(null);
                }}
                className={`flex-1 bg-red-600 text-white px-4 py-3 rounded-xl font-bold hover:bg-red-700 transition-colors flex items-center justify-center gap-2`}
                disabled={isProcessing}
              >
                {isProcessing ? <Loader2 size={16} className="animate-spin" /> : null}
                确定导入
              </button>
            </div>
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200">
          <div className={`${currentTheme.cardBg} border-2 ${currentTheme.border} rounded-3xl p-8 w-full max-w-sm ${currentTheme.shadow}`}>
            <div className={`mb-4 flex items-center gap-2 text-red-500`}>
              <Info size={24} />
              <h2 className={`text-xl font-bold`}>操作提示</h2>
            </div>
            <p className={`mb-8 ${currentTheme.text} opacity-80 whitespace-pre-wrap break-words text-sm`}>
              {errorMessage}
            </p>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className={`w-full ${currentTheme.buttonBg} ${currentTheme.buttonText} px-4 py-3 rounded-xl font-bold transition-colors`}
            >
              我知道了
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
