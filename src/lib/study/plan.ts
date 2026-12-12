import { z } from "zod";
import { chatJson } from "@/lib/ai/provider";
import { studyPlanMessages } from "@/lib/ai/prompts";
import type { StudyTaskDto } from "@/lib/shared/types";

const generatedPlanSchema = z.object({
  title: z.string().min(1),
  tasks: z.array(
    z.object({
      title: z.string().min(1),
      topic: z.string().optional(),
      day: z.number().int().min(1),
      estimatedMinutes: z.number().int().min(5).max(240),
    }),
  ),
});

export interface GeneratePlanInput {
  goal: string;
  topics?: string[];
  days?: number;
  minutesPerDay?: number;
  startsAt?: Date;
}

export interface GeneratedPlan {
  title: string;
  tasks: StudyTaskDto[];
}

/** Build a dated study plan from a goal, capped at the student's daily budget. */
export async function generateStudyPlan(input: GeneratePlanInput): Promise<GeneratedPlan> {
  const days = input.days ?? 7;
  const minutesPerDay = input.minutesPerDay ?? 60;
  const startsAt = input.startsAt ?? new Date();

  const raw = await chatJson(
    studyPlanMessages({
      goal: input.goal,
      topics: input.topics ?? [],
      days,
      minutesPerDay,
    }),
    generatedPlanSchema,
  );

  // Enforce the daily budget even if the model overshoots.
  const usedPerDay = new Map<number, number>();

  const tasks = raw.tasks
    .filter((task) => task.day <= days)
    .map((task, index) => {
      const used = usedPerDay.get(task.day) ?? 0;
      const allowance = Math.max(0, minutesPerDay - used);
      const minutes = Math.min(task.estimatedMinutes, allowance);
      usedPerDay.set(task.day, used + minutes);

      const dueAt = new Date(startsAt);
      dueAt.setDate(dueAt.getDate() + (task.day - 1));

      return {
        id: `task${index + 1}`,
        title: task.title,
        topic: task.topic,
        estimatedMinutes: minutes,
        dueAt: dueAt.toISOString(),
        status: "TODO" as const,
      };
    })
    .filter((task) => task.estimatedMinutes > 0);

  return { title: raw.title, tasks };
}
