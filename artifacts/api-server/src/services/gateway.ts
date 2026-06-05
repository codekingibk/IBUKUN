interface GatewayStatus {
  running: boolean;
  enabledPlatforms: string[];
  uptimeSeconds: number | null;
}

class GatewayService {
  private running = false;
  private startTime: Date | null = null;

  getStatus(): GatewayStatus {
    return {
      running: this.running,
      enabledPlatforms: [],
      uptimeSeconds: this.startTime
        ? Math.floor((Date.now() - this.startTime.getTime()) / 1000)
        : null,
    };
  }

  start() {
    this.running = true;
    this.startTime = new Date();
  }

  stop() {
    this.running = false;
    this.startTime = null;
  }
}

export const gatewayService = new GatewayService();
