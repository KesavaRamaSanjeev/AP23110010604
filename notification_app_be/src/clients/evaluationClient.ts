import { EvaluationNotification } from "../types.js";
import { Log } from "logging_middleware";

export class EvaluationClient {
  constructor(
    private readonly baseUrl: string,
    private readonly accessToken: string,
  ) {}

  async fetchNotifications(): Promise<EvaluationNotification[]> {
    await Log("backend", "debug", "service", "fetch notifications started");
    const response = await fetch(`${this.baseUrl}/notifications`, {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
      },
    });

    const responseText = await response.text();

    if (!response.ok) {
      throw new Error(`Notifications API failed with status ${response.status}: ${responseText}`);
    }

    const payload = JSON.parse(responseText) as { notifications: EvaluationNotification[] };
    await Log("backend", "info", "service", `got ${payload.notifications.length} notifications`);
    return payload.notifications;
  }
}
