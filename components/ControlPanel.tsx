
import React, { useCallback, useState, useRef } from 'react';
import type { EquipmentType, Translations } from '../types';

interface ControlPanelProps {
  t: { [key: string]: string };
  faultCode: string;
  setFaultCode: (value: string) => void;
  equipmentType: EquipmentType;
  setEquipmentType: (value: EquipmentType) => void;
  equipmentModel: string;
  setEquipmentModel: (value: string) => void;
  files: File[];
  addFiles: (files: File[]) => void;
  removeFile: (fileName: string) => void;
  additionalText: string;
  setAdditionalText: (value: string) => void;
  onDiagnose: () => void;
  isLoading: boolean;
}

const InputGroup: React.FC<{ label: string; children: React.ReactNode; }> = ({ label, children }) => (
  <div className="mb-4">
    <label className="block text-sm font-medium text-text-secondary mb-2">{label}</label>
    {children}
  </div>
);

const FileUpload: React.FC<Pick<ControlPanelProps, 't' | 'files' | 'addFiles' | 'removeFile'>> = ({ t, files, addFiles, removeFile }) => {
    const onDrop = useCallback((event: React.DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        event.stopPropagation();
        if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
            addFiles(Array.from(event.dataTransfer.files));
        }
    }, [addFiles]);

    const onDragOver = (event: React.DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        event.stopPropagation();
    };

    const onFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files.length > 0) {
            addFiles(Array.from(event.target.files));
            event.target.value = ''; // Reset input to allow re-uploading the same file
        }
    };

    return (
        <div>
            <label htmlFor="file-upload" className="cursor-pointer">
                <div
                    onDrop={onDrop}
                    onDragOver={onDragOver}
                    className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dashed rounded-md border-secondary-light/50 hover:border-primary transition-colors"
                >
                    <div className="space-y-1 text-center">
                        <UploadIcon/>
                        <p className="text-xs text-text-secondary">{t.drop_files as string}</p>
                    </div>
                </div>
            </label>
            <input id="file-upload" name="file-upload" type="file" multiple className="sr-only" onChange={onFileChange} accept=".pdf,.doc,.docx,.xls,.xlsx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/pdf,image/*,video/*,audio/*" />
            {files.length > 0 && (
                <div className="mt-3 space-y-2">
                    {files.map(file => (
                        <div key={file.name} className="flex items-center justify-between text-xs text-text-secondary bg-base-bg p-2 rounded-md">
                            <span className="truncate" title={file.name}>{file.name}</span>
                            <button onClick={() => removeFile(file.name)} className="text-red-400 hover:text-red-600 ml-2 rtl:mr-2 flex-shrink-0">&times; {t.remove}</button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};


export const ControlPanel: React.FC<ControlPanelProps> = ({
  t,
  faultCode,
  setFaultCode,
  equipmentType,
  setEquipmentType,
  equipmentModel,
  setEquipmentModel,
  files,
  addFiles,
  removeFile,
  additionalText,
  setAdditionalText,
  onDiagnose,
  isLoading
}) => {
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [isRecordingScreen, setIsRecordingScreen] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const handleStartRecording = async (type: 'audio' | 'screen') => {
    try {
      let stream: MediaStream;
      if (type === 'audio') {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        setIsRecordingAudio(true);
      } else {
        stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
        setIsRecordingScreen(true);
      }

      recordedChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const mimeType = type === 'screen' ? 'video/webm' : 'audio/webm';
        const blob = new Blob(recordedChunksRef.current, { type: mimeType });
        const fileName = `${type}-recording-${Date.now()}.webm`;
        const file = new File([blob], fileName, { type: mimeType });
        addFiles([file]);

        stream.getTracks().forEach(track => track.stop()); // Stop the stream tracks
      };
      
      recorder.start();
    } catch (err) {
      console.error(`Error starting ${type} recording:`, err);
      setIsRecordingAudio(false);
      setIsRecordingScreen(false);
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      setIsRecordingAudio(false);
      setIsRecordingScreen(false);
    }
  };


  return (
    <div className="bg-surface-bg p-6 rounded-lg shadow-lg h-full flex flex-col">
      <div className="flex-grow">
        <InputGroup label={t.fault_code}>
          <input
            type="text"
            value={faultCode}
            onChange={(e) => setFaultCode(e.target.value)}
            placeholder={t.fault_code_placeholder}
            className="w-full bg-base-bg p-2 rounded-md border border-secondary/50 focus:ring-primary focus:border-primary"
          />
        </InputGroup>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InputGroup label={t.equipment_type}>
            <select
                value={equipmentType}
                onChange={(e) => setEquipmentType(e.target.value as EquipmentType)}
                className="w-full bg-base-bg p-2 rounded-md border border-secondary/50 focus:ring-primary focus:border-primary"
            >
                <option value="">{t.select_equipment}</option>
                <option value="elevator">{t.elevator}</option>
                <option value="escalator">{t.escalator}</option>
            </select>
            </InputGroup>
            <InputGroup label={t.equipment_model}>
                <input
                    type="text"
                    value={equipmentModel}
                    onChange={(e) => setEquipmentModel(e.target.value)}
                    placeholder={t.equipment_model_placeholder}
                    className="w-full bg-base-bg p-2 rounded-md border border-secondary/50 focus:ring-primary focus:border-primary"
                />
            </InputGroup>
        </div>


        <InputGroup label={t.training_files}>
            <p className="text-xs text-text-secondary mb-2">{t.training_files_desc}</p>
            <FileUpload t={t} files={files} addFiles={addFiles} removeFile={removeFile} />
        </InputGroup>

        <InputGroup label={t.record_input}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                <button 
                  onClick={() => isRecordingScreen ? handleStopRecording() : handleStartRecording('screen')}
                  className={`flex items-center justify-center space-x-2 rtl:space-x-reverse w-full p-2 rounded-md border transition-colors ${
                    isRecordingScreen 
                      ? 'bg-red-500/80 border-red-400 hover:bg-red-500' 
                      : 'bg-base-bg border-secondary/50 hover:border-primary'
                  }`}
                  disabled={isRecordingAudio}
                >
                    <VideoIcon/> <span>{isRecordingScreen ? t.stop_recording_screen : t.record_screen}</span>
                </button>
                <button 
                  onClick={() => isRecordingAudio ? handleStopRecording() : handleStartRecording('audio')}
                  className={`flex items-center justify-center space-x-2 rtl:space-x-reverse w-full p-2 rounded-md border transition-colors ${
                    isRecordingAudio 
                      ? 'bg-red-500/80 border-red-400 hover:bg-red-500' 
                      : 'bg-base-bg border-secondary/50 hover:border-primary'
                  }`}
                  disabled={isRecordingScreen}
                >
                    <MicIcon/> <span>{isRecordingAudio ? t.stop_recording_audio : t.record_audio}</span>
                </button>
            </div>
        </InputGroup>

        <InputGroup label={t.add_text}>
          <textarea
            value={additionalText}
            onChange={(e) => setAdditionalText(e.target.value)}
            placeholder={t.additional_info_placeholder}
            rows={4}
            className="w-full bg-base-bg p-2 rounded-md border border-secondary/50 focus:ring-primary focus:border-primary"
          />
        </InputGroup>
      </div>

      <button
        onClick={onDiagnose}
        disabled={isLoading || isRecordingAudio || isRecordingScreen}
        className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-3 px-4 rounded-md transition-all duration-300 ease-in-out flex items-center justify-center disabled:bg-primary/50 disabled:cursor-not-allowed"
      >
        {isLoading ? (
          <>
            <Spinner />
            {t.diagnosing_button}
          </>
        ) : (
          t.diagnose_button
        )}
      </button>
    </div>
  );
};


const Spinner: React.FC = () => (
  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
  </svg>
);

const UploadIcon: React.FC = () => (
    <svg className="mx-auto h-12 w-12 text-text-secondary" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true">
        <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const VideoIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
    </svg>
);

const MicIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
    </svg>
);
