export class CameraService {
  private stream: MediaStream | null = null;
  private video: HTMLVideoElement | null = null;

  async initialize(videoElement: HTMLVideoElement): Promise<void> {
    this.video = videoElement;

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "environment", // Use rear camera
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      this.video.srcObject = this.stream;
      await this.video.play();
    } catch (error) {
      console.error("Camera initialization failed:", error);
      throw new Error("Failed to access camera. Please check permissions.");
    }
  }

  async capturePhoto(): Promise<string> {
    if (!this.video) {
      throw new Error("Camera not initialized");
    }

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Canvas context not available");
    }

    canvas.width = this.video.videoWidth;
    canvas.height = this.video.videoHeight;

    context.drawImage(this.video, 0, 0);

    // Convert to base64 JPEG
    return canvas.toDataURL("image/jpeg", 0.8).split(",")[1];
  }

  async switchCamera(): Promise<void> {
    if (!this.stream) return;

    const tracks = this.stream.getVideoTracks();
    if (tracks.length === 0) return;

    const currentTrack = tracks[0];
    const settings = currentTrack.getSettings();
    const currentFacingMode = settings.facingMode;

    // Stop current stream
    this.stop();

    // Start with opposite facing mode
    const newFacingMode = currentFacingMode === "environment" ? "user" : "environment";

    try {
      if (this.video) {
        await this.initialize(this.video);
      }
    } catch (error) {
      console.error("Camera switch failed:", error);
      throw new Error("Failed to switch camera");
    }
  }

  stop(): void {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
  }

  isSupported(): boolean {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  }
}

export const cameraService = new CameraService();

export async function selectImageFromGallery(): Promise<string> {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";

    input.onchange = (event) => {
      const file = (event.target as HTMLInputElement).files?.[0];
      if (!file) {
        reject(new Error("No file selected"));
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        resolve(result.split(",")[1]); // Return base64 without data URL prefix
      };
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsDataURL(file);
    };

    input.oncancel = () => reject(new Error("File selection cancelled"));
    input.click();
  });
}
