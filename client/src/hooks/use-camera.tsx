import { useState, useEffect, useRef } from "react";
import { cameraService } from "@/lib/camera";

export function useCamera() {
  const [isInitialized, setIsInitialized] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    setIsSupported(cameraService.isSupported());
  }, []);

  const initializeCamera = async () => {
    if (!videoRef.current || !isSupported) {
      setError("Camera not supported");
      return;
    }

    try {
      setError(null);
      await cameraService.initialize(videoRef.current);
      setIsInitialized(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to initialize camera");
      setIsInitialized(false);
    }
  };

  const capturePhoto = async (): Promise<string | null> => {
    if (!isInitialized) {
      setError("Camera not initialized");
      return null;
    }

    try {
      setIsCapturing(true);
      setError(null);
      const base64Image = await cameraService.capturePhoto();
      return base64Image;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to capture photo");
      return null;
    } finally {
      setIsCapturing(false);
    }
  };

  const switchCamera = async () => {
    try {
      setError(null);
      await cameraService.switchCamera();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to switch camera");
    }
  };

  const stopCamera = () => {
    cameraService.stop();
    setIsInitialized(false);
    setError(null);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  return {
    videoRef,
    isInitialized,
    isSupported,
    error,
    isCapturing,
    initializeCamera,
    capturePhoto,
    switchCamera,
    stopCamera,
  };
}
