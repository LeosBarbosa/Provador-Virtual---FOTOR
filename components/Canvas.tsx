/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState } from 'react';
import { RotateCcwIcon, ChevronLeftIcon, ChevronRightIcon, DownloadIcon, MaximizeIcon, XIcon, CheckCircleIcon, ChevronDownIcon } from './icons';
import Spinner from './Spinner';
import { AnimatePresence, motion } from 'framer-motion';

interface CanvasProps {
  displayImageUrl: string | null;
  onStartOver: () => void;
  isLoading: boolean;
  loadingMessage: string;
  onSelectPose: (index: number) => void;
  poseInstructions: string[];
  currentPoseIndex: number;
  availablePoseKeys: string[];
  onDownloadHighQuality: (poseIndex: number) => void;
}

const Canvas: React.FC<CanvasProps> = ({ displayImageUrl, onStartOver, isLoading, loadingMessage, onSelectPose, poseInstructions, currentPoseIndex, availablePoseKeys, onDownloadHighQuality }) => {
  const [isPoseMenuOpen, setIsPoseMenuOpen] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
  const [selectedDownloadPose, setSelectedDownloadPose] = useState(currentPoseIndex);
  
  const handlePreviousPose = () => {
    if (isLoading || availablePoseKeys.length <= 1) return;

    const currentPoseInstruction = poseInstructions[currentPoseIndex];
    const currentIndexInAvailable = availablePoseKeys.indexOf(currentPoseInstruction);
    
    // Fallback if current pose not in available list (shouldn't happen)
    if (currentIndexInAvailable === -1) {
        onSelectPose((currentPoseIndex - 1 + poseInstructions.length) % poseInstructions.length);
        return;
    }

    const prevIndexInAvailable = (currentIndexInAvailable - 1 + availablePoseKeys.length) % availablePoseKeys.length;
    const prevPoseInstruction = availablePoseKeys[prevIndexInAvailable];
    const newGlobalPoseIndex = poseInstructions.indexOf(prevPoseInstruction);
    
    if (newGlobalPoseIndex !== -1) {
        onSelectPose(newGlobalPoseIndex);
    }
  };

  const handleNextPose = () => {
    if (isLoading) return;

    const currentPoseInstruction = poseInstructions[currentPoseIndex];
    const currentIndexInAvailable = availablePoseKeys.indexOf(currentPoseInstruction);

    // Fallback or if there are no generated poses yet
    if (currentIndexInAvailable === -1 || availablePoseKeys.length === 0) {
        onSelectPose((currentPoseIndex + 1) % poseInstructions.length);
        return;
    }
    
    const nextIndexInAvailable = currentIndexInAvailable + 1;
    if (nextIndexInAvailable < availablePoseKeys.length) {
        // There is another generated pose, navigate to it
        const nextPoseInstruction = availablePoseKeys[nextIndexInAvailable];
        const newGlobalPoseIndex = poseInstructions.indexOf(nextPoseInstruction);
        if (newGlobalPoseIndex !== -1) {
            onSelectPose(newGlobalPoseIndex);
        }
    } else {
        // At the end of generated poses, generate the next one from the master list
        const newGlobalPoseIndex = (currentPoseIndex + 1) % poseInstructions.length;
        onSelectPose(newGlobalPoseIndex);
    }
  };

  const handleStandardDownload = () => {
    if (!displayImageUrl) return;
    const link = document.createElement('a');
    link.href = displayImageUrl;
    link.download = `novo-voce-preview-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setIsDownloadModalOpen(false);
  };

  const handleHighQualityDownloadClick = () => {
    onDownloadHighQuality(selectedDownloadPose);
    setIsDownloadModalOpen(false);
  };
  
  return (
    <div className="w-full h-full flex items-center justify-center p-4 relative animate-zoom-in group">
      {/* Start Over Button */}
      <button 
          onClick={onStartOver}
          className="absolute top-4 left-4 z-30 flex items-center justify-center text-center bg-white/60 border border-gray-300/80 text-gray-700 font-semibold py-2 px-4 rounded-full transition-all duration-200 ease-in-out hover:bg-white hover:border-gray-400 active:scale-95 text-sm backdrop-blur-sm"
      >
          <RotateCcwIcon className="w-4 h-4 mr-2" />
          Reiniciar
      </button>

      {/* Top Right Controls: Maximize & Download */}
      <div className="absolute top-4 right-4 z-30 flex items-center gap-2">
        {displayImageUrl && !isLoading && (
            <>
                <button
                    onClick={() => setIsFullScreen(true)}
                    className="flex items-center justify-center bg-white/60 border border-gray-300/80 text-gray-700 p-2 rounded-full transition-all hover:bg-white hover:border-gray-400 active:scale-95 shadow-sm backdrop-blur-sm"
                    title="Expandir"
                >
                    <MaximizeIcon className="w-5 h-5" />
                </button>
                <button 
                  onClick={() => {
                      setSelectedDownloadPose(currentPoseIndex);
                      setIsDownloadModalOpen(true);
                  }}
                  className="flex items-center justify-center text-center bg-gray-900 text-white font-semibold py-2 px-4 rounded-full transition-all duration-200 ease-in-out hover:bg-gray-800 active:scale-95 text-sm shadow-md border border-white/20"
                  title="Baixar imagem"
                >
                  <DownloadIcon className="w-4 h-4 mr-2" />
                  Baixar Imagem
                </button>
            </>
        )}
      </div>

      {/* Image Display or Placeholder */}
      <div className="relative w-full h-full flex items-center justify-center">
        {displayImageUrl ? (
          <img
            key={displayImageUrl} // Use key to force re-render and trigger animation on image change
            src={displayImageUrl}
            alt="Modelo de provador virtual"
            className="max-w-full max-h-full object-contain transition-opacity duration-500 animate-fade-in rounded-lg cursor-pointer"
            onClick={() => !isLoading && setIsFullScreen(true)}
            title="Clique para expandir"
          />
        ) : (
            <div className="w-[400px] h-[600px] bg-gray-100 border border-gray-200 rounded-lg flex flex-col items-center justify-center">
              <Spinner />
              <p className="text-md font-serif text-gray-600 mt-4">Carregando Modelo...</p>
            </div>
        )}
        
        <AnimatePresence>
          {isLoading && (
              <motion.div
                  className="absolute inset-0 bg-white/80 backdrop-blur-md flex flex-col items-center justify-center z-20 rounded-lg"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
              >
                  <Spinner />
                  {loadingMessage && (
                      <p className="text-lg font-serif text-gray-700 mt-4 text-center px-4">{loadingMessage}</p>
                  )}
              </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Pose Controls */}
      {displayImageUrl && !isLoading && !isDownloadModalOpen && (
        <div 
          className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          onMouseEnter={() => setIsPoseMenuOpen(true)}
          onMouseLeave={() => setIsPoseMenuOpen(false)}
        >
          {/* Pose popover menu */}
          <AnimatePresence>
              {isPoseMenuOpen && (
                  <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      transition={{ duration: 0.2, ease: "easeOut" }}
                      className="absolute bottom-full mb-3 w-64 bg-white/80 backdrop-blur-lg rounded-xl p-2 border border-gray-200/80"
                  >
                      <div className="grid grid-cols-2 gap-2">
                          {poseInstructions.map((pose, index) => (
                              <button
                                  key={pose}
                                  onClick={() => onSelectPose(index)}
                                  disabled={isLoading || index === currentPoseIndex}
                                  className="w-full text-left text-sm font-medium text-gray-800 p-2 rounded-md hover:bg-gray-200/70 disabled:opacity-50 disabled:bg-gray-200/70 disabled:font-bold disabled:cursor-not-allowed"
                              >
                                  {pose}
                              </button>
                          ))}
                      </div>
                  </motion.div>
              )}
          </AnimatePresence>
          
          <div className="flex items-center justify-center gap-2 bg-white/60 backdrop-blur-md rounded-full p-2 border border-gray-300/50">
            <button 
              onClick={handlePreviousPose}
              aria-label="Pose anterior"
              className="p-2 rounded-full hover:bg-white/80 active:scale-90 transition-all disabled:opacity-50"
              disabled={isLoading}
            >
              <ChevronLeftIcon className="w-5 h-5 text-gray-800" />
            </button>
            <span className="text-sm font-semibold text-gray-800 w-48 text-center truncate" title={poseInstructions[currentPoseIndex]}>
              {poseInstructions[currentPoseIndex]}
            </span>
            <button 
              onClick={handleNextPose}
              aria-label="Próxima pose"
              className="p-2 rounded-full hover:bg-white/80 active:scale-90 transition-all disabled:opacity-50"
              disabled={isLoading}
            >
              <ChevronRightIcon className="w-5 h-5 text-gray-800" />
            </button>
          </div>
        </div>
      )}

      {/* Full Screen Overlay */}
      <AnimatePresence>
        {isFullScreen && displayImageUrl && (
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4 backdrop-blur-sm"
                onClick={() => setIsFullScreen(false)}
            >
                <div className="relative w-full h-full flex items-center justify-center">
                    <button
                        onClick={(e) => { e.stopPropagation(); setIsFullScreen(false); }}
                        className="absolute top-4 right-4 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-2 rounded-full transition-all z-50"
                        title="Fechar"
                    >
                        <XIcon className="w-8 h-8" />
                    </button>
                    <img
                        src={displayImageUrl}
                        alt="Visualização em tela cheia"
                        className="max-w-full max-h-full object-contain rounded-sm shadow-2xl"
                        onClick={(e) => e.stopPropagation()} 
                    />
                </div>
            </motion.div>
        )}
      </AnimatePresence>

      {/* Download Options Modal */}
      <AnimatePresence>
          {isDownloadModalOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
                onClick={() => setIsDownloadModalOpen(false)}
              >
                  <motion.div
                      initial={{ scale: 0.9, opacity: 0, y: 20 }}
                      animate={{ scale: 1, opacity: 1, y: 0 }}
                      exit={{ scale: 0.9, opacity: 0, y: 20 }}
                      onClick={(e) => e.stopPropagation()}
                      className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden"
                  >
                      <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                          <h2 className="text-xl font-serif font-bold text-gray-900">Opções de Download</h2>
                          <button onClick={() => setIsDownloadModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                              <XIcon className="w-6 h-6" />
                          </button>
                      </div>
                      <div className="p-6 space-y-6">
                          {/* Standard Download Option */}
                          <div className="flex items-start gap-4 p-4 rounded-xl hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-200 cursor-pointer" onClick={handleStandardDownload}>
                              <div className="bg-gray-100 p-3 rounded-full text-gray-600">
                                  <DownloadIcon className="w-6 h-6" />
                              </div>
                              <div className="flex-1">
                                  <h3 className="font-semibold text-gray-900">Download Padrão (Preview)</h3>
                                  <p className="text-sm text-gray-500 mt-1">Baixa a imagem atual exatamente como você vê na tela.</p>
                              </div>
                          </div>

                          <div className="border-t border-gray-100"></div>

                          {/* High Quality Download Option */}
                          <div>
                              <div className="mb-4">
                                  <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                                    Download Ultra 4K
                                    <span className="bg-black text-white text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider">Pro</span>
                                  </h3>
                                  <p className="text-sm text-gray-500 mt-1">Gera uma versão final em 4K com texturas de pele ultra-realistas.</p>
                              </div>
                              
                              <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Selecione a Pose Final</label>
                                  <div className="relative">
                                    <select 
                                        value={selectedDownloadPose}
                                        onChange={(e) => setSelectedDownloadPose(Number(e.target.value))}
                                        className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-lg focus:ring-gray-900 focus:border-gray-900 block p-2.5 appearance-none"
                                    >
                                        {poseInstructions.map((pose, index) => (
                                            <option key={index} value={index}>
                                                {pose.length > 50 ? pose.substring(0, 50) + "..." : pose}
                                            </option>
                                        ))}
                                    </select>
                                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
                                        <ChevronDownIcon className="w-4 h-4" />
                                    </div>
                                  </div>
                                  
                                  <button 
                                      onClick={handleHighQualityDownloadClick}
                                      className="mt-4 w-full flex items-center justify-center bg-gray-900 hover:bg-gray-800 text-white font-semibold py-3 px-4 rounded-lg transition-all shadow-md active:scale-95"
                                  >
                                      <CheckCircleIcon className="w-5 h-5 mr-2" />
                                      Gerar 4K e Baixar
                                  </button>
                              </div>
                          </div>
                      </div>
                  </motion.div>
              </motion.div>
          )}
      </AnimatePresence>
    </div>
  );
};

export default Canvas;