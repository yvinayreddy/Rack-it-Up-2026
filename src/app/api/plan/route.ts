import { z } from "zod";
import { ok, toErrorResponse, unauthorized } from "@/lib/api/response";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { generateStudyPlan } from "@/lib/study/plan";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const createPlanSchema = z.object({
  goal: z.string().min(1).max(500),
  topics: z.array(z.string()).optional(),
  days: z.number().int().min(1).max(60).optional(),
  minutesPerDay: z.number().int().min(10).max(480).optional(),
});

export async function GET() {
  try {
    const user = await requireUser();

    const plans = await prisma.studyPlan.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { tasks: { orderBy: { dueAt: "asc" } } },
    });

    return ok(plans);
  } catch (error) {
    if (error instanceof Error && error.name === "UnauthenticatedError") return unauthorized();
    return toErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = createPlanSchema.parse(await request.json());

    const generated = await generateStudyPlan({
      goal: body.goal,
      topics: body.topics,
      days: body.days,
      minutesPerDay: body.minutesPerDay,
    });

    const plan = await prisma.studyPlan.create({
      data: {
        userId: user.id,
        title: generated.title,
        goal: body.goal,
        tasks: {
          create: generated.tasks.map((task) => ({
            title: task.title,
            topic: task.topic,
            estimatedMinutes: task.estimatedMinutes,
            dueAt: task.dueAt ? new Date(task.dueAt) : null,
          })),
        },
      },
      include: { tasks: true },
    });

    return ok(plan, 201);
  } catch (error) {
    if (error instanceof Error && error.name === "UnauthenticatedError") return unauthorized();
    return toErrorResponse(error);
  }
}
