import { useState, useRef } from 'react';
import type { DragEvent } from 'react';
import type { FileData } from '../types/graph';

interface FileUploaderProps {
  onFilesLoaded: (files: FileData[]) => void;
}

export const FileUploader: React.FC<FileUploaderProps> = ({ onFilesLoaded }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [fileCount, setFileCount] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const processFiles = async (fileList: FileList) => {
    setIsProcessing(true);
    const files: FileData[] = [];

    const processFile = async (file: File, path: string): Promise<void> => {
      const content = await file.text();
      files.push({
        path,
        content,
        name: file.name,
      });
    };

    const promises: Promise<void>[] = [];

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      const relativePath = file.webkitRelativePath || file.name;

      // Filter for JS/TS files only
      if (
        file.name.endsWith('.js') ||
        file.name.endsWith('.jsx') ||
        file.name.endsWith('.ts') ||
        file.name.endsWith('.tsx')
      ) {
        // Skip node_modules, build directories, and sensitive files
        const shouldSkip = 
          relativePath.includes('node_modules') ||
          relativePath.includes('dist') ||
          relativePath.includes('build') ||
          relativePath.includes('coverage') ||
          relativePath.includes('.next') ||
          relativePath.includes('.nuxt') ||
          relativePath.includes('out') ||
          relativePath.includes('.git') ||
          relativePath.includes('.env') ||
          file.name.startsWith('.env') ||
          file.name === '.env.local' ||
          file.name === '.env.development' ||
          file.name === '.env.production' ||
          file.name === '.env.test';

        if (!shouldSkip) {
          promises.push(processFile(file, relativePath));
        }
      }
    }

    await Promise.all(promises);
    setFileCount(files.length);
    setIsProcessing(false);
    onFilesLoaded(files);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const items = e.dataTransfer.items;
    if (!items) return;

    const fileList: File[] = [];

    const traverseDirectory = async (entry: FileSystemEntry): Promise<void> => {
      if (entry.isFile) {
        const fileEntry = entry as FileSystemFileEntry;
        return new Promise((resolve) => {
          fileEntry.file((file) => {
            fileList.push(file);
            resolve();
          });
        });
      } else if (entry.isDirectory) {
        const dirEntry = entry as FileSystemDirectoryEntry;
        const reader = dirEntry.createReader();

        return new Promise((resolve) => {
          reader.readEntries(async (entries) => {
            for (const entry of entries) {
              await traverseDirectory(entry);
            }
            resolve();
          });
        });
      }
    };

    // Process dropped items
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const entry = item.webkitGetAsEntry();
      if (entry) {
        await traverseDirectory(entry);
      }
    }

    // Convert to FileList-like object
    const dataTransfer = new DataTransfer();
    fileList.forEach((file) => dataTransfer.items.add(file));
    await processFiles(dataTransfer.files);
  };

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      await processFiles(files);
    }
  };

  const handleClick = () => {
    inputRef.current?.click();
  };

  return (
    <div className="w-full max-w-2xl mx-auto p-8">
      <div
        className={`relative border-4 border-dashed rounded-lg p-12 text-center transition-all cursor-pointer ${
          isDragging
            ? 'border-blue-400 bg-blue-900/20'
            : 'border-slate-600 bg-slate-800 hover:border-slate-500'
        } ${isProcessing ? 'opacity-50 pointer-events-none' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleClick}
      >
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          webkitdirectory=""
          directory=""
          multiple
          onChange={handleFileInput}
        />

        {isProcessing ? (
          <div className="space-y-4">
            <div className="animate-spin w-12 h-12 border-4 border-blue-400 border-t-transparent rounded-full mx-auto"></div>
            <p className="text-slate-300">Processing files...</p>
          </div>
        ) : (
          <div className="space-y-4">
            <svg
              className="w-16 h-16 mx-auto text-slate-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
            <div>
              <p className="text-lg font-medium text-slate-200">
                Drop your project folder here
              </p>
              <p className="text-sm text-slate-400 mt-2">
                or click to browse
              </p>
            </div>
            <p className="text-xs text-slate-500">
              Supports JavaScript and TypeScript files (.js, .jsx, .ts, .tsx)
            </p>
          </div>
        )}

        {fileCount > 0 && !isProcessing && (
          <div className="mt-4 p-3 bg-green-900/20 border border-green-600 rounded">
            <p className="text-green-400 font-medium">
              ✓ {fileCount} files loaded successfully
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

