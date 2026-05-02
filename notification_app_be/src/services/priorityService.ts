import { EvaluationNotification, NotificationType, PriorityNotification } from "../types.js";

const TYPE_WEIGHTS: Record<NotificationType, number> = {
  Placement: 300,
  Event: 200,
  Result: 100,
};

export class PriorityService {
  getTopNotifications(notifications: EvaluationNotification[], limit = 10): PriorityNotification[] {
    const sortedByTimestamp = [...notifications].sort((left, right) => {
      return new Date(right.Timestamp).getTime() - new Date(left.Timestamp).getTime();
    });

    const recencyRanks = new Map<string, number>();
    sortedByTimestamp.forEach((notification, index) => {
      recencyRanks.set(notification.ID, sortedByTimestamp.length - index);
    });

    return notifications
      .map((notification) => this.toPriorityNotification(notification, recencyRanks.get(notification.ID) ?? 0))
      .sort((left, right) => {
        if (right.priorityScore !== left.priorityScore) {
          return right.priorityScore - left.priorityScore;
        }

        const timeDifference = new Date(right.timestamp).getTime() - new Date(left.timestamp).getTime();
        if (timeDifference !== 0) {
          return timeDifference;
        }

        return left.id.localeCompare(right.id);
      })
      .slice(0, limit);
  }

  private toPriorityNotification(
    notification: EvaluationNotification,
    recencyRank: number,
  ): PriorityNotification {
    const typeWeight = TYPE_WEIGHTS[notification.Type];

    return {
      id: notification.ID,
      type: notification.Type,
      message: notification.Message,
      timestamp: notification.Timestamp,
      typeWeight,
      recencyRank,
      priorityScore: typeWeight + recencyRank,
    };
  }
}

