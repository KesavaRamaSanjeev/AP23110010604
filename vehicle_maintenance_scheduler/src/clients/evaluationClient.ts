import { Depot, VehicleTask } from "../types.js";

export class EvaluationClient {
  constructor(
    private readonly baseUrl: string,
    private readonly accessToken: string,
  ) {}

  async fetchDepots(): Promise<Depot[]> {
    const payload = await this.getJson<{ depots: Depot[] }>("/depots");
    return payload.depots;
  }

  async fetchVehicleTasks(): Promise<VehicleTask[]> {
    const payload = await this.getJson<{ vehicles: VehicleTask[] }>("/vehicles");
    return payload.vehicles;
  }

  private async getJson<T>(path: string): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
      },
    });

    const responseText = await response.text();

    if (!response.ok) {
      throw new Error(`Evaluation API ${path} failed with status ${response.status}: ${responseText}`);
    }

    return JSON.parse(responseText) as T;
  }
}

