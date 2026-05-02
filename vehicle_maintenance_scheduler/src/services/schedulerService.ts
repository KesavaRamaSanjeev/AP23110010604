import { Depot, DepotSchedule, ScheduledTask, VehicleTask } from "../types.js";

type KnapsackCell = {
  totalImpact: number;
  totalHours: number;
  selectedIndexes: number[];
};

export class SchedulerService {
  buildSchedules(depots: Depot[], tasks: VehicleTask[]): DepotSchedule[] {
    return depots.map((depot) => this.buildScheduleForDepot(depot, tasks));
  }

  private buildScheduleForDepot(depot: Depot, tasks: VehicleTask[]): DepotSchedule {
    const bestPlan = this.solveKnapsack(tasks, depot.MechanicHours);
    const selectedTasks = bestPlan.selectedIndexes.map((index) => ({
      ...tasks[index],
      selected: true as const,
    }));

    return {
      depotId: depot.ID,
      availableHours: depot.MechanicHours,
      totalHoursUsed: bestPlan.totalHours,
      totalImpact: bestPlan.totalImpact,
      selectedTasks,
    };
  }

  private solveKnapsack(tasks: VehicleTask[], maxHours: number): KnapsackCell {
    const dp: KnapsackCell[] = Array.from({ length: maxHours + 1 }, () => ({
      totalImpact: 0,
      totalHours: 0,
      selectedIndexes: [],
    }));

    tasks.forEach((task, index) => {
      for (let hours = maxHours; hours >= task.Duration; hours -= 1) {
        const previous = dp[hours - task.Duration];
        const candidateImpact = previous.totalImpact + task.Impact;
        const candidateHours = previous.totalHours + task.Duration;
        const current = dp[hours];

        const isBetterImpact = candidateImpact > current.totalImpact;
        const isTieButUsesLessTime =
          candidateImpact === current.totalImpact && candidateHours < current.totalHours;

        if (isBetterImpact || isTieButUsesLessTime) {
          dp[hours] = {
            totalImpact: candidateImpact,
            totalHours: candidateHours,
            selectedIndexes: [...previous.selectedIndexes, index],
          };
        }
      }
    });

    return dp.reduce((best, current) => {
      if (current.totalImpact > best.totalImpact) {
        return current;
      }

      if (current.totalImpact === best.totalImpact && current.totalHours < best.totalHours) {
        return current;
      }

      return best;
    });
  }
}

