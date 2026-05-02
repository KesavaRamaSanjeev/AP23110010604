export type Depot = {
  ID: number;
  MechanicHours: number;
};

export type VehicleTask = {
  TaskID: string;
  Duration: number;
  Impact: number;
};

export type ScheduledTask = VehicleTask & {
  selected: true;
};

export type DepotSchedule = {
  depotId: number;
  availableHours: number;
  totalHoursUsed: number;
  totalImpact: number;
  selectedTasks: ScheduledTask[];
};

