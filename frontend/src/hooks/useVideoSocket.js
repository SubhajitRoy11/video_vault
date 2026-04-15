import { useEffect, useRef } from 'react';
import { getSocket, joinVideoRoom, leaveVideoRoom } from '../services/socket';

/**
 * Subscribe to real-time processing events for a specific video or globally.
 *
 * @param {string|null} videoId - Optional: join specific video room
 * @param {object} handlers - { onProgress, onComplete, onError }
 */
export const useVideoSocket = (videoId, handlers = {}) => {
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    if (videoId) joinVideoRoom(videoId);

    const onProgress = (data) => {
      if (!videoId || data.videoId === videoId) {
        handlersRef.current.onProgress?.(data);
      }
    };
    const onComplete = (data) => {
      if (!videoId || data.videoId === videoId) {
        handlersRef.current.onComplete?.(data);
      }
    };
    const onError = (data) => {
      if (!videoId || data.videoId === videoId) {
        handlersRef.current.onError?.(data);
      }
    };

    socket.on('processing_progress', onProgress);
    socket.on('processing_complete', onComplete);
    socket.on('processing_error', onError);

    return () => {
      socket.off('processing_progress', onProgress);
      socket.off('processing_complete', onComplete);
      socket.off('processing_error', onError);
      if (videoId) leaveVideoRoom(videoId);
    };
  }, [videoId]);
};
