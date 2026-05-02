import { Depot, VehicleTask } from "../types.js";
import { Log } from "logging_middleware";

export class EvaluationClient {
  constructor(
    private readonly baseUrl: string,
    private readonly accessToken: string,
  ) {}

  async fetchDepots(): Promise<Depot[]> {
    await Log("backend", "debug", "service", "fetch depots started");
    const payload = await this.getJson<{ depots: Depot[] }>("/depots");
    await Log("backend", "info", "service", `got ${payload.depots.length} depots`);
    return payload.depots;
  }

  async fetchVehicleTasks(): Promise<VehicleTask[]> {
    await Log("backend", "debug", "service", "fetch vehicles started");
    const payload = await this.getJson<{ vehicles: VehicleTask[] }>("/vehicles");
    await Log("backend", "info", "service", `got ${payload.vehicles.length} vehicles`);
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
