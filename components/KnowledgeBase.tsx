
import React, { useState, useRef } from 'react';
import type { Translations, KnowledgeFile, EquipmentCategory } from '../types';

interface KnowledgeBaseProps {
    t: { [key: string]: string };
    knowledgeFiles: KnowledgeFile[];
    selectedFileIds: Set<string>;
    onToggleSelect: (fileId: string) => void;
    onAddFiles: (files: File[], category: EquipmentCategory) => void;
}

const FileItem: React.FC<{file: KnowledgeFile, isSelected: boolean, onToggle: () => void}> = ({ file, isSelected, onToggle }) => (
    <label className="flex items-center space-x-2 rtl:space-x-reverse cursor-pointer flex-grow overflow-hidden p-2 rounded-md hover:bg-base-bg/50">
        <input type="checkbox" checked={isSelected} onChange={onToggle} className="form-checkbox h-4 w-4 rounded bg-base-bg text-primary focus:ring-primary border-secondary/50" />
        <FileIcon/>
        <span className="text-sm text-text-primary truncate" title={file.name}>{file.name}</span>
    </label>
);

const AddFilesModal: React.FC<{
    t: { [key: string]: string };
    isOpen: boolean;
    fileCount: number;
    onClose: () => void;
    onSave: (category: EquipmentCategory) => void;
}> = ({ t, isOpen, fileCount, onClose, onSave }) => {
    const [category, setCategory] = useState<EquipmentCategory>('elevator');

    if (!isOpen) return null;

    const handleSave = () => {
        onSave(category);
    };
    
    const descriptionText = t.select_category_to_save.replace('{count}', fileCount.toString());

    return (
        <div className="fixed inset-0 bg-base-bg/80 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div className="bg-surface-bg p-6 rounded-lg shadow-2xl w-full max-w-md border border-secondary/20" onClick={(e) => e.stopPropagation()}>
                <h3 className="text-lg font-bold mb-4">{t.add_to_knowledge_base}</h3>
                <p className="text-sm text-text-secondary mb-4">
                    {descriptionText}
                </p>
                <div className="mb-4">
                    <label htmlFor="category-select" className="block text-sm font-medium text-text-secondary mb-2">{t.category}</label>
                    <select
                        id="category-select"
                        value={category}
                        onChange={(e) => setCategory(e.target.value as EquipmentCategory)}
                        className="w-full bg-base-bg p-2 rounded-md border border-secondary/50 focus:ring-primary focus:border-primary"
                    >
                        <option value="elevator">{t.elevator}</option>
                        <option value="escalator">{t.escalator}</option>
                    </select>
                </div>
                <div className="flex justify-end mt-6 space-x-2 rtl:space-x-reverse">
                    <button onClick={onClose} className="px-4 py-2 rounded-md bg-base-bg hover:bg-opacity-80 transition-colors">{t.cancel}</button>
                    <button onClick={handleSave} className="px-4 py-2 rounded-md bg-primary hover:bg-primary-dark text-white font-bold transition-colors">{t.save}</button>
                </div>
            </div>
        </div>
    );
};


export const KnowledgeBase: React.FC<KnowledgeBaseProps> = ({ t, knowledgeFiles, selectedFileIds, onToggleSelect, onAddFiles }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [filesToAdd, setFilesToAdd] = useState<File[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const elevatorFiles = knowledgeFiles.filter(f => f.category === 'elevator');
    const escalatorFiles = knowledgeFiles.filter(f => f.category === 'escalator');

    const handleAddClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files.length > 0) {
            setFilesToAdd(Array.from(event.target.files));
            setIsModalOpen(true);
            event.target.value = ''; // Reset for re-upload
        }
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setFilesToAdd([]);
    };
    
    const handleSaveFiles = (category: EquipmentCategory) => {
        onAddFiles(filesToAdd, category);
        handleCloseModal();
    };

    return (
        <div className="bg-surface-bg p-4 rounded-lg shadow-lg h-[75vh] flex flex-col">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-bold">{t.knowledge_base_title}</h2>
                 <button 
                    onClick={handleAddClick}
                    className="flex items-center space-x-2 rtl:space-x-reverse text-sm bg-secondary hover:bg-secondary-dark text-white font-semibold py-2 px-3 rounded-md transition-colors"
                >
                    <PlusIcon />
                    <span>{t.add_files}</span>
                </button>
                <input 
                    type="file" 
                    ref={fileInputRef} 
                    multiple 
                    className="hidden" 
                    onChange={handleFileChange}
                    accept=".pdf,.doc,.docx,.xls,.xlsx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/pdf,image/*"
                />
            </div>

            <div className="flex-grow overflow-y-auto pr-2 space-y-4">
                <div>
                    <h3 className="font-semibold text-text-secondary border-b border-secondary/20 pb-1 mb-2">{t.elevator_files}</h3>
                    {elevatorFiles.length > 0 ? (
                        elevatorFiles.map(file => <FileItem key={file.id} file={file} isSelected={selectedFileIds.has(file.id)} onToggle={() => onToggleSelect(file.id)} />)
                    ) : (
                        <p className="text-xs text-text-secondary/70 italic px-2">{t.no_files_saved}</p>
                    )}
                </div>
                 <div>
                    <h3 className="font-semibold text-text-secondary border-b border-secondary/20 pb-1 mb-2">{t.escalator_files}</h3>
                    {escalatorFiles.length > 0 ? (
                        escalatorFiles.map(file => <FileItem key={file.id} file={file} isSelected={selectedFileIds.has(file.id)} onToggle={() => onToggleSelect(file.id)} />)
                    ) : (
                         <p className="text-xs text-text-secondary/70 italic px-2">{t.no_files_saved}</p>
                    )}
                </div>
            </div>

             <AddFilesModal
                t={t}
                isOpen={isModalOpen}
                fileCount={filesToAdd.length}
                onClose={handleCloseModal}
                onSave={handleSaveFiles}
            />
        </div>
    );
};

const FileIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-secondary-light flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
    </svg>
);

const PlusIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
);
