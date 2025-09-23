import { useState } from "react";
import { useCamera } from "@/hooks/use-camera";
import { selectImageFromGallery } from "@/lib/camera";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Camera, RotateCcw, Image, Zap } from "lucide-react";

interface CameraInterfaceProps {
  onPhotoCapture: (base64Image: string) => void;
  isAnalyzing?: boolean;
}

export function CameraInterface({ onPhotoCapture, isAnalyzing = false }: CameraInterfaceProps) {
  const {
    videoRef,
    isInitialized,
    isSupported,
    error,
    isCapturing,
    initializeCamera,
    capturePhoto,
    switchCamera,
  } = useCamera();

  const [hasStarted, setHasStarted] = useState(false);

  const handleStartCamera = async () => {
    await initializeCamera();
    setHasStarted(true);
  };

  const handleCapturePhoto = async () => {
    const base64Image = await capturePhoto();
    if (base64Image) {
      onPhotoCapture(base64Image);
    }
  };

  const handleGallerySelect = async () => {
    try {
      const base64Image = await selectImageFromGallery();
      onPhotoCapture(base64Image);
    } catch (err) {
      console.error("Gallery selection failed:", err);
    }
  };

  if (!isSupported) {
    return (
      <Card className="p-6 text-center">
        <Camera className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
        <h3 className="text-lg font-semibold mb-2">Camera Not Available</h3>
        <p className="text-muted-foreground mb-4">
          Camera access is not supported in this browser.
        </p>
        <Button onClick={handleGallerySelect} data-testid="button-select-gallery">
          <Image className="mr-2 h-4 w-4" />
          Select from Gallery
        </Button>
      </Card>
    );
  }

  if (!hasStarted) {
    return (
      <Card className="p-6 text-center">
        <Camera className="mx-auto mb-4 h-12 w-12 text-primary" />
        <h3 className="text-lg font-semibold mb-2">Ready to Analyze Your Food?</h3>
        <p className="text-muted-foreground mb-4">
          Take a photo to get instant nutrition analysis with AI.
        </p>
        <div className="space-y-3">
          <Button 
            onClick={handleStartCamera} 
            className="w-full"
            data-testid="button-start-camera"
          >
            <Camera className="mr-2 h-4 w-4" />
            Start Camera
          </Button>
          <Button 
            variant="outline" 
            onClick={handleGallerySelect}
            className="w-full"
            data-testid="button-select-gallery"
          >
            <Image className="mr-2 h-4 w-4" />
            Select from Gallery
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Camera Viewfinder */}
      <div className="relative">
        <div className="bg-gray-900 rounded-2xl overflow-hidden aspect-[4/5] relative">
          <video
            ref={videoRef}
            className="w-full h-full object-cover"
            playsInline
            muted
            data-testid="camera-video"
          />

          {/* Camera Overlay UI */}
          <div className="absolute inset-0 flex flex-col justify-between p-4">
            {/* Top Controls */}
            <div className="flex justify-between items-center">
              <Button
                size="sm"
                variant="secondary"
                className="bg-black/50 hover:bg-black/70 text-white border-none"
                onClick={switchCamera}
                disabled={!isInitialized}
                data-testid="button-switch-camera"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>

            {/* Center Focus Ring */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-32 h-32 border-2 border-white rounded-full animate-pulse-slow"></div>
            </div>

            {/* Bottom Controls */}
            <div className="flex justify-center items-center space-x-8">
              <Button
                size="sm"
                variant="secondary"
                className="bg-white/20 hover:bg-white/30 text-white border-none"
                onClick={handleGallerySelect}
                disabled={isAnalyzing}
                data-testid="button-open-gallery"
              >
                <Image className="h-5 w-5" />
              </Button>

              {/* Main Capture Button */}
              <Button
                size="lg"
                className="bg-white hover:bg-gray-100 text-primary rounded-full w-16 h-16 p-0"
                onClick={handleCapturePhoto}
                disabled={!isInitialized || isCapturing || isAnalyzing}
                data-testid="button-capture-photo"
              >
                <Camera className="h-8 w-8" />
              </Button>

              <div className="w-12 h-12"></div> {/* Spacer for alignment */}
            </div>
          </div>

          {/* AI Processing Overlay */}
          {isAnalyzing && (
            <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
              <div className="text-center text-white">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
                <p className="text-lg font-medium">Analyzing your food...</p>
                <p className="text-sm opacity-80">AI is identifying ingredients</p>
              </div>
            </div>
          )}
        </div>

        {/* Error Display */}
        {error && (
          <Card className="mt-4 p-4 border-destructive bg-destructive/10">
            <p className="text-destructive text-sm" data-testid="text-camera-error">
              {error}
            </p>
          </Card>
        )}
      </div>

      {/* Quick Action Buttons */}
      <div className="flex space-x-4">
        <Button 
          className="flex-1" 
          onClick={handleCapturePhoto}
          disabled={!isInitialized || isCapturing || isAnalyzing}
          data-testid="button-quick-snap"
        >
          <Zap className="mr-2 h-4 w-4" />
          Quick Snap
        </Button>
        <Button 
          variant="outline" 
          className="flex-1"
          onClick={handleGallerySelect}
          disabled={isAnalyzing}
          data-testid="button-manual-entry"
        >
          <Image className="mr-2 h-4 w-4" />
          Gallery
        </Button>
      </div>
    </div>
  );
}
