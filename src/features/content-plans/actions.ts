"use server";

import { runAction } from "@/lib/action";
import {
  createPlanSchema, deleteShootDaySchema, duplicatePlanSchema, planIdSchema, shootDaySchema, updatePlanSchema,
} from "./schemas";
import * as service from "./service";

export async function createPlanAction(input: unknown) {
  return runAction(createPlanSchema, input, (s, d) => service.createPlan(s, d.clientId, d.values));
}
export async function updatePlanAction(input: unknown) {
  return runAction(updatePlanSchema, input, (s, d) => service.updatePlan(s, d.planId, d.values));
}
export async function sendPlanAction(input: unknown) {
  return runAction(planIdSchema, input, (s, d) => service.sendPlan(s, d.planId));
}
export async function duplicatePlanAction(input: unknown) {
  return runAction(duplicatePlanSchema, input, (s, d) => service.duplicatePlan(s, d.planId, d.title, d.periodStart));
}
export async function saveShootDayAction(input: unknown) {
  return runAction(shootDaySchema, input, (s, d) => service.saveShootDay(s, d));
}
export async function deleteShootDayAction(input: unknown) {
  return runAction(deleteShootDaySchema, input, (s, d) => service.deleteShootDay(s, d.shootDayId));
}
