export type NotificationType = "Placement" | "Event" | "Result";

export type EvaluationNotification = {
  ID: string;
  Type: NotificationType;
  Message: string;
  Timestamp: string;
};

export type PriorityNotification = {
  id: string;
  type: NotificationType;
  message: string;
  timestamp: string;
  typeWeight: number;
  recencyRank: number;
  priorityScore: number;
};

